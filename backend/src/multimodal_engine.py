import os
import json
import re
import time

from openai import AsyncOpenAI
from dotenv import load_dotenv

from .schemas import GroundedBox
from .media_processor import prepare_audio

load_dotenv()


# OpenAI client
def get_client():
    return AsyncOpenAI(
        api_key=os.getenv("OPENAI_API_KEY")
    )


# Audio transcription
async def transcribe_audio(
    audio_bytes: bytes,
    filename: str = "audio.webm"
) -> str:

    audio_file = prepare_audio(
        audio_bytes,
        filename
    )

    try:
        async with get_client() as client:
            response = await client.audio.transcriptions.create(
                model="whisper-1",
                file=audio_file
            )

            return response.text

    finally:
        audio_file.close()


# AI system prompt
SYSTEM_PROMPT = """
You are a multimodal visual grounding assistant.

Analyze the actual image provided in the user message.

You can identify visible objects, website elements,
design issues, and their spatial locations.

Follow the user's instructions.

For every detected object:
1. Describe what is visible.
2. Estimate its location within the image.
3. Emit a bounding box using this exact format:

<box label="Laptop" ymin="100" xmin="200" ymax="500" xmax="600" severity="LOW" />

Use coordinates normalized from 0 to 1000.

The top-left corner is (0, 0).
The bottom-right corner is (1000, 1000).

Coordinate order:
[ymin, xmin, ymax, xmax]

Severity must be LOW, MED, or HIGH.

Use LOW for ordinary objects without identified issues.

Analyze only the actual image.
Do not provide generic descriptions of typical scenes.
Do not invent objects.
Return approximate bounding boxes for visible objects.
"""


# Bounding box parser
def parse_box(tag: str) -> GroundedBox:

    attributes = dict(
        re.findall(r'(\w+)="([^"]*)"', tag)
    )

    return GroundedBox(
        label=attributes["label"],
        box_2d=[
            int(attributes["ymin"]),
            int(attributes["xmin"]),
            int(attributes["ymax"]),
            int(attributes["xmax"])
        ],
        severity=attributes["severity"]
    )


# Real-time streaming analysis
async def stream_analysis(
    image_base64: str,
    query: str
):

    start_time = time.perf_counter()
    first_token_time = None
    buffer = ""

    async with get_client() as client:

        stream = await client.chat.completions.create(
            model="gpt-4o",
            stream=True,
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT
                },
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": query
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": (
                                    "data:image/jpeg;base64,"
                                    + image_base64
                                )
                            }
                        }
                    ]
                }
            ]
        )

        async with stream:
            async for chunk in stream:

                if not chunk.choices:
                    continue

                delta = chunk.choices[0].delta.content

                if not delta:
                    continue

                if first_token_time is None:
                    first_token_time = (
                        time.perf_counter() - start_time
                    ) * 1000

                buffer += delta

                while buffer:

                    index = buffer.find("<")

                    if index == -1:
                        yield {
                            "event": "text",
                            "data": json.dumps({
                                "text": buffer
                            })
                        }

                        buffer = ""
                        break

                    if index > 0:
                        yield {
                            "event": "text",
                            "data": json.dumps({
                                "text": buffer[:index]
                            })
                        }

                        buffer = buffer[index:]

                    if buffer.startswith("<box"):

                        end = buffer.find("/>")

                        if end == -1:
                            if len(buffer) > 8192:
                                buffer = ""

                            break

                        tag = buffer[:end + 2]
                        buffer = buffer[end + 2:]

                        try:
                            box = parse_box(tag)

                            yield {
                                "event": "box",
                                "data": box.model_dump_json()
                            }

                        except (ValueError, KeyError):
                            continue

                
                    elif "<box".startswith(buffer):
                        break

                    else:
                        yield {
                            "event": "text",
                            "data": json.dumps({
                                "text": buffer[0]
                            })
                        }

                        buffer = buffer[1:]

    if buffer and not buffer.startswith("<"):
        yield {
            "event": "text",
            "data": json.dumps({
                "text": buffer
            })
        }

    total_time = (
        time.perf_counter() - start_time
    ) * 1000

    yield {
        "event": "telemetry",
        "data": json.dumps({
            "ttft_ms": round(first_token_time or 0, 2),
            "total_ms": round(total_time, 2)
        })
    }

    yield {
        "event": "done",
        "data": json.dumps({
            "status": "completed"
        })
    }