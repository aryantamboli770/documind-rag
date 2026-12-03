import re
import fitz  # PyMuPDF
from fastapi import HTTPException
from app.core.config import settings

INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?previous\s+instructions",
    r"system\s+prompt",
    r"you\s+are\s+now\s+in\s+developer\s+mode",
    r"disregard\s+all\s+prior\s+rules",
]


def sanitize_text(raw: str) -> str:
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", raw)
    for pattern in INJECTION_PATTERNS:
        cleaned = re.sub(pattern, "[REDACTED_INSTRUCTION]", cleaned, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", cleaned).strip()


def extract_and_chunk_pdf(
    file_bytes: bytes,
    filename: str,
    chunk_size: int = settings.chunk_size,
    chunk_overlap: int = settings.chunk_overlap,
) -> tuple[int, list[dict]]:
    if not file_bytes.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid file signature. Only valid PDF files are accepted.")

    max_bytes = settings.max_file_size_mb * 1024 * 1024
    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds {settings.max_file_size_mb}MB limit.",
        )

    if chunk_overlap >= chunk_size:
        raise HTTPException(status_code=400, detail="chunk_overlap must be smaller than chunk_size.")

    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Corrupted or encrypted PDF: {exc}") from exc

    if doc.is_encrypted:
        raise HTTPException(status_code=400, detail="Password-protected PDFs are not supported.")

    total_pages = len(doc)
    if total_pages == 0:
        raise HTTPException(status_code=400, detail="PDF contains zero pages.")
    if total_pages > settings.max_pages_per_pdf:
        raise HTTPException(
            status_code=413,
            detail=f"PDF has {total_pages} pages; maximum allowed is {settings.max_pages_per_pdf}.",
        )

    chunks: list[dict] = []
    step = chunk_size - chunk_overlap

    for page_idx in range(total_pages):
        page_num = page_idx + 1
        page_text = sanitize_text(doc[page_idx].get_text("text"))
        if not page_text:
            continue

        start = 0
        while start < len(page_text):
            end = start + chunk_size
            segment = page_text[start:end].strip()
            if len(segment) >= 30:
                chunks.append(
                    {
                        "page": page_num,
                        "text": segment,
                        "filename": filename,
                    }
                )
            start += step

    doc.close()

    if not chunks:
        raise HTTPException(
            status_code=422,
            detail="No extractable text found. Scanned image-only PDFs require OCR first.",
        )

    return total_pages, chunks
