import base64
from io import BytesIO

from PIL import Image

from src.media_processor import process_image, prepare_audio


def test_image_downsampling():

    image = Image.new("RGBA", (4000, 3000))

    buffer = BytesIO()
    image.save(buffer, format="PNG")

    result = process_image(buffer.getvalue())

    decoded = base64.b64decode(result)

    processed = Image.open(BytesIO(decoded))

    assert processed.width == 2048
    assert processed.height == 1536
    assert processed.mode == "RGB"


def test_exif_orientation():

    image = Image.new("RGB", (4000, 3000))

    exif = image.getexif()
    exif[274] = 6

    buffer = BytesIO()

    image.save(buffer, format="JPEG", exif=exif)

    result = process_image(buffer.getvalue())

    processed = Image.open(
        BytesIO(base64.b64decode(result))
    )

    assert processed.width == 1536
    assert processed.height == 2048


def test_webm_audio_preparation():

    audio_bytes = b"\x1a\x45\xdf\xa3"

    audio_file = prepare_audio(
        audio_bytes,
        "audio.webm"
    )

    assert audio_file.name == "audio.webm"
    assert audio_file.read() == audio_bytes

    audio_file.close()