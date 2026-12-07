from typing import Literal
from pydantic import BaseModel, Field, model_validator


class GroundedBox(BaseModel):
    label: str = Field(min_length=1)

    box_2d: list[int] = Field(
        min_length=4,
        max_length=4
    )

    severity: Literal["LOW", "MED", "HIGH"]

    @model_validator(mode="after")
    def validate_coordinates(self):
        ymin, xmin, ymax, xmax = self.box_2d

        if not (
            0 <= ymin < ymax <= 1000
            and 0 <= xmin < xmax <= 1000
        ):
            raise ValueError("Invalid bounding box coordinates")

        return self


class StreamEvent(BaseModel):
    type: Literal[
        "text",
        "box",
        "transcription",
        "telemetry",
        "error",
        "done"
    ]

    data: str | GroundedBox | dict | None = None