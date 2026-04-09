import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.models.resume import Resume
from app.models.resume_version import ResumeVersion
from app.models.score import Score
from app.models.user import User
from app.schemas.resume import (
    CreateVersionRequest,
    ResumeDetailResponse,
    ResumeResponse,
    ResumeUpdateRequest,
    ResumeVersionResponse,
    VersionDiffResponse,
)
from app.services.auth_service import get_current_user
from app.services.diff_service import compute_diff
from app.services.pdf_service import extract_text

router = APIRouter()

MAX_SIZE = settings.MAX_FILE_SIZE_MB * 1024 * 1024


async def _save_pdf(upload: UploadFile, user_id: uuid.UUID) -> tuple[str, str]:
    """Save uploaded PDF and return (file_path, extracted_text)."""
    if not upload.filename or not upload.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    content = await upload.read()
    if len(content) > MAX_SIZE:
        raise HTTPException(status_code=400, detail=f"File exceeds {settings.MAX_FILE_SIZE_MB}MB limit")

    user_dir = Path(settings.UPLOAD_DIR) / str(user_id)
    user_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4().hex}_{upload.filename}"
    file_path = user_dir / filename
    file_path.write_bytes(content)

    text = extract_text(str(file_path))
    return str(file_path), text


@router.get("", response_model=list[ResumeResponse])
async def list_resumes(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Resume)
        .where(Resume.user_id == user.id, Resume.is_active == True)  # noqa: E712
        .order_by(Resume.updated_at.desc())
    )
    resumes = result.scalars().all()

    response = []
    for r in resumes:
        score_result = await db.execute(
            select(Score.overall_score)
            .where(Score.resume_id == r.id)
            .order_by(Score.scored_at.desc())
            .limit(1)
        )
        latest = score_result.scalar_one_or_none()
        resp = ResumeResponse.model_validate(r)
        resp.latest_score = latest
        response.append(resp)

    return response


@router.post("/upload", response_model=ResumeDetailResponse)
async def upload_resume(
    file: UploadFile = File(...),
    name: str = "Untitled Resume",
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    file_path, text = await _save_pdf(file, user.id)

    resume = Resume(
        user_id=user.id,
        name=name,
        original_filename=file.filename,
        file_path=file_path,
        extracted_text=text,
    )
    db.add(resume)
    await db.commit()
    await db.refresh(resume)
    return resume


@router.get("/{resume_id}", response_model=ResumeDetailResponse)
async def get_resume(
    resume_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user.id)
    )
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume


@router.patch("/{resume_id}", response_model=ResumeDetailResponse)
async def update_resume(
    resume_id: uuid.UUID,
    data: ResumeUpdateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user.id)
    )
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    resume.name = data.name
    await db.commit()
    await db.refresh(resume)
    return resume


@router.delete("/{resume_id}")
async def delete_resume(
    resume_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user.id)
    )
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    resume.is_active = False
    await db.commit()
    return {"detail": "Resume deleted"}


@router.get("/{resume_id}/versions", response_model=list[ResumeVersionResponse])
async def list_versions(
    resume_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify ownership
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Resume not found")

    ver_result = await db.execute(
        select(ResumeVersion)
        .where(ResumeVersion.resume_id == resume_id)
        .order_by(ResumeVersion.version_num.desc())
    )
    versions = ver_result.scalars().all()

    # Batch-fetch latest score per version
    version_ids = [v.id for v in versions]
    if version_ids:
        score_result = await db.execute(
            select(Score.version_id, func.max(Score.overall_score).label("best_score"))
            .where(Score.version_id.in_(version_ids))
            .group_by(Score.version_id)
        )
        score_map = {row.version_id: row.best_score for row in score_result}
    else:
        score_map = {}

    response = []
    for v in versions:
        resp = ResumeVersionResponse.model_validate(v)
        resp.score = score_map.get(v.id)
        response.append(resp)
    return response


@router.post("/{resume_id}/versions", response_model=ResumeVersionResponse)
async def create_version(
    resume_id: uuid.UUID,
    file: UploadFile = File(...),
    change_note: str | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user.id)
    )
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    # Get next version number
    ver_result = await db.execute(
        select(ResumeVersion.version_num)
        .where(ResumeVersion.resume_id == resume_id)
        .order_by(ResumeVersion.version_num.desc())
        .limit(1)
    )
    last_ver = ver_result.scalar_one_or_none() or 0

    # Auto-create v1 from current resume state if no versions exist yet
    if last_ver == 0:
        initial_version = ResumeVersion(
            resume_id=resume_id,
            version_num=1,
            file_path=resume.file_path,
            extracted_text=resume.extracted_text,
            change_note="Initial upload",
        )
        db.add(initial_version)
        last_ver = 1

    file_path, text = await _save_pdf(file, user.id)

    version = ResumeVersion(
        resume_id=resume_id,
        version_num=last_ver + 1,
        file_path=file_path,
        extracted_text=text,
        change_note=change_note,
    )
    db.add(version)

    # Update the main resume with new text
    resume.file_path = file_path
    resume.extracted_text = text

    await db.commit()
    await db.refresh(version)
    return version


@router.get("/{resume_id}/versions/diff", response_model=VersionDiffResponse)
async def diff_versions(
    resume_id: uuid.UUID,
    from_version: int = Query(..., ge=1),
    to_version: int = Query(..., ge=1),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify ownership
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.user_id == user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Resume not found")

    # Fetch both versions
    from_result = await db.execute(
        select(ResumeVersion).where(
            ResumeVersion.resume_id == resume_id,
            ResumeVersion.version_num == from_version,
        )
    )
    from_ver = from_result.scalar_one_or_none()
    if not from_ver:
        raise HTTPException(status_code=404, detail=f"Version {from_version} not found")

    to_result = await db.execute(
        select(ResumeVersion).where(
            ResumeVersion.resume_id == resume_id,
            ResumeVersion.version_num == to_version,
        )
    )
    to_ver = to_result.scalar_one_or_none()
    if not to_ver:
        raise HTTPException(status_code=404, detail=f"Version {to_version} not found")

    diff = compute_diff(from_ver.extracted_text or "", to_ver.extracted_text or "")
    return VersionDiffResponse(
        from_version=from_version,
        to_version=to_version,
        changes=diff["changes"],
        stats=diff["stats"],
    )
