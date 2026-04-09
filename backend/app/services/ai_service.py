import asyncio
import json
import logging
from datetime import datetime, timezone

from app.core.config import settings

logger = logging.getLogger(__name__)

# In-memory daily usage tracking
_usage = {"gemini": 0, "groq": 0, "reset_date": ""}

GEMINI_DAILY_LIMIT = 1400  # Leave buffer under 1500
GROQ_DAILY_LIMIT = 14000

GENERAL_REVIEW_PROMPT = """You are a senior technical recruiter and career coach with 15+ years of experience.
Analyze the following resume and provide a detailed ATS compatibility score and feedback.

Score each section 0-100 based on these rubrics:
- **experience** (30%): Quantified achievements, action verbs, relevance, progression
- **skills** (20%): Technical + soft skills balance, industry keywords, specificity
- **education** (15%): Relevance, certifications, GPA (if recent grad)
- **summary** (15%): Clear value proposition, tailored, concise (2-4 lines)
- **formatting** (20%): ATS-parseable structure, consistent dates, no tables/images/columns

Respond ONLY with this exact JSON structure:
{
  "overall_score": <int 0-100>,
  "section_scores": {
    "experience": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]},
    "skills": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]},
    "education": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]},
    "summary": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]},
    "formatting": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]}
  },
  "keyword_matches": {
    "matched": ["<keywords found>"],
    "missing": ["<important keywords missing>"]
  },
  "top_improvements": ["<string: top 3 actionable improvements>"]
}"""

JOB_MATCH_PROMPT = """You are a senior technical recruiter and career coach with 15+ years of experience.
Compare the following resume against the provided job description. Evaluate how well the candidate matches the role.

Score each section 0-100 with job-specific relevance:
- **experience** (30%): How relevant is their experience to THIS specific role?
- **skills** (25%): Which required/preferred skills are present vs missing?
- **education** (10%): Does education meet the job requirements?
- **summary** (15%): Is the summary tailored to this type of role?
- **keywords** (20%): How many job-specific keywords and phrases appear?

Respond ONLY with this exact JSON structure:
{
  "overall_score": <int 0-100>,
  "section_scores": {
    "experience": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]},
    "skills": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]},
    "education": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]},
    "summary": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]},
    "keywords": {"score": <int>, "feedback": "<string>", "suggestions": ["<string>"]}
  },
  "keyword_matches": {
    "matched": ["<JD keywords found in resume>"],
    "missing": ["<JD keywords NOT in resume>"]
  },
  "top_improvements": ["<string: top 3 changes to better match THIS job>"]
}"""


def _reset_if_new_day():
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if _usage["reset_date"] != today:
        _usage["gemini"] = 0
        _usage["groq"] = 0
        _usage["reset_date"] = today


async def _call_gemini(system_prompt: str, user_message: str) -> dict:
    from google import genai

    def _sync_call() -> str:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=user_message,
            config={
                "system_instruction": system_prompt,
                "response_mime_type": "application/json",
            },
        )
        return response.text

    text = await asyncio.to_thread(_sync_call)
    _usage["gemini"] += 1
    return json.loads(text)


async def _call_groq(system_prompt: str, user_message: str) -> dict:
    from groq import Groq

    def _sync_call() -> str:
        client = Groq(api_key=settings.GROQ_API_KEY)
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            response_format={"type": "json_object"},
            temperature=0.3,
        )
        return response.choices[0].message.content

    text = await asyncio.to_thread(_sync_call)
    _usage["groq"] += 1
    return json.loads(text)


async def analyze(system_prompt: str, user_message: str) -> dict:
    """Call AI provider with automatic fallback: Gemini -> Groq."""
    _reset_if_new_day()

    # Try Gemini first
    if settings.GEMINI_API_KEY and _usage["gemini"] < GEMINI_DAILY_LIMIT:
        try:
            return await _call_gemini(system_prompt, user_message)
        except Exception as e:
            logger.warning(f"Gemini failed, falling back to Groq: {e}")

    # Fallback to Groq
    if settings.GROQ_API_KEY and _usage["groq"] < GROQ_DAILY_LIMIT:
        try:
            return await _call_groq(system_prompt, user_message)
        except Exception as e:
            logger.error(f"Groq also failed: {e}")
            raise

    raise RuntimeError("All AI providers exhausted or not configured")


async def general_review(resume_text: str) -> dict:
    return await analyze(
        GENERAL_REVIEW_PROMPT,
        f"Here is the resume to analyze:\n\n{resume_text}",
    )


async def job_match_review(resume_text: str, job_description: str) -> dict:
    return await analyze(
        JOB_MATCH_PROMPT,
        f"RESUME:\n{resume_text}\n\n---\n\nJOB DESCRIPTION:\n{job_description}",
    )
