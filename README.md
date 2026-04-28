# SplitBill

Split restaurant bills from a photo. Upload a bill image, verify the extracted items, assign them to people, and get a per-person cost breakdown including tax and service charge.

Runs fully locally — no external APIs, no accounts, no data leaves your machine.

## Features

- **Photo OCR** — extract line items from a bill photo using PaddleOCR
- **Verify & correct** — review and edit the extracted items before splitting
- **Flexible assignment** — assign each item to one or multiple people (shared items split equally)
- **Tax & SC handling** — auto-detected from the bill; distributed proportionally or equally (your choice)
- **Clean split view** — summary + itemized breakdown per person, optimized for screenshotting

## Tech Stack

- **Backend**: Python, FastAPI, PaddleOCR
- **LLM parsing**: Ollama (`llama3.2:3b`) — converts raw OCR text to structured JSON
- **Frontend**: React, Vite
- **Containerization**: Docker Compose

## Prerequisites

- [Docker](https://www.docker.com/products/docker-desktop/) and Docker Compose
- [Ollama](https://ollama.com/) (if running without Docker)

## Running with Docker (recommended)

```bash
cd splitbill
docker compose up --build
```

**First run takes time** — the backend image bakes PaddleOCR models during the build, and the `ollama-model-init` service downloads `llama3.2:3b` (~2GB). The backend won't start until the model download completes. Subsequent starts are fast.

Once running, open [http://localhost:3000](http://localhost:3000) in your browser.

### Accessing from your phone (same WiFi)

The service binds to all network interfaces, so any device on the same network can reach it.

1. Find your machine's local IP:
   ```bash
   # macOS
   ipconfig getifaddr en0

   # Linux
   hostname -I | awk '{print $1}'
   ```
2. Open `http://<your-ip>:3000` on your phone's browser — no extra setup needed.

### How the services connect

| Service | Role | Exposed |
|---|---|---|
| `frontend` | nginx — serves the React app, proxies `/api/` to backend | Port 3000 (all interfaces) |
| `backend` | FastAPI — runs PaddleOCR and calls Ollama | Internal only |
| `ollama` | LLM inference — stores the model in a named volume | Internal only |
| `ollama-model-init` | One-time init — pulls `llama3.2:3b` then exits | — |

### Resource configuration

By default the stack runs **CPU-only**, suitable for Intel Mac and most machines without a GPU.

**To enable GPU acceleration** (NVIDIA): uncomment the `deploy` block under the `ollama` service in `docker-compose.yml`:
```yaml
deploy:
  resources:
    reservations:
      devices:
        - driver: nvidia
          count: 1
          capabilities: [gpu]
```

**Recommended minimums:**
| Setup | RAM | Notes |
|---|---|---|
| CPU only (default) | 8GB | Intel Mac 2019, typical laptops |
| NVIDIA GPU | 8GB RAM + 4GB VRAM | Faster OCR and LLM inference |
| Apple Silicon | 8GB unified | Ollama uses Metal automatically, no config change needed |

## Running locally (without Docker)

### Backend
```bash
cd backend
pip install -r requirements.txt
# Ensure Ollama is running: ollama serve
# Pull the model: ollama pull llama3.2:3b
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Usage

1. **Upload** — take a photo of your bill and upload it
2. **Verify** — check the extracted items; edit names, prices, or re-flag tax/SC lines if needed
3. **Assign** — add people by name, tap items to assign them; choose how tax/SC is split
4. **Done** — view and screenshot the per-person breakdown

## Notes

- Runs fully offline after initial model download
- No data is stored between sessions
- Best results with clear, well-lit photos of printed receipts
- Thermal receipt photos may need a retry if OCR misreads faded text
