# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A web application that helps users upload, review, score, and improve their resumes using AI. Users can get ATS compatibility scores (general best-practices and job-description-specific), receive section-by-section feedback, identify keyword gaps, and manage multiple resume versions.

## Tech Stack

- **Frontend**: React 18 + Vite, Tailwind CSS, React Router v6, Zustand (state)
- **Backend**: Python 3.12 + FastAPI, SQLAlchemy 2.0 (async) + Alembic (migrations)
- **Database**: PostgreSQL 16
- **AI**: Google Gemini 2.0 Flash (primary), Groq/Llama 3.3 70B (fallback) — both free tier
- **NLP**: spaCy (keyword extraction)
- **PDF**: PyMuPDF/fitz (parsing), WeasyPrint (export)
- **Auth**: JWT (access + refresh tokens), Google OAuth 2.0 (via authlib)
- **Storage**: Local filesystem (dev), S3 (prod)

### AI Strategy — Free API Provider Rotation

The app uses a **provider fallback system** to maximize free-tier usage with zero cost:

1. **Primary — Google Gemini 2.0 Flash** (via Google AI Studio)
   - 1,500 requests/day, 15 RPM, 1M tokens/min (free, no credit card)
   - Native `response_mime_type: "application/json"` + JSON schema enforcement
   - Get API key from: https://aistudio.google.com/apikey
   - SDK: `google-genai` Python package

2. **Fallback — Groq** (Llama 3.3 70B)
   - 14,400 requests/day, 30 RPM (free, no credit card)
   - `response_format: {"type": "json_object"}` for structured output
   - Get API key from: https://console.groq.com
   - SDK: `groq` Python package (OpenAI-compatible)

3. **Combined capacity**: ~15,900 free requests/day — more than enough for moderate traffic.

4. **Provider logic** (`ai_service.py`):
   - Try Gemini first. On rate-limit (429) or quota exhaustion, fall back to Groq.
   - Track daily usage counts per provider in-memory (reset at midnight UTC).
   - All prompts are provider-agnostic — same prompt templates, different API calls.
   - For keyword extraction from JDs: use spaCy first (NLP), then LLM for semantic matching.

## Design System — Warm Earth Tones

The UI should feel **comforting, calm, and approachable** — like a helpful career mentor, not a corporate tool.

### Color Palette

```
--color-primary:       #C2724F   (terracotta — buttons, CTAs, active states)
--color-primary-hover: #A85D3E   (deeper terracotta)
--color-primary-light: #F0D5C8   (light terracotta — highlights, badges)
--color-bg:            #FAF6F1   (warm off-white — page background)
--color-surface:       #FFFFFF   (cards, modals)
--color-surface-alt:   #F5EDE4   (warm beige — secondary surfaces, sidebars)
--color-text:          #3D3532   (dark warm brown — primary text)
--color-text-secondary:#7A6E66   (muted brown — secondary text, labels)
--color-border:        #E5DCD3   (soft warm gray — dividers, card borders)
--color-success:       #6B8F71   (sage green — good scores, matched keywords)
--color-warning:       #D4A843   (warm amber — medium scores, suggestions)
--color-error:         #C45B4A   (muted red — low scores, missing keywords)
--color-accent:        #8B6F5E   (soft brown — icons, subtle accents)
```

### Typography

- Headings: `Inter` or `DM Sans` — clean, modern, warm feel
- Body: `Inter` — highly readable
- Mono (scores/stats): `JetBrains Mono`
- Base size: 16px, scale: 1.25 ratio

### UI Principles

- **Rounded corners** everywhere (border-radius: 12px for cards, 8px for inputs)
- **Soft shadows** — no harsh drop-shadows. Use `shadow-sm` or custom warm-toned shadows
- **Generous whitespace** — don't cram. Let elements breathe.
- **Warm gradients** — subtle, from `bg` to `surface-alt` for section transitions
- **Progress indicators** — use warm animated progress bars for score displays, not cold spinners
- **Friendly microcopy** — "Let's improve your resume" not "Submit for analysis"
- **Score display** — circular radial progress in terracotta/sage/amber based on score range
- **Keyword gaps** — pill/tag layout with green (matched) and red (missing) variants
- **Empty states** — illustrated (simple line art), not blank pages
- **Toast notifications** — bottom-right, warm-styled, auto-dismiss

### Layout

