import socket
import uuid
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from app.core.config import settings
from app.services.pdf_processor import extract_and_chunk_pdf
from app.services.rag_engine import RAGEngine

app = FastAPI(title="DocuMind RAG API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

rag = RAGEngine()


class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1500)
    doc_ids: list[str] | None = None
    history: list[ChatMessage] = []


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "pod": socket.gethostname(),
        "model": settings.gemini_chat_model,
    }


@app.get("/api/documents")
def get_documents():
    return {"documents": rag.list_documents(), "served_by": socket.gethostname()}


@app.post("/api/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    chunk_size: int = Form(default=settings.chunk_size),
    chunk_overlap: int = Form(default=settings.chunk_overlap),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf files are supported.")

    raw = await file.read()
    total_pages, chunks = extract_and_chunk_pdf(
        file_bytes=raw,
        filename=file.filename,
        chunk_size=max(300, min(chunk_size, 2000)),
        chunk_overlap=max(0, min(chunk_overlap, 500)),
    )

    doc_id = str(uuid.uuid4())[:12]
    indexed_count = rag.index_document(doc_id=doc_id, filename=file.filename, chunks=chunks)

    return {
        "doc_id": doc_id,
        "filename": file.filename,
        "total_pages": total_pages,
        "chunks_indexed": indexed_count,
        "served_by": socket.gethostname(),
    }


@app.delete("/api/documents/{doc_id}")
def remove_document(doc_id: str):
    rag.delete_document(doc_id)
    return {"deleted": doc_id, "served_by": socket.gethostname()}


@app.post("/api/chat")
def chat(req: ChatRequest):
    result = rag.query(
        question=req.question.strip(),
        doc_ids=req.doc_ids,
        history=[m.model_dump() for m in req.history],
    )
    result["served_by"] = socket.gethostname()
    return result
