import uuid
from datetime import datetime

from pydantic import BaseModel


class JobMatchRequest(BaseModel):
    job_description: str


class SectionScore(BaseModel):
    section: str
    score: int
    feedback: str
    suggestions: list[str]


class KeywordMatch(BaseModel):
    matched: list[str]
    missing: list[str]


class ScoreResponse(BaseModel):
    id: uuid.UUID
    overall_score: int
    section_scores: dict
    keyword_matches: dict
    ai_feedback: dict
    job_description: str | None
    scored_at: datetime
    version_id: uuid.UUID | None = None
    version_num: int | None = None

    model_config = {"from_attributes": True}
