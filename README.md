
# VisionAudit AI

## Project Overview

VisionAudit AI is a full-stack multimodal application that combines image analysis, voice instructions, and real-time AI streaming.

Users can upload an image, record audio instructions, or enter text instructions. The application uses GPT-4o to analyze visual content and Whisper to transcribe audio. Detected objects and visual elements are displayed using bounding boxes.

## Features

- PNG and JPEG image uploads
- Microphone audio recording
- Whisper audio transcription
- GPT-4o visual analysis
- Real-time Server-Sent Events (SSE)
- Interactive SVG bounding boxes
- Show and hide bounding boxes
- Text instructions and clear text functionality
- Processing telemetry
- Docker Compose configuration

## Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- SVG
- MediaRecorder API
- Lucide React

### Backend

- Python 3.11
- FastAPI
- OpenAI GPT-4o
- Whisper
- Pydantic
- Pillow
- Server-Sent Events
- UV

### Deployment

- Docker
- Docker Compose

## System Architecture

```mermaid
sequenceDiagram
    actor User
    participant Frontend as Next.js Frontend
    participant Backend as FastAPI Backend
    participant Whisper as Whisper API
    participant GPT as GPT-4o

    User->>Frontend: Upload image and record audio
    Frontend->>Backend: POST /analyze
    Backend->>Backend: Process image

    opt Audio provided
        Backend->>Whisper: Send recorded audio
        Whisper-->>Backend: Return transcription
        Backend-->>Frontend: Transcription event
    end

    Backend->>GPT: Image and instructions

    loop Streaming response
        GPT-->>Backend: Response chunks
        Backend-->>Frontend: SSE text and box events
        Frontend->>Frontend: Update analysis and SVG
    end

    Backend-->>Frontend: Telemetry and completion
    Frontend-->>User: Display analysis results
```

## Project Structure

```text
multimodal-grounding-app/
├── backend/
│   ├── src/
│   │   ├── main.py
│   │   ├── schemas.py
│   │   ├── media_processor.py
│   │   └── multimodal_engine.py
│   ├── tests/
│   ├── pyproject.toml
│   ├── uv.lock
│   ├── Dockerfile
│   └── .dockerignore
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   │   ├── MediaUploader.tsx
│   │   │   ├── GroundingCanvas.tsx
│   │   │   └── StreamingConsole.tsx
│   │   └── lib/
│   │       └── sse_client.ts
│   ├── package.json
│   ├── Dockerfile
│   └── .dockerignore
├── docker-compose.yml
├── README.md
├── ai_prompt_log.md
└── .gitignore
```

## Environment Variables

Create a `.env` file inside the backend folder.

```env
OPENAI_API_KEY=your_openai_api_key
```

Create a `.env.local` file inside the frontend folder.

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Never commit real API keys to GitHub.

## Running Locally

### Backend

```bash
cd backend
uv sync
uv run uvicorn src.main:app --reload --port 8000
```

### Frontend

Open a separate terminal.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

Backend API documentation is available at:

http://localhost:8000/docs

## Running with Docker

Install and start Docker Desktop.

From the project root, run:

```bash
docker compose up --build
```

Open http://localhost:3000.

To stop the containers:

```bash
docker compose down
```

## Visual Grounding

The application uses normalized bounding box coordinates in the following format:

```text
[ymin, xmin, ymax, xmax]
```

Each coordinate ranges from 0 to 1000.

For example:

```text
[200, 100, 600, 500]
```

The coordinates are converted to relative image positions:

- X position = xmin / 1000
- Y position = ymin / 1000
- Width = (xmax - xmin) / 1000
- Height = (ymax - ymin) / 1000

The SVG overlay uses a 1000 by 1000 viewBox to support proportional scaling when the displayed image changes size.

Bounding boxes also include labels and severity levels:

- LOW
- MED
- HIGH

## Real-Time Streaming

The backend sends Server-Sent Events to the frontend.

Supported event types include:

- text: AI-generated analysis
- box: Detected bounding box
- transcription: Transcribed audio
- telemetry: Processing performance
- done: Analysis completion

The frontend processes these events and updates the interface dynamically.

## Processing Telemetry

The application displays:

- Audio transcription duration
- Time to first token (TTFT)
- Total processing duration

These measurements help evaluate application performance.

## Testing

Run the backend automated tests:

```bash
cd backend
uv run pytest -v
```

Test results during development:

- 8 tests passed

The tests cover image processing, audio preparation, coordinate validation, bounding box parsing, and streaming behavior.

## Known Limitations

- AI-generated bounding boxes may not perfectly match object boundaries.
- Audio recording requires browser microphone permission.
- Processing latency depends on network conditions and API response times.
- The application requires a valid OpenAI API key.

## Lessons Learned

This project helped me understand how to integrate multimodal AI models into a full-stack application.

I learned how to process images, transcribe audio, stream AI responses, validate normalized coordinates, and display visual grounding results using SVG overlays.

I also gained experience debugging browser permissions, managing Python dependencies, testing asynchronous APIs, and containerizing frontend and backend services using Docker.

## Author

Fathiya Yoosef

AI Engineering — Fall 2026

Week 8: Full-Stack Multimodal Application
