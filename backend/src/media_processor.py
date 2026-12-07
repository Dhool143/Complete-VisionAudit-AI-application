import base64
from io import BytesIO

from PIL import Image, ImageOps


MAX_IMAGE_SIZE = 2048


def process_image(image_bytes: bytes) -> str:
    with Image.open(BytesIO(image_bytes)) as image:

        image = ImageOps.exif_transpose(image)

        image = image.convert("RGB")

        image.thumbnail(
            (MAX_IMAGE_SIZE, MAX_IMAGE_SIZE)
        )

        buffer = BytesIO()

        image.save(
            buffer,
            format="JPEG",
            quality=85
        )

        return base64.b64encode(
            buffer.getvalue()
        ).decode("utf-8")


def prepare_audio(
    audio_bytes: bytes,
    filename: str = "audio.webm"
):
    audio_file = BytesIO(audio_bytes)

    audio_file.name = filename

    return audio_file