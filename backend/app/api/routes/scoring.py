import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.scoring import JobMatchRequest, ScoreResponse
from app.services.auth_service import get_current_user
from app.services import scoring_service

router = APIRouter()


@router.post("/general/{resume_id}", response_model=ScoreResponse)
async def general_score(
    resume_id: uuid.UUID,
    version_id: uuid.UUID | None = Query(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    score = await scoring_service.run_general_score(resume_id, user.id, db, version_id=version_id)
    resp = ScoreResponse.model_validate(score)
    if score.version:
        resp.version_num = score.version.version_num
    return resp


@router.post("/job-match/{resume_id}", response_model=ScoreResponse)
async def job_match_score(
    resume_id: uuid.UUID,
    data: JobMatchRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    score = await scoring_service.run_job_match_score(resume_id, user.id, data.job_description, db)
    resp = ScoreResponse.model_validate(score)
    if score.version:
        resp.version_num = score.version.version_num
    return resp


@router.get("/history/{resume_id}", response_model=list[ScoreResponse])
async def score_history(
    resume_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    scores = await scoring_service.get_score_history(resume_id, user.id, db)
    response = []
    for s in scores:
        resp = ScoreResponse.model_validate(s)
        if s.version:
            resp.version_num = s.version.version_num
        response.append(resp)
    return response
