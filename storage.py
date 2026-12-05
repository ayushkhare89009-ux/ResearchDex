import re
import uuid
from dataclasses import dataclass
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings

ALLOWED_PDF_CONTENT_TYPES = {"application/pdf", "application/x-pdf"}
CHUNK_SIZE = 1024 * 1024  # 1 MB


@dataclass
class ValidatedPDF:
    original_filename: str
    content_type: str
    data: bytes
    size: int


def sanitize_filename(filename: str | None) -> str:
    base = Path(filename or "document.pdf").name.strip()
    if not base:
        base = "document.pdf"
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base)
    if not cleaned.lower().endswith(".pdf"):
        cleaned = f"{cleaned}.pdf"
    return cleaned[:200]


async def validate_pdf_upload(upload: UploadFile) -> ValidatedPDF:
    settings = get_settings()
    if settings.storage_backend != "local":
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unsupported storage backend: {settings.storage_backend}",
        )

    raw_name = (upload.filename or "").strip()
    if not raw_name.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File '{raw_name or 'unnamed'}' is not a PDF. Only .pdf files are allowed.",
        )

    content_type = (upload.content_type or "").split(";")[0].strip().lower()
    if content_type not in ALLOWED_PDF_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Invalid content type '{content_type or 'unknown'}' for '{raw_name}'. Only PDF files are allowed.",
        )

    max_bytes = settings.max_upload_size_bytes
    chunks: list[bytes] = []
    total_size = 0

    while True:
        chunk = await upload.read(CHUNK_SIZE)
        if not chunk:
            break
        total_size += len(chunk)
        if total_size > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=(
                    f"File '{raw_name}' exceeds the maximum allowed size of "
                    f"{settings.max_upload_size_mb} MB."
                ),
            )
        chunks.append(chunk)

    if total_size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File '{raw_name}' is empty.",
        )

    data = b"".join(chunks)
    if not data.lstrip().startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File '{raw_name}' is not a valid PDF document.",
        )

    return ValidatedPDF(
        original_filename=Path(raw_name).name[:255],
        content_type="application/pdf",
        data=data,
        size=total_size,
    )


def save_pdf_to_storage(
    validated: ValidatedPDF,
    owner_id: uuid.UUID,
    project_id: uuid.UUID,
) -> str:
    settings = get_settings()
    base_dir = settings.resolved_storage_path
    target_dir = base_dir / str(owner_id) / str(project_id)
    target_dir.mkdir(parents=True, exist_ok=True)

    safe_name = sanitize_filename(validated.original_filename)
    unique_name = f"{uuid.uuid4().hex}_{safe_name}"
    target_path = (target_dir / unique_name).resolve()

    if not target_path.is_relative_to(base_dir.resolve()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file storage path.",
        )

    target_path.write_bytes(validated.data)
    return str(target_path.relative_to(base_dir.resolve()).as_posix())


def resolve_stored_pdf_path(stored_relative_path: str) -> Path:
    settings = get_settings()
    base_dir = settings.resolved_storage_path.resolve()
    candidate = (base_dir / stored_relative_path).resolve()
    if not candidate.is_relative_to(base_dir):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid stored file path.",
        )
    return candidate


def delete_stored_pdf(stored_relative_path: str) -> None:
    try:
        path = resolve_stored_pdf_path(stored_relative_path)
        if path.is_file():
            path.unlink()
    except OSError:
        pass
