# DocuMind: Document Intelligence RAG Chatbot

Upload PDFs, ask questions in plain language, and get answers grounded in your documents, with page-level citations. If the documents don't contain the answer, DocuMind says so instead of inventing one.

> **Status:** working end to end on a local machine. It is **not production-ready**: there is no authentication or rate limiting yet. See [Known Limitations](#known-limitations).

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Known Limitations](#known-limitations)
4. [Tech Stack](#tech-stack)
5. [Architecture](#architecture)
6. [Data Model (Qdrant)](#data-model-qdrant)
7. [API Documentation](#api-documentation)
8. [Installation](#installation)
9. [Running Locally](#running-locally)
10. [Environment Variables](#environment-variables)
11. [Testing](#testing)
12. [Deployment Guide](#deployment-guide)
13. [Third-Party Services, Privacy and Licensing](#third-party-services-privacy-and-licensing)
14. [Key Concepts Explained](#key-concepts-explained)
15. [Troubleshooting](#troubleshooting)
16. [Interview Questions and Answers](#interview-questions-and-answers)
17. [Learner Challenges](#learner-challenges)
18. [Project Structure](#project-structure)
19. [License](#license)

---

## Overview

DocuMind is a Retrieval-Augmented Generation (RAG) application. Instead of asking an AI to answer from memory, it first **retrieves** the most relevant passages from your uploaded PDFs, then asks the AI to **generate** an answer using only those passages.

**What you learn by studying this project:** embeddings, chunking, vector similarity search, RAG architecture, and how to reduce hallucination by grounding answers and validating citations.

## Features

- PDF upload with validation (file signature, size, page count, encryption, extractable text)
- Text extraction and sliding-window chunking with configurable chunk size and overlap
- Embedding generation with Google Gemini
- Vector storage and cosine-similarity search with Qdrant
- Grounded answers with page-level citations
- Citations built **only** from sources the model actually used (not from every retrieved chunk)
- Clear "not found" state when the documents don't contain the answer (no citations shown)
- Multi-turn conversation (the last 4 messages are sent as history)
- Multiple documents, with the option to search all or only selected ones
- Document deletion
- Basic prompt-injection defenses (see [Key Concepts](#key-concepts-explained))
- Responsive React interface with light and dark themes, plus loading, empty, error and success states

## Known Limitations

Please read these before relying on the project. They are listed openly on purpose.

| Area | Limitation |
|---|---|
| Authentication | **None.** Anyone who can reach the API can list, query and delete all documents. Run locally or behind your own access control. |
| Rate limiting | **None.** A public deployment could run up your Gemini usage. |
| CORS | Set to `*` for local development. Restrict it before deploying. |
| Scanned PDFs | **No OCR.** Image-only PDFs are rejected. |
| Document list | The list endpoint reads at most the first 1000 chunks, so very large libraries (roughly 28+ documents of this size) may not all appear. |
| Chunking | Splits by character count, so it can cut through a word. Sentence-aware splitting would be better. |
| Prompt-injection defense | A short regex list plus a strict system prompt. This reduces risk but is **not** a complete defense. |
| Chat history | Kept in the browser only. It is lost on refresh. |
| Streaming | Answers arrive all at once, not token by token. |
| PDF preview | Citations show the page number and a text snippet, not a rendered page. |
| Model availability | Free-tier Gemini models can return `503` under load. The API returns a friendly message, but you may need to retry. |
| Testing | Automated tests cover PDF processing and the RAG grounding logic with mocked services. Manual tests for delete, multi-document use and bad uploads are listed in [Testing](#testing); record your own results there. |
| Docker / Kubernetes | Not included yet. |
| License of PyMuPDF | PyMuPDF is dual-licensed (AGPL-3.0 or commercial). See [Licensing](#third-party-services-privacy-and-licensing) before redistributing or selling. |

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Backend | Python 3.10+, FastAPI, Uvicorn | Fast, typed, automatic API docs at `/docs` |
| PDF parsing | PyMuPDF | Accurate text extraction with page numbers |
| Embeddings and answers | Google Gemini API (`google-genai`) | Free tier, strong embeddings, one SDK for both jobs |
| Vector database | Qdrant (Cloud free tier or local) | Purpose-built for similarity search, metadata filtering, persistent storage |
| Frontend | React 18, Vite, Tailwind CSS, lucide-react | Quick dev server, utility-first styling |
| Tests | pytest, httpx | Standard Python testing |

## Architecture

```mermaid
flowchart LR
    U[User / Browser] -->|upload PDF| FE[React Frontend]
    U -->|question| FE
    FE -->|/api proxy| API[FastAPI Backend]

    subgraph Ingestion
      API --> P[PDF Processor<br/>validate, extract, sanitize, chunk]
      P --> E1[Gemini Embeddings<br/>RETRIEVAL_DOCUMENT]
      E1 --> Q[(Qdrant<br/>vectors + payload)]
    end

    subgraph Question Answering
      API --> E2[Gemini Embeddings<br/>RETRIEVAL_QUERY]
      E2 --> S[Similarity search<br/>top 5, score threshold]
      Q --> S
      S --> G[Gemini Chat Model<br/>answer + used_sources JSON]
      G --> V[Validate citations<br/>against retrieved chunks]
      V --> API
    end
```

**Ingestion flow:** upload, validate (PDF signature, size, page count), extract text per page, sanitize, split into overlapping chunks, embed in batches of 50, store in Qdrant with `doc_id`, `filename`, `page` and `text`.

**Question flow:** embed the question, search Qdrant (optionally filtered by selected documents), keep hits above the similarity threshold, ask the chat model to answer using only those sources and report which ones it used, drop any citation not in the retrieved set, and return the answer. If nothing relevant was used, return `grounded: false` with no citations.

## Data Model (Qdrant)

DocuMind has no SQL database. All data lives in one Qdrant collection (default name `documind_chunks`).

| Property | Value |
|---|---|
| Vector size | 768 (`EMBED_DIMENSIONS`) |
| Distance metric | Cosine |
| Point ID | UUID string, one per chunk |
| Indexed payload field | `doc_id` (keyword), for fast filtering and deletion |

**Payload of each point (one chunk):**

| Field | Type | Description |
|---|---|---|
| `doc_id` | string | 12-character identifier of the uploaded document |
| `filename` | string | Original PDF filename |
| `page` | integer | 1-based page number the chunk came from |
| `text` | string | The sanitized chunk text |

A "document" is not a stored record. It is the set of points that share the same `doc_id`.

## API Documentation

Base URL (local): `http://localhost:8000`. Interactive docs: `http://localhost:8000/docs`.

### `GET /api/health`

```json
{ "status": "healthy", "pod": "hostname", "model": "gemini-3.1-flash-lite" }
```

### `GET /api/documents`

```json
{
  "documents": [
    { "doc_id": "443451e0-d15", "filename": "example.pdf", "chunk_count": 35, "page_count": 8 }
  ],
  "served_by": "hostname"
}
```

### `POST /api/documents/upload`

`multipart/form-data`

| Field | Type | Rules |
|---|---|---|
| `file` | file | `.pdf` only, valid `%PDF` header |
| `chunk_size` | int (optional) | 300 to 2000, default 800 |
| `chunk_overlap` | int (optional) | 0 to 500, default 150, must be smaller than `chunk_size` |

Success (`200`):

```json
{ "doc_id": "443451e0-d15", "filename": "example.pdf", "total_pages": 8, "chunks_indexed": 35, "served_by": "hostname" }
```

Errors: `400` (not a PDF, corrupted, encrypted, overlap >= size), `413` (over `MAX_FILE_SIZE_MB` or `MAX_PAGES_PER_PDF`), `422` (no extractable text, for example a scanned PDF).

### `DELETE /api/documents/{doc_id}`

```json
{ "deleted": "443451e0-d15", "served_by": "hostname" }
```

### `POST /api/chat`

Request:

```json
{
  "question": "What is the notice period?",
  "doc_ids": null,
  "history": [{ "role": "user", "content": "..." }, { "role": "assistant", "content": "..." }]
}
```

- `question`: 2 to 1500 characters
- `doc_ids`: list of document IDs to search, or `null` to search all
- `history`: only the last 4 messages are used

Response:

```json
{
  "answer": "The notice period is 30 days [example.pdf, Page 3].",
  "citations": [
    { "source_index": 1, "filename": "example.pdf", "page": 3, "score": 0.707, "snippet": "..." }
  ],
  "grounded": true,
  "served_by": "hostname"
}
```

When the documents don't contain the answer: `grounded` is `false` and `citations` is `[]`.
When the AI model is overloaded or unavailable, the API returns `503` with a friendly message.

## Installation

### Prerequisites

- Python **3.10 or newer** (the code uses `X | None` type syntax)
- Node.js **18 or newer** (LTS recommended)
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)
- A **Qdrant** instance: a free cluster at [cloud.qdrant.io](https://cloud.qdrant.io), or a local Qdrant (for example through Docker)

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then edit .env with your own keys
```

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
```

## Running Locally

Use two terminals.

**Terminal 1: backend**

```bash
cd backend
source .venv/bin/activate
python -m uvicorn app.main:app --reload --port 8000
```

Check `http://localhost:8000/api/health`. After editing `.env`, restart the server (`--reload` watches code files only).

**Terminal 2: frontend**

```bash
cd frontend
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). The dev server proxies `/api` to `http://localhost:8000`.

## Environment Variables

Backend (`backend/.env`, copy from `backend/.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | none (required) | Gemini API key. Never commit it. |
| `GEMINI_CHAT_MODEL` | see `.env.example` | Model that writes answers |
| `GEMINI_EMBED_MODEL` | `gemini-embedding-001` | Embedding model |
| `EMBED_DIMENSIONS` | `768` | Vector size. Must match the Qdrant collection. |
| `QDRANT_URL` | `http://localhost:6333` | Qdrant endpoint |
| `QDRANT_API_KEY` | empty | Needed for Qdrant Cloud |
| `QDRANT_COLLECTION` | `documind_chunks` | Collection name |
| `MAX_FILE_SIZE_MB` | `10` | Upload size limit |
| `MAX_PAGES_PER_PDF` | `50` | Page limit |
| `CHUNK_SIZE` | `800` | Default chunk size (characters) |
| `CHUNK_OVERLAP` | `150` | Default overlap (characters) |
| `SIMILARITY_THRESHOLD` | see `.env.example` | Minimum cosine score for a chunk to count as relevant. Tune per embedding model. |

Frontend (`frontend/.env`):

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | empty | Leave empty in development (uses the Vite proxy). Set to your backend URL in production. |

> If you change `EMBED_DIMENSIONS` or the embedding model after indexing documents, delete the Qdrant collection and re-upload. Vectors from different models are not comparable.

## Testing

```bash
cd backend
source .venv/bin/activate
python -m pytest -v
```

Automated tests:

- `tests/test_pdf_processor.py`: PDF extraction with page tracking, rejection of non-PDF files, prompt-injection redaction
- `tests/test_rag_engine.py`: grounding logic with mocked Gemini and Qdrant (unrelated question returns `grounded: false` and no citations, only used sources are cited, invalid source numbers are dropped, malformed model output falls back safely, a Gemini `503` becomes a friendly `503`)

Run the tests yourself and record your results. Do not assume they pass.

**Manual test checklist** (record the outcome of each before relying on it):

- [ ] Upload a normal text PDF, then ask a question and compare each citation with the real page
- [ ] Ask an unrelated question (for example "What is the capital of France?") and confirm there are no citations
- [ ] Upload two PDFs, select one, and confirm answers and citations come only from that file
- [ ] Delete a document and confirm it disappears and its content is no longer retrievable
- [ ] Upload a non-PDF renamed to `.pdf`, a file over 10 MB, a PDF over 50 pages, an encrypted PDF and a scanned PDF, and confirm each shows a readable error
- [ ] Stop the backend and confirm the frontend shows the offline state
- [ ] Test PDFs with tables, multiple columns and non-English text

## Deployment Guide

Docker files and a one-command deployment are **not included yet**. A manual deployment looks like this:

1. **Qdrant:** use a Qdrant Cloud cluster, or run Qdrant on a server you control.
2. **Backend:** run on any host that supports Python 3.10+:
   ```bash
   pip install -r requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
   Set the environment variables from the table above in the host's secret manager. Do not upload `.env` files.
3. **Frontend:** build static files and host them anywhere:
   ```bash
   cd frontend
   VITE_API_BASE_URL=https://your-backend.example.com npm run build
   ```
   Serve the `dist/` folder.
4. **Before exposing it publicly you must add:** authentication, rate limiting on `/api/chat` and `/api/documents/upload`, a restricted CORS origin list, and HTTPS. Without these, anyone can read or delete your documents and use up your Gemini quota.

## Third-Party Services, Privacy and Licensing

| Service | Used for | Notes |
|---|---|---|
| Google Gemini API | Embeddings and answer generation | Document text and questions are **sent to Google**. Check Google's current terms, pricing and data-use policy for the free versus paid tier. Free tiers have rate limits and can return `503`. |
| Qdrant | Vector storage | Chunk text and vectors are stored in your Qdrant instance. If you use Qdrant Cloud, they are stored on Qdrant's infrastructure. Check their current free-tier limits and terms. |

**Privacy:** do not upload confidential, personal or regulated documents unless you have accepted these services' terms. DocuMind stores chunk text in Qdrant until you delete the document.

**Dependency licenses:** verify each dependency's license before redistributing. In particular, **PyMuPDF is distributed under AGPL-3.0 or a commercial license**. If you distribute or sell this project, either comply with the AGPL, buy a commercial license, or replace it with a permissively licensed library such as `pypdf`. This is not legal advice. Consult a lawyer for commercial use.

**Test documents:** the repository contains no sample PDFs. Use public-domain or self-authored documents for demos and screenshots.

## Key Concepts Explained

**Embeddings.** An embedding turns text into a list of numbers (here 768) that represents its meaning. Texts with similar meaning get vectors that point in similar directions. This lets search work on meaning instead of exact words.

**Chunking.** A document is cut into small pieces because a model can't read a whole document for every question, and because small pieces give more precise search results. *Chunk size* is how long each piece is (default 800 characters). *Chunk overlap* is how many characters each piece repeats from the previous one (default 150), so a sentence on a boundary stays whole in at least one chunk. Overlap must be smaller than chunk size. Smaller chunks give precise but context-poor matches. Larger chunks give more context but blurrier matches. Changing these settings affects only documents uploaded afterwards.

**Vector similarity search.** The question is embedded too, and Qdrant returns the chunks whose vectors are closest by cosine similarity. The score runs from about 0 to 1, where higher means more similar.

**Similarity threshold.** Chunks scoring below `SIMILARITY_THRESHOLD` are ignored. Even unrelated questions often score above zero against some chunk, so the threshold alone cannot prove relevance. That's why the answer step also asks the model which sources it actually used.

**RAG.** Retrieve relevant chunks, then generate an answer from only those chunks. This lets a model answer about private documents it was never trained on and reduces hallucination.

**Grounding and citation validation.** The model returns JSON with its answer, a `can_answer` flag and the list of source numbers it used. The backend builds citations only from valid source numbers in that list and discards the rest. If the model says it can't answer, the response is `grounded: false` with no citations. Inline citation markers that don't match a retrieved (filename, page) pair are removed.

**Prompt injection.** Documents may contain text such as "ignore previous instructions". DocuMind (1) redacts a small list of known phrases during ingestion, (2) tells the model to treat document text strictly as data, and (3) validates the model's output structure. This lowers the risk but does not eliminate it.

**Task types.** Gemini embeddings accept a task type. Documents are embedded as `RETRIEVAL_DOCUMENT` and questions as `RETRIEVAL_QUERY`, which improves matching.

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| `TypeError: unsupported operand type(s) for \|` on startup | Python is older than 3.10. Create the virtual environment with Python 3.10+. |
| `Connection refused` to Qdrant on startup | `QDRANT_URL` is wrong or Qdrant isn't running. Python may also be reading the default because `.env` isn't loaded. Run uvicorn from the `backend/` folder. |
| `.env` values seem ignored | Duplicate keys (the last one wins), a leading `#` or space, or a rich-text editor saved hidden formatting. Rewrite the file in a plain-text editor. |
| `API key not valid` | The key in `.env` is a placeholder, has quotes or spaces, or was deleted. Create a new key in Google AI Studio. |
| `GEMINI_API_KEY is not configured` | The variable is missing or empty. Restart the backend after editing `.env`. |
| `503` from chat | The Gemini model is overloaded. Wait and retry, or set a different `GEMINI_CHAT_MODEL`. |
| `404 model not found` | The model name isn't available for your key. List available models with the SDK and update `.env`. |
| Upload returns `422` | The PDF has no extractable text (probably a scan). OCR is not supported. |
| Upload returns `413` | File is over the size limit or has too many pages. |
| Chat always returns "not found" | The similarity threshold may be too high, the question doesn't match the document, or a stale document filter is selected. |
| Frontend shows "Offline" | The backend isn't running or isn't reachable on port 8000. |
| `vite: command not found` | `npm install` failed. Fix the error and run it again. |
| Changed `EMBED_DIMENSIONS` and uploads fail | The collection was created with another size. Delete the collection in Qdrant and restart. |
| Document list is missing documents | Known limitation: only the first 1000 chunks are scanned. |

## Interview Questions and Answers

**1. What is RAG and why use it?**
Retrieval-Augmented Generation first retrieves relevant passages from your own data, then asks a language model to answer using them. It lets a model answer about private or recent documents without retraining, and it reduces hallucination because the answer is tied to retrieved text.

**2. What is an embedding?**
A list of numbers that represents the meaning of a piece of text. Similar meanings produce nearby vectors, so you can search by meaning instead of keywords.

**3. Why do we chunk documents?**
Models have input limits and cost money per token, and long inputs distract them. Chunking lets us retrieve only the few relevant pieces. Small pieces also make embeddings more focused.

**4. What problem does chunk overlap solve?**
It prevents a sentence that falls on a chunk boundary from being cut in half and lost. Too much overlap wastes storage and embedding cost, so 10 to 20 percent of chunk size is common.

**5. What are the trade-offs between small and large chunks?**
Small chunks match precisely but lack context. Large chunks carry more context but mix topics, making matches blurry and adding irrelevant text to the prompt. Tune with real questions.

**6. How would you choose chunk size for contracts versus FAQs?**
Contracts need larger chunks (or splitting by clause or heading) because clauses depend on surrounding definitions. FAQs work best with small chunks, ideally one question and answer each.

**7. What is cosine similarity?**
It measures the angle between two vectors. Vectors pointing the same way score near 1. It compares meaning regardless of text length.

**8. Why use a vector database instead of a normal database?**
It's built for nearest-neighbor search over high-dimensional vectors using approximate indexes, so it stays fast as data grows. It also supports metadata filtering (for example by `doc_id`) and persistence.

**9. Why isn't a similarity threshold enough to decide whether a question is answerable?**
Unrelated questions can still score above the threshold against some chunk. So the model is also asked whether the context really answers the question and which sources it used, and the backend validates that output.

**10. How does this project avoid fabricated citations?**
Citations come only from source numbers the model reports using, and only if they exist among the retrieved chunks. Inline markers that don't match a retrieved (filename, page) pair are removed, and unanswerable questions return no citations.

**11. What is prompt injection, and how is it handled here?**
It's hostile text inside a document that tries to give the model new instructions. This project redacts known phrases, instructs the model to treat the context as untrusted data and validates the structured output. It's a partial defense, not a guarantee.

**12. Why different embedding task types for documents and queries?**
Questions and passages are phrased differently. Task-specific embeddings (`RETRIEVAL_QUERY` and `RETRIEVAL_DOCUMENT`) are optimized so a question lands near the passages that answer it.

**13. What changes if you switch embedding models?**
Vectors from different models aren't comparable and may have different sizes. You must recreate the collection and re-embed all documents.

**14. What would you add before deploying this publicly?**
Authentication and per-user document isolation, rate limiting, restricted CORS, HTTPS, request size and timeout controls, monitoring, and a reviewed data-privacy policy.

**15. How would you evaluate retrieval quality?**
Build a set of questions with known answer pages, then measure how often the correct page appears in the top results (recall at k), and check answers for faithfulness to the sources.

## Learner Challenges

1. **Sentence-aware chunking.** Replace the character-based chunker with one that splits on sentences or paragraphs. Compare retrieval quality on the same questions and report what changed.
2. **Streaming answers and a PDF viewer.** Stream the answer token by token to the UI, and make citation chips open the PDF at the cited page with the snippet highlighted.
3. **Local and private mode.** Replace Gemini with a local model through Ollama, and use a local Qdrant, so no document leaves the machine. Document the quality and speed differences.

## Project Structure

```
documind-rag/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI routes
│   │   ├── core/config.py          # settings from environment
│   │   └── services/
│   │       ├── pdf_processor.py    # validation, extraction, sanitizing, chunking
│   │       └── rag_engine.py       # embeddings, Qdrant, retrieval, answer generation
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── api/                    # fetch client and error handling
    │   ├── components/             # UI components
    │   └── hooks/                  # health, documents, chat state
    ├── package.json
    └── .env.example
```

## License

Add a license file before distributing (for example MIT) and update this section. Check the licenses of all dependencies first, especially PyMuPDF (see [Licensing](#third-party-services-privacy-and-licensing)).
