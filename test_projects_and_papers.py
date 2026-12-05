import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.config import get_settings
from app.db.session import SessionLocal
from app.main import app
from app.models.paper import Paper
from app.models.project import Project
from app.models.user import User
from app.services.storage import resolve_stored_pdf_path

SAMPLE_PDF_1 = (
    b"%PDF-1.4\n"
    b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
    b"2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj\n"
    b"%%EOF\n"
)

SAMPLE_PDF_2 = (
    b"%PDF-1.5\n"
    b"% ResearchDex test document 2\n"
    b"1 0 obj << /Type /Catalog >> endobj\n"
    b"%%EOF\n"
)


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


def _register_test_user(client: TestClient, label: str) -> tuple[str, str, dict[str, str]]:
    email = f"{label}-{uuid.uuid4().hex[:10]}@example.com"
    res = client.post(
        "/api/auth/register",
        json={
            "name": f"User {label}",
            "email": email,
            "password": "TestPassword123!",
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    return email, data["user"]["id"], {"Authorization": f"Bearer {data['access_token']}"}


def _cleanup_user_by_email(email: str) -> None:
    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == email))
        if user is not None:
            db.delete(user)
            db.commit()


def test_projects_and_papers_require_auth(client: TestClient) -> None:
    fake_id = uuid.uuid4()
    assert client.get("/api/projects").status_code == 401
    assert client.post("/api/projects", json={"name": "Test"}).status_code == 401
    assert client.get(f"/api/projects/{fake_id}").status_code == 401
    assert client.get("/api/papers").status_code == 401
    assert client.get(f"/api/papers/{fake_id}/file").status_code == 401


