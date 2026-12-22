# Cursos:

```pwsh

& ../.venv-c001/Scripts/python.exe -c "import sqlite3; c=sqlite3.connect('../.venv-c001/local-dev.db'); c.execute(\"delete from courses where course_code like 'demo-%'\"); c.commit(); print('removidos')"

```