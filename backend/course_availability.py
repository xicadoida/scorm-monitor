"""Disponibilidade operacional, independente da apresentação do catálogo.

O estado published é atribuído pelo publicador de ZIP. A migração mantém esse
estado para registros legados; metadados/importação não podem promovê-lo.
Visibilidade controla descoberta, não revoga matrículas de um publicado.
"""


def course_is_executable(course):
    return bool(
        course is not None
        and course.active
        and course.publication_state == "published"
        and isinstance(course.scorm_path, str)
        and course.scorm_path.strip()
        and course.catalog_status != "coming_soon"
    )


def course_access_metadata(course):
    return {
        "publication_state": course.publication_state,
        "catalog_visible": course.catalog_visible,
        "catalog_status": course.catalog_status,
        "executable": course_is_executable(course),
    }
