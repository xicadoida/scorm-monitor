"""Subprocess exercising an isolated staging app against loopback FTP/HTTP."""
from datetime import datetime
import io
import os
from urllib.request import urlopen
import zipfile

from fastapi.testclient import TestClient
from scorm_fixtures import SCORM12
from staging_main import app
from database import SessionLocal
from models import Course, Event, Student
from security import hash_password

with SessionLocal() as db:
    db.add(Student(student_code="admin-c009", name="Synthetic", email="admin@tests.invalid", password_hash=hash_password("fixture-password"), email_verified_at=datetime.utcnow()))
    db.add(Event(name="Synthetic event", active=True))
    db.commit()
    event_id = db.query(Event).one().id

with TestClient(app) as client:
    origin = os.environ["LMS_STAGING_ORIGIN"]
    allow = client.options("/auth/login", headers={"Origin": origin, "Access-Control-Request-Method": "POST"})
    assert allow.status_code == 200 and allow.headers["access-control-allow-origin"] == origin
    deny = client.options("/auth/login", headers={"Origin": "https://lms.iaclube.help", "Access-Control-Request-Method": "POST"})
    assert deny.status_code == 400 and "access-control-allow-origin" not in deny.headers
    login = client.post("/auth/login", json={"email": "admin@tests.invalid", "password": "fixture-password"})
    assert login.status_code == 200 and login.json()["success"], login.text
    headers = {"Authorization": "Bearer " + login.json()["access_token"]}
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, "w") as package:
        package.writestr("imsmanifest.xml", SCORM12)
        package.writestr("scormdriver/indexAPI.html", "c009 synthetic launcher")
    result = client.post("/courses/upload", headers=headers, data={"title": "Synthetic", "course_code": "synthetic"}, files={"file": ("test.zip", archive.getvalue(), "application/zip")})
    assert result.status_code == 200 and result.json().get("course_code") == "synthetic", result.text
    with SessionLocal() as db:
        course = db.query(Course).filter_by(course_code="synthetic").one()
        path = course.scorm_path
        assert path.startswith(origin + "/scorm/")
    assert b"c009 synthetic launcher" in urlopen(path, timeout=5).read()
    logo = client.post(f"/events/{event_id}/logo", headers=headers, files={"file": ("logo.png", b"synthetic-logo", "image/png")})
    assert logo.status_code == 200 and logo.json()["success"], logo.text
    assert logo.json()["logo_url"].startswith(origin + "/event-logos/")
    assert urlopen(logo.json()["logo_url"], timeout=5).read() == b"synthetic-logo"
print("OK: login, CORS, SCORM upload, launcher and logo over loopback")
