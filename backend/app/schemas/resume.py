import uuid
from datetime import datetime

from pydantic import BaseModel


class ResumeResponse(BaseModel):
    id: uuid.UUID
    name: str
    original_filename: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    latest_score: int | None = None

    model_config = {"from_attributes": True}


class ResumeDetailResponse(ResumeResponse):
    extracted_text: str | None


class ResumeVersionResponse(BaseModel):
    id: uuid.UUID
    version_num: int
    change_note: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class CreateVersionRequest(BaseModel):
    change_note: str | None = None
