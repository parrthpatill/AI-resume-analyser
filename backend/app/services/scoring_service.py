import uuid

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.resume import Resume
from app.models.resume_version import ResumeVersion
from app.models.score import Score
from app.services import ai_service


async def _get_latest_version_id(resume_id: uuid.UUID, db: AsyncSession) -> uuid.UUID | None:
    result = await db.execute(
        select(ResumeVersion.id)
        .where(ResumeVersion.resume_id == resume_id)
        .order_by(ResumeVersion.version_num.desc())
        .limit(1)
    )
    return result.scalar_one_or_none()


async def _get_resume_for_user(resume_id: uuid.UUID, user_id: uuid.UUID, db: AsyncSession) -> Resume:
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user_id)
    )
    resume = result.scalar_one_or_none()
    if not resume or not resume.extracted_text:
        raise HTTPException(status_code=404, detail="Resume not found or has no text")
    return resume


async def run_general_score(
    resume_id: uuid.UUID, user_id: uuid.UUID, db: AsyncSession, version_id: uuid.UUID | None = None
) -> Score:
    resume = await _get_resume_for_user(resume_id, user_id, db)

    # If a specific version is requested, use its text
    text = resume.extracted_text
    if version_id:
        ver_result = await db.execute(
            select(ResumeVersion).where(
                ResumeVersion.id == version_id, ResumeVersion.resume_id == resume_id
            )
        )
        version = ver_result.scalar_one_or_none()
        if not version:
            raise HTTPException(status_code=404, detail="Version not found")
        if version.extracted_text:
            text = version.extracted_text
    else:
        version_id = await _get_latest_version_id(resume_id, db)

    ai_result = await ai_service.general_review(text)

    score = Score(
        resume_id=resume.id,
        version_id=version_id,
        job_description=None,
        overall_score=ai_result.get("overall_score", 0),
        section_scores=ai_result.get("section_scores", {}),
        keyword_matches=ai_result.get("keyword_matches", {}),
        ai_feedback={"top_improvements": ai_result.get("top_improvements", [])},
    )
    db.add(score)
    await db.commit()
    result = await db.execute(
        select(Score).where(Score.id == score.id).options(selectinload(Score.version))
    )
    return result.scalar_one()


async def run_job_match_score(
    resume_id: uuid.UUID, user_id: uuid.UUID, job_description: str, db: AsyncSession
) -> Score:
    resume = await _get_resume_for_user(resume_id, user_id, db)
    ai_result = await ai_service.job_match_review(resume.extracted_text, job_description)
    version_id = await _get_latest_version_id(resume_id, db)

    score = Score(
        resume_id=resume.id,
        version_id=version_id,
        job_description=job_description,
        overall_score=ai_result.get("overall_score", 0),
        section_scores=ai_result.get("section_scores", {}),
        keyword_matches=ai_result.get("keyword_matches", {}),
        ai_feedback={"top_improvements": ai_result.get("top_improvements", [])},
    )
    db.add(score)
    await db.commit()
    result = await db.execute(
        select(Score).where(Score.id == score.id).options(selectinload(Score.version))
    )
    return result.scalar_one()


async def get_score_history(resume_id: uuid.UUID, user_id: uuid.UUID, db: AsyncSession) -> list[Score]:
    # Verify ownership
    await _get_resume_for_user(resume_id, user_id, db)

    result = await db.execute(
        select(Score)
        .where(Score.resume_id == resume_id)
        .options(selectinload(Score.version))
        .order_by(Score.scored_at.desc())
    )
    return list(result.scalars().all())
