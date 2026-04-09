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
    extracted_text: str | None = None
    created_at: datetime
    score: int | None = None

    model_config = {"from_attributes": True}


class DiffChangeBlock(BaseModel):
    type: str  # "added" | "removed" | "changed" | "unchanged"
    old_text: str | None = None
    new_text: str | None = None
    section_hint: str | None = None
    word_changes: list[dict] | None = None


class VersionDiffResponse(BaseModel):
    from_version: int
    to_version: int
    changes: list[DiffChangeBlock]
    stats: dict


class ResumeUpdateRequest(BaseModel):
    name: str


class CreateVersionRequest(BaseModel):
    change_note: str | None = None
