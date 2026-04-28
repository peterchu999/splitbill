# SplitBill — Project Knowledge

## Overview

A locally-hosted web app to split restaurant/dining bills from a photo.
The user uploads a bill photo, verifies the OCR output, assigns items to people, and gets a detailed cost breakdown per person.

## Tech Stack

| Layer | Choice | Rationale |
|---|---|---|
| Backend | Python + FastAPI | PaddleOCR and Ollama Python clients are native to Python |
| Frontend | React + Vite | Handles interactive item assignment and responsive layout |
| OCR | PaddleOCR | Best accuracy/speed tradeoff on CPU-only (Intel Mac) |
| LLM parsing | Ollama (`llama3.2:3b`) | Converts raw OCR text → structured JSON; runs locally |
| Containerization | Docker + Docker Compose | Multi-service orchestration with resource annotations |

**No database.** State is ephemeral per session — passed client-side between pages via React state/router.

## Page Flow

```
1. Upload Bill
      ↓ (image → PaddleOCR → Ollama → structured JSON)
2. Verify OCR
      ↓ (user edits items, confirms tax/SC flags)
3. Assign Items
      ↓ (add people, assign items, select tax distribution)
4. Split Detail
```

## Pages — Detailed Spec

### Page 1: Upload Bill
- Single file upload input (photo of bill)
- Triggers backend pipeline: PaddleOCR → Ollama structured extraction
- Shows loading state during processing

### Page 2: Verify OCR
- Displays extracted line items in an editable table: `name | qty | unit price | total | type (item/tax/SC)`
- Tax and service charge lines are auto-flagged by Ollama; user can re-flag any line
- User can edit, delete, or add rows
- Proceeds to next page only when user confirms

### Page 3: Assign Items
- Add people by name (free text); minimum 1 person required
- Each item can be assigned to one or more people (shared split — divided equally among assignees)
- Tax/SC distribution dropdown (applied globally):
  - **Proportional** — each person's tax share = their subtotal / bill subtotal × total tax
  - **Equal** — tax divided equally among all people
- Unassigned items are flagged visually

### Page 4: Split Detail
- **Section 1 — Summary**: final amount owed per person (clean, screenshot-friendly)
- **Section 2 — Breakdown**: per person, list of items with price + their share of tax/SC
- Responsive layout, no login/sharing needed — optimized for copy & screenshot

## OCR Pipeline

```
Image upload
  → PaddleOCR   (raw text extraction, ~3–5s on Intel CPU)
  → Ollama      (prompt: parse raw text into JSON: [{name, qty, unit_price, total, type}])
  → Frontend    (user verifies and corrects)
```

Ollama prompt must instruct the model to classify each line as: `item`, `tax`, `service_charge`, `discount`, or `total`.

## Key Design Decisions & Constraints

- **Intel Mac 2019, CPU-only** — no GPU acceleration. PaddleOCR chosen over Surya/EasyOCR for this reason. Ollama uses `llama3.2:3b` (small enough for CPU).
- **Single user, local only** — no auth, no multi-tenancy, no database persistence.
- **Shared item splitting** — when one item is assigned to N people, each pays `item_total / N`.
- **Tax/SC distribution** — user selects per-session via dropdown (proportional or equal).
- **Discounts** — extracted by Ollama but handled as negative items; assignment TBD in implementation.
- **No export** — result page is designed for easy screenshotting (clean layout, no clutter).

## Docker Setup

Three services in `docker-compose.yml`:
1. **backend** — FastAPI + PaddleOCR (Python)
2. **frontend** — React/Vite (built static, served via nginx or backend)
3. **ollama** — Ollama service (model pulled on first start)

Resource annotations in docker-compose are comments guiding adjustment:
- CPU-only (default, Intel Mac): memory limit ~4GB total, no GPU config
- GPU-enabled machines: uncomment nvidia runtime / `device_requests` blocks

## Project Structure (target)

```
splitbill/
├── backend/
│   ├── main.py           # FastAPI app
│   ├── ocr.py            # PaddleOCR extraction
│   ├── parser.py         # Ollama structured parsing
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/        # Upload, Verify, Assign, Detail
│   │   ├── components/
│   │   └── App.jsx
│   └── package.json
├── docker-compose.yml
├── backend/Dockerfile
├── frontend/Dockerfile
├── CLAUDE.md
└── README.md
```