def test_project_creation_multi_pdf_upload_validation_and_ownership(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    email_a, user_a_id, headers_a = _register_test_user(client, "owner-a")
    email_b, _, headers_b = _register_test_user(client, "other-b")

    stored_rel_paths: list[str] = []
    try:
        # 1. Create project as User A
        create_res = client.post(
            "/api/projects",
            headers=headers_a,
            json={
                "name": "Clinical RAG Evaluation",
                "research_topic": "Hallucination detection in medical QA",
                "description": "Comparing retrieval-augmented models across clinical benchmarks.",
            },
        )
        assert create_res.status_code == 201, create_res.text
        proj = create_res.json()
        project_id = proj["id"]
        assert proj["owner_id"] == user_a_id
        assert proj["name"] == "Clinical RAG Evaluation"
        assert proj["research_topic"] == "Hallucination detection in medical QA"
        assert proj["paper_count"] == 0

        # Verify project saved in PostgreSQL
        with SessionLocal() as db:
            db_proj = db.get(Project, uuid.UUID(project_id))
            assert db_proj is not None
            assert str(db_proj.owner_id) == user_a_id

        # 2. Validation: non-PDF extension rejected
        bad_ext = client.post(
            f"/api/projects/{project_id}/papers",
            headers=headers_a,
            files=[("files", ("notes.txt", b"hello", "text/plain"))],
        )
        assert bad_ext.status_code == 400

        # 3. Validation: invalid content-type rejected
        bad_mime = client.post(
            f"/api/projects/{project_id}/papers",
            headers=headers_a,
            files=[("files", ("fake.pdf", SAMPLE_PDF_1, "text/plain"))],
        )
        assert bad_mime.status_code == 415

        # 4. Validation: spoofed .pdf without %PDF- header rejected
        bad_magic = client.post(
            f"/api/projects/{project_id}/papers",
            headers=headers_a,
            files=[("files", ("spoofed.pdf", b"NOT_A_PDF_FILE", "application/pdf"))],
        )
        assert bad_magic.status_code == 400

        # 5. Validation: empty PDF rejected
        empty_pdf = client.post(
            f"/api/projects/{project_id}/papers",
            headers=headers_a,
            files=[("files", ("empty.pdf", b"", "application/pdf"))],
        )
        assert empty_pdf.status_code == 400

        # 6. Validation: oversized PDF rejected (temporarily lower limit to 1 MB)
        settings = get_settings()
        monkeypatch.setattr(settings, "max_upload_size_mb", 1)
        oversized = client.post(
            f"/api/projects/{project_id}/papers",
            headers=headers_a,
            files=[
                (
                    "files",
                    (
                        "huge.pdf",
                        b"%PDF-1.4\n" + (b"0" * (1024 * 1024 + 32)),
                        "application/pdf",
                    ),
                )
            ],
        )
        assert oversized.status_code == 413

        # 7. Upload multiple valid PDFs in a single request
        upload_res = client.post(
            f"/api/projects/{project_id}/papers",
            headers=headers_a,
            files=[
                ("files", ("paper_one.pdf", SAMPLE_PDF_1, "application/pdf")),
                ("files", ("paper_two.pdf", SAMPLE_PDF_2, "application/pdf")),
            ],
        )
        assert upload_res.status_code == 201, upload_res.text
        uploaded = upload_res.json()
        assert len(uploaded) == 2
        assert {p["filename"] for p in uploaded} == {"paper_one.pdf", "paper_two.pdf"}
        assert all(p["status"] == "uploaded" for p in uploaded)
        assert all(p["owner_id"] == user_a_id for p in uploaded)

        paper_1_id = uploaded[0]["id"]
        paper_2_id = uploaded[1]["id"]

        # Verify DB records & physical files exist on disk
        with SessionLocal() as db:
            db_papers = list(
                db.scalars(
                    select(Paper).where(Paper.project_id == uuid.UUID(project_id))
                ).all()
            )
            assert len(db_papers) == 2
            for p in db_papers:
                stored_rel_paths.append(p.file_path)
                disk_path = resolve_stored_pdf_path(p.file_path)
                assert disk_path.is_file()
                assert disk_path.stat().st_size == p.file_size

        # 8. Project paper_count and paper listing endpoints
        proj_list = client.get("/api/projects", headers=headers_a)
        assert proj_list.status_code == 200
        assert proj_list.json()[0]["paper_count"] == 2

        proj_papers = client.get(f"/api/projects/{project_id}/papers", headers=headers_a)
        assert proj_papers.status_code == 200
        assert len(proj_papers.json()) == 2

        all_papers = client.get("/api/papers", headers=headers_a)
        assert all_papers.status_code == 200
        assert len(all_papers.json()) == 2

        # 9. Owner can view stored PDF file
        file_res = client.get(f"/api/papers/{paper_1_id}/file", headers=headers_a)
        assert file_res.status_code == 200
        assert file_res.headers["content-type"].startswith("application/pdf")
        assert file_res.content == SAMPLE_PDF_1

        # 10. Ownership checks: User B cannot view, upload to, or delete User A's data
        b_projects = client.get("/api/projects", headers=headers_b)
        assert b_projects.status_code == 200
        assert b_projects.json() == []

        assert client.get(f"/api/projects/{project_id}", headers=headers_b).status_code == 403
        assert (
            client.get(f"/api/projects/{project_id}/papers", headers=headers_b).status_code
            == 403
        )
        assert (
            client.post(
                f"/api/projects/{project_id}/papers",
                headers=headers_b,
                files=[("files", ("intruder.pdf", SAMPLE_PDF_1, "application/pdf"))],
            ).status_code
            == 403
        )
        assert client.get(f"/api/papers/{paper_1_id}/file", headers=headers_b).status_code == 403
        assert client.delete(f"/api/papers/{paper_1_id}", headers=headers_b).status_code == 403
        assert client.delete(f"/api/projects/{project_id}", headers=headers_b).status_code == 403

        # 11. Owner deletes paper 1 -> removed from DB & disk
        del_paper = client.delete(f"/api/papers/{paper_1_id}", headers=headers_a)
        assert del_paper.status_code == 200
        assert client.get(f"/api/papers/{paper_1_id}/file", headers=headers_a).status_code == 404

        # 12. Owner deletes project -> cascades paper 2 & removes stored file
        del_proj = client.delete(f"/api/projects/{project_id}", headers=headers_a)
        assert del_proj.status_code == 200
        assert client.get(f"/api/papers/{paper_2_id}/file", headers=headers_a).status_code == 404
        for rel in stored_rel_paths:
            assert not resolve_stored_pdf_path(rel).exists()
    finally:
        _cleanup_user_by_email(email_a)
        _cleanup_user_by_email(email_b)
