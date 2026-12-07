import json
import time
import logging
import asyncio

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse

from .media_processor import process_image
from .multimodal_engine import transcribe_audio, stream_analysis


app = FastAPI(
    title="VisionAudit AI",
    description="Multimodal Visual Grounding Application",
    version="1.0.0"
)

logger = logging.getLogger(__name__)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Home endpoint
@app.get("/")
async def home():
    return {
        "message": "VisionAudit AI Backend is running"
    }


# Health check
@app.get("/health")
async def health():
    return {"status": "healthy"}


# Multimodal analysis endpoint
@app.post("/analyze")
async def analyze(
    image: UploadFile = File(...),
    audio: UploadFile | None = File(None),
    query: str = Form("")
):

    if image.content_type not in [
        "image/jpeg",
        "image/png"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Only PNG and JPEG images are supported"
        )

    image_bytes = await image.read(10 * 1024 * 1024 + 1)

    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Image is too large"
        )

    audio_bytes = None
    audio_filename = "audio.webm"

    if audio:
        audio_bytes = await audio.read(20 * 1024 * 1024 + 1)
        audio_filename = audio.filename or "audio.webm"

        if len(audio_bytes) > 20 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Audio is too large"
            )

    async def event_generator():

        start_time = time.perf_counter()

        try:
            image_base64 = await asyncio.to_thread(
                process_image,
                image_bytes
            )

            user_query = query.strip()
            transcription_time = 0

            if audio_bytes:

                audio_start = time.perf_counter()

                transcription = await transcribe_audio(
                    audio_bytes,
                    audio_filename
                )

                transcription_time = (
                    time.perf_counter() - audio_start
                ) * 1000

                yield {
                    "event": "transcription",
                    "data": json.dumps({
                        "text": transcription
                    })
                }

                user_query = (
                    f"{user_query}\n{transcription}"
                ).strip()

            if not user_query:
                user_query = (
                    "Analyze this image and identify "
                    "important UI elements and usability issues."
                )

            async for event in stream_analysis(
                image_base64,
                user_query
            ):

                if event["event"] == "telemetry":

                    metrics = json.loads(event["data"])

                    metrics["transcription_ms"] = round(
                        transcription_time, 2
                    )

                    metrics["total_ms"] = round(
                        (time.perf_counter() - start_time) * 1000,
                        2
                    )

                    event["data"] = json.dumps(metrics)

                yield event

        except Exception:
            logger.exception("Analysis failed")

            yield {
                "event": "error",
                "data": json.dumps({
                    "message": "Analysis failed. Check backend logs."
                })
            }

    return EventSourceResponse(event_generator())