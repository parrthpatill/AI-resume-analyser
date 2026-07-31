# ResumeIQ - AI Resume Analyzer

ResumeIQ is an AI-powered web application that analyzes resumes, calculates ATS scores, compares resumes with job descriptions, and provides personalized suggestions to improve resume quality.

The project is built using React, FastAPI, PostgreSQL, and Google's Gemini AI with Groq as a fallback provider.

---

## Features

- User Authentication (JWT)
- Upload Resume (PDF)
- Resume Text Extraction
- AI-Based Resume Analysis
- ATS Compatibility Score
- Job Description Matching
- Missing Keyword Detection
- AI Feedback for Resume Improvement
- Resume Version Management
- Score History

---

## Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router
- Zustand

### Backend
- FastAPI
- SQLAlchemy
- PostgreSQL
- JWT Authentication

### AI & NLP
- Google Gemini 2.0 Flash
- Groq (Llama 3.3 70B)
- spaCy

### Resume Processing
- PyMuPDF

---

## Project Structure

```
AI-resume-analyser/

├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── app/
│   ├── alembic/
│   ├── requirements.txt
│   └── main.py
│
└── README.md
```

---

## Installation

### Clone Repository

```bash
git clone https://github.com/parrthpatill/AI-resume-analyser.git
cd AI-resume-analyser
```

### Backend

```bash
cd backend

python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt

uvicorn app.main:app --reload
```

Backend runs on:

```
http://localhost:8000
```

---

### Frontend

```bash
cd frontend

npm install

npm run dev
```

Frontend runs on:

```
http://localhost:5173
```

---

## Environment Variables

Create a `.env` file inside the backend folder.

```
DATABASE_URL=

JWT_SECRET=

GEMINI_API_KEY=

GROQ_API_KEY=
```

---

## Future Improvements

- Google OAuth Login
- Resume Export
- Cover Letter Generator
- Interview Question Generator
- Resume Templates
- Admin Dashboard

---

## Screenshots

Add screenshots here.

---

## Author

Parth Patil

GitHub:
https://github.com/parrthpatill