- Sidebar navigation (collapsible on mobile)
- Dashboard as home: recent resumes, quick-upload CTA, overall stats
- Resume detail view: tabbed (Overview | ATS Score | AI Feedback | Keywords | Versions)
- Job matching: split-pane — JD on left, resume analysis on right

## Database Schema (Core Tables)

```
users
  id            UUID PK
  email         VARCHAR UNIQUE NOT NULL
  password_hash VARCHAR NULL          -- null for OAuth-only users
  full_name     VARCHAR NOT NULL
  auth_provider VARCHAR DEFAULT 'local'  -- 'local' | 'google'
  created_at    TIMESTAMP
  updated_at    TIMESTAMP

resumes
  id            UUID PK
  user_id       UUID FK -> users.id
  name          VARCHAR NOT NULL       -- user-given name ("Software Engineer v2")
  original_filename VARCHAR
  file_path     VARCHAR NOT NULL
  extracted_text TEXT
  is_active     BOOLEAN DEFAULT true
  created_at    TIMESTAMP
  updated_at    TIMESTAMP

resume_versions
  id            UUID PK
  resume_id     UUID FK -> resumes.id
  version_num   INTEGER
  file_path     VARCHAR NOT NULL
  extracted_text TEXT
  change_note   VARCHAR                -- "Updated skills section"
  created_at    TIMESTAMP

scores
  id            UUID PK
  resume_id     UUID FK -> resumes.id
  job_description TEXT NULL             -- null = general score
  overall_score   INTEGER              -- 0-100
  section_scores  JSONB                -- {"experience": 85, "skills": 70, ...}
  keyword_matches JSONB                -- {"matched": [...], "missing": [...]}
  ai_feedback     JSONB                -- per-section feedback from LLM
  scored_at       TIMESTAMP
```

## API Endpoints

```
POST   /api/auth/signup              # Email/password registration
POST   /api/auth/login               # Returns access + refresh tokens
POST   /api/auth/refresh             # Refresh access token
POST   /api/auth/google              # Google OAuth callback
GET    /api/auth/me                  # Current user profile

GET    /api/resumes                  # List user's resumes
POST   /api/resumes/upload           # Upload PDF, parse, store
GET    /api/resumes/:id              # Resume detail + latest score
DELETE /api/resumes/:id              # Soft delete
GET    /api/resumes/:id/versions     # Version history
POST   /api/resumes/:id/versions     # Upload new version

POST   /api/scoring/general/:id      # Run general ATS score
POST   /api/scoring/job-match/:id    # Score against a job description (JD in body)
GET    /api/scoring/history/:id      # Past scores for a resume
```

## Development Commands

```bash
# --- Frontend (from frontend/) ---
npm install                         # Install dependencies
npm run dev                         # Vite dev server → http://localhost:5173
npm run build                       # Production build → frontend/dist/
npm run preview                     # Preview production build locally

# --- Backend (from backend/) ---
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload       # FastAPI dev server → http://localhost:8000
# API docs auto-generated at /docs (Swagger) and /redoc

# --- Database ---
docker compose up -d postgres       # Start PostgreSQL
cd backend && alembic upgrade head   # Run all migrations
cd backend && alembic revision --autogenerate -m "description"  # Create new migration

# --- Full Stack ---
docker compose up                   # PostgreSQL + backend + frontend

# --- Testing ---
cd backend && pytest                 # Run all backend tests
cd backend && pytest tests/test_scoring.py -k "test_general_score"  # Single test
cd frontend && npm test              # Run frontend tests
```

## Coding Conventions

- **Frontend**: Functional components only. Named exports. Props destructured in signature.
- **Backend**: Async endpoints. Type hints everywhere. Pydantic for all request/response bodies.
- **Naming**: camelCase (JS), snake_case (Python). Component files PascalCase.
- **Error handling**: Backend returns consistent `{"detail": "..."}` on errors. Frontend catches in service layer, surfaces via toast.
- **Environment variables**: Never hardcode secrets. Use `.env` files (gitignored) and `pydantic-settings`.
- **Commits**: Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`).

## LLM Prompt Guidelines (for ai_service.py)

- System prompt should position the AI as a "senior technical recruiter and career coach"
- Always request structured JSON from the LLM (Gemini: `response_mime_type`, Groq: `response_format`)
- Score rubrics should be explicit in the prompt — don't let the LLM invent criteria
- Keep prompts focused: one prompt per task (general review, JD matching, section feedback)
- Include the full extracted resume text in the user message, never truncate
- For keyword extraction from JDs: use spaCy first, then LLM for semantic matching
