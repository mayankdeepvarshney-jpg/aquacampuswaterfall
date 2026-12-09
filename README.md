# AquaCampus — Water Conservation Awareness Portal

A full-stack college sustainability project for **hostel residents** and **campus sustainability volunteers**. Students learn practical water-saving actions, test awareness via a 10-question quiz, track habit pledges (with AI recommendations from quiz mistakes), and report campus water leaks (with AI severity/category triage and volunteer status updates).

## Tech Stack
- **Frontend:** Plain HTML5, CSS3 (blue/teal theme + dark mode), Vanilla JS (`fetch` API, zero frameworks, zero build step)
- **Backend:** Node.js + Express (`express`, `cors`)
- **Storage:** In-memory store initialized from `data/seed.js` (optional SQLite setup included as comments in `data/seed.js` and `server.js`)

## Folder Structure
```text
waterfall/
├── package.json
├── server.js
├── .env.example
├── README.md
├── data/
│   ├── seed.js          # Sample users, 20 tips, 10 quiz questions, pledges, leaks + SQLite schema comments
│   └── store.js         # Runtime in-memory store cloned from seed.js
├── middleware/
│   └── security.js      # XSS sanitization, validation helpers, volunteer password check, rate limiter
├── routes/
│   ├── users.js         # GET /api/users, POST /api/users/login
│   ├── tips.js          # GET /api/tips?q=, POST /api/tips
│   ├── quiz.js          # GET /api/quiz, POST /api/quiz/submit, DELETE /api/quiz/answers
│   ├── pledges.js       # GET /api/pledges?user_id=, POST /api/pledges, PATCH /api/pledges/:tip_id/complete
│   ├── leaks.js         # GET /api/leaks, POST /api/leaks, PATCH /api/leaks/:id/status (volunteer only)
│   └── ai.js            # POST /api/ai/suggest (OpenAI if OPENAI_API_KEY set, else keyword fallback)
└── public/
    ├── index.html       # Portal Home & Live Summary
    ├── login.html       # Simple Name + Role Login (Student / Volunteer)
    ├── learn.html       # Tips directory, search & "Pledge this"
    ├── quiz.html        # 10-question MCQ quiz with explanations
    ├── pledges.html     # User pledges, progress bar & AI recommendations
    ├── leak.html        # Leak reporting, AI triage & volunteer status tracker
    ├── css/
    │   └── style.css    # Responsive blue/teal theme + dark mode
    └── js/
        ├── api.js       # Fetch wrapper & session/theme helpers
        ├── app.js       # Sticky navbar, dark mode toggle, auth pill, toasts
        ├── login.js
        ├── learn.js
        ├── quiz.js
        ├── pledges.js
        └── leak.js
```

## Local Run
1. Install dependencies:
   ```bash
   npm install
   ```
2. (Optional) Copy `.env.example` to `.env` or set environment variables:
   - `PORT=3000`
   - `VOLUNTEER_PASSWORD=volunteer123` (or `ADMIN_PASSWORD`)
   - `OPENAI_API_KEY=` (optional; if empty, the app uses its built-in keyword/rule-based AI fallback)
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3000` in your browser.

## In-Memory Reset Note
By default, all data lives in memory inside `data/store.js`, seeded from `data/seed.js`. Whenever the Node server restarts (or a free-tier hosting container spins down), new tips, pledges, quiz answers, and leaks reset back to the initial sample dataset.

## Enabling Optional SQLite Persistence
If you want changes to persist across restarts without any external database server:
1. Install `better-sqlite3`:
   ```bash
   npm install better-sqlite3
   ```
2. Uncomment the SQLite table setup in `data/seed.js` / `server.js` and replace the array mutations in `routes/*.js` with prepared SQL queries (`db.prepare(...)`).

## Deploying on Render / Railway
1. Push this folder to a GitHub repository.
2. Create a **Web Service** on Render or Railway pointing to the repo.
3. Set:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variables:** `VOLUNTEER_PASSWORD` (choose a strong password), and optionally `OPENAI_API_KEY`.
   - `PORT` is read automatically from `process.env.PORT || 3000`.

## API Endpoints
- `GET /api/health`
- `GET /api/users` | `POST /api/users/login`
- `GET /api/tips?q=` | `POST /api/tips`
- `GET /api/quiz?user_id=` | `POST /api/quiz/submit` | `DELETE /api/quiz/answers?user_id=`
- `GET /api/pledges?user_id=` | `POST /api/pledges` | `PATCH /api/pledges/:tip_id/complete` | `DELETE /api/pledges/:tip_id?user_id=`
- `GET /api/leaks` | `POST /api/leaks` | `PATCH /api/leaks/:id/status` (volunteer + password required) | `DELETE /api/leaks/:id`
- `POST /api/ai/suggest` (leak triage & quiz-based pledge recommendations, always labeled `"AI suggestion hai"`)

## Testing Checklist
| Page / Endpoint | What to Check |
|---|---|
| `http://localhost:3000/login.html` | Sign in as a Student (`Aarav Sharma`) and also test Volunteer login (`Meera Nair` with password `volunteer123`, plus wrong password `401` check). |
| `http://localhost:3000/index.html` | Live stats load from `/api/tips`, `/api/quiz`, `/api/leaks`; Dark Mode (`🌙 Dark`) toggle works across pages. |
| `http://localhost:3000/learn.html` | Search tips (`?q=bucket`), test empty search state, click **Pledge this** (and verify duplicate pledge error if repeated), add a new tip. |
| `http://localhost:3000/quiz.html` | Submit with missing answers (inline error highlight), answer all 10 and submit (score + explanations), test **Incorrect Only** filter and **Clear My Answers**. |
| `http://localhost:3000/pledges.html` | Check completion progress bar, toggle **Mark completed**, remove a pledge, and verify **3 AI-recommended tips** appear with `"AI suggestion hai"`. |
| `http://localhost:3000/leak.html` | Enter description (e.g., *"Overhead tank overflowing on hostel terrace"*), click **✨ Suggest (AI)** to see severity/category/action; submit leak; log in as Volunteer to change status (`Reported` → `In Progress` → `Fixed`). |
