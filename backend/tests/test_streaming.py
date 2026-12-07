import json
from io import BytesIO

import pytest

from PIL import Image
from httpx import AsyncClient, ASGITransport
from pydantic import ValidationError

from src.main import app
from src.schemas import GroundedBox
from src.multimodal_engine import parse_box


def test_valid_coordinates():

    box = GroundedBox(
        label="Submit Button",
        box_2d=[100, 200, 500, 600],
        severity="HIGH"
    )

    assert box.box_2d == [100, 200, 500, 600]


def test_invalid_coordinates():

    with pytest.raises(ValidationError):

        GroundedBox(
            label="Invalid Button",
            box_2d=[100, 200, 1500, 600],
            severity="HIGH"
        )


def test_bounding_box_parser():

    tag = (
        '<box label="Button" ymin="100" '
        'xmin="200" ymax="500" xmax="600" '
        'severity="HIGH" />'
    )

    box = parse_box(tag)

    assert box.label == "Button"
    assert box.box_2d == [100, 200, 500, 600]
    assert box.severity == "HIGH"


@pytest.mark.asyncio
async def test_sse_streaming(monkeypatch):

    async def mock_stream(image_base64, query):

        yield {
            "event": "text",
            "data": json.dumps({
                "text": "Analyzing image"
            })
        }

        yield {
            "event": "box",
            "data": json.dumps({
                "label": "Button",
                "box_2d": [100, 200, 500, 600],
                "severity": "HIGH"
            })
        }

        yield {
            "event": "done",
            "data": json.dumps({
                "status": "completed"
            })
        }

    monkeypatch.setattr(
        "src.main.stream_analysis",
        mock_stream
    )

    image = Image.new("RGB", (500, 500))

    buffer = BytesIO()
    image.save(buffer, format="PNG")

    transport = ASGITransport(app=app)

    async with AsyncClient(
        transport=transport,
        base_url="http://test"
    ) as client:

        response = await client.post(
            "/analyze",
            files={
                "image": (
                    "test.png",
                    buffer.getvalue(),
                    "image/png"
                )
            },
            data={
                "query": "Identify buttons"
            }
        )

    assert response.status_code == 200

    assert "text/event-stream" in (
        response.headers["content-type"]
    )

    assert "event: text" in response.text
    assert "event: box" in response.text
    assert "event: done" in response.text


def test_responsive_coordinate_projection():

    coordinates = [100, 200, 500, 600]

    rendered_width = 500
    rendered_height = 500

    ymin, xmin, ymax, xmax = coordinates

    projected = [
        ymin / 1000 * rendered_height,
        xmin / 1000 * rendered_width,
        ymax / 1000 * rendered_height,
        xmax / 1000 * rendered_width
    ]

    assert projected == [50, 100, 250, 300]