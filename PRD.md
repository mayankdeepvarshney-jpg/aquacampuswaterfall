# Product Requirements Document (PRD) — AquaCampus

**Product:** Water Conservation Awareness Portal | **Version:** 1.0 | **Users:** Hostel Residents & Campus Volunteers  
**Stack:** HTML5, CSS3, Vanilla JS + Node.js/Express (In-Memory Storage; Optional SQLite)

## 1. Objective & Problem Statement
Hostel students often overlook daily water waste (long showers, running taps) and lack a fast way to report campus leaks. **AquaCampus** teaches practical water-saving habits, tests awareness through a quiz, tracks personal conservation pledges, and streamlines leak reporting and volunteer repair tracking.

## 2. Target Users & Roles
- **Hostel Resident (`student`):** Simple login (`name + role + hostel`); learns tips, calculates daily water footprint, takes the quiz, tracks pledges, and reports/confirms campus leaks with optional GPS.
- **Sustainability Volunteer (`volunteer`):** Authenticated via `VOLUNTEER_PASSWORD` / `ADMIN_PASSWORD`; updates leak status (`Reported` → `In Progress` → `Fixed`), broadcasts maintenance/eco-drive alerts, and prints QR posters.

## 3. Core Features & Functional Requirements
| Module | Key Capabilities |
|---|---|
| **Home & Leaderboard** (`index.html`) | Live campus `L/day` & monthly liters saved, Hostel-vs-Hostel Leaderboard (`GET /api/impact`), and live Volunteer Maintenance/Eco-Drive Notice Banner (`GET /api/alerts`). |
| **Learn & Footprint Audit** (`learn.html`) | 20+ hostel tips (`CPCB`, `Jal Shakti Abhiyan`, `UN-Water`) with `L/day` impact, live search & source filter, custom tip submission, `Pledge this` CTA, and 30-sec Daily Water Footprint Calculator (`100 L/day` goal). |
| **Awareness Quiz** (`quiz.html`) | 10 MCQs (`GET /api/quiz`, `POST /api/quiz/submit`), unanswered validation, score & tier badge, per-question explanations, and Incorrect-Only review filter. |
| **My Pledges** (`pledges.html`) | Pledge list with `start_date`, completion progress bar, `Mark completed` toggle (`PATCH /api/pledges/:tip_id/complete`), duplicate pledge prevention (`409`), and 3 AI-recommended tips from wrong quiz answers. |
| **Report a Leak, GPS & QR** (`leak.html`) | Leak form with optional browser GPS (`lat, lng`), printable location QR posters (`?loc=` auto-fill), Google Maps navigation links + Plumber Track QR modal, `+1 Still Leaking` confirmations with `🔥 Urgent Priority` sorting, and volunteer status controls. |
| **AI-Assisted Triage** (`POST /api/ai/suggest`) | Analyzes leak descriptions (`severity`: low/medium/high, `category`: tap/pipe/flush/tank overflow, `action`) and quiz gaps for 3 tip picks. Uses `OPENAI_API_KEY` if configured, else deterministic keyword fallback; always validated and labeled `"AI suggestion hai"`. |

## 4. Data Model & Technical Guardrails
- **Entities:** `users(id, name, role, hostel)`, `tips(id, title, action, source, liters_per_day)`, `quiz_questions(id, question, options, correct_index, explanation)`, `quiz_answers(user_id, question_id, choice)`, `pledges(user_id, tip_id, start_date, completed)`, `leaks(id, reporter_id, location, description, status, confirmations, lat, lng)`, `alerts(id, title, message, type, author_name, created_at)`.
- **Security & UX:** XSS sanitization, length/enum/date validation, `50kb` JSON body limit, `120 req/min` rate limiter, central JSON error handler, sticky responsive navbar, dark mode, and loading/empty/error states.

## 5. Acceptance & Deployment Criteria
- Runs via `npm install && npm start` on `PORT || 3000` with zero build steps or external DB dependencies; deployable to Render/Railway via GitHub.
- All endpoints return standard JSON status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`), and UI adapts cleanly from `375px` mobile to desktop.
