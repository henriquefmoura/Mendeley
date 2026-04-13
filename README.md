# 📚 Mendeley AI — Academic Research Intelligence System

A full-stack system that integrates with the Mendeley API to automatically retrieve your research library, process PDFs, and generate structured AI summaries using OpenAI GPT-4.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Next.js)                    │
│  Papers list · Filters · AI Summary view · OAuth flow   │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP
┌──────────────────────▼──────────────────────────────────┐
│               Backend (Node.js / Express)                │
│  Auth routes · Papers routes · Summaries routes          │
│  MendeleyService · PdfService · AiService                │
│  BullMQ job queue (background processing)                │
└──────┬───────────────────────────┬──────────────────────┘
       │                           │
┌──────▼──────┐            ┌───────▼──────┐
│ PostgreSQL  │            │   Redis      │
│  (Prisma)   │            │  (BullMQ)    │
└─────────────┘            └──────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Docker + Docker Compose
- A [Mendeley API](https://dev.mendeley.com/) application (Client ID + Secret)
- An [OpenAI API key](https://platform.openai.com/) (optional — falls back to mock summaries)

### 1. Clone and set up environment

```bash
git clone https://github.com/henriquefmoura/Mendeley.git
cd Mendeley

# Backend
cp backend/.env.example backend/.env
# Edit backend/.env with your credentials

# Frontend
cp frontend/.env.example frontend/.env.local
```

### 2. Configure `backend/.env`

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/mendeley_ai"
REDIS_URL="redis://localhost:6379"

MENDELEY_CLIENT_ID=your_client_id
MENDELEY_CLIENT_SECRET=your_client_secret
MENDELEY_REDIRECT_URI=http://localhost:3001/api/auth/callback

OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4-turbo-preview

FRONTEND_URL=http://localhost:3000
```

### 3. Start infrastructure (PostgreSQL + Redis)

```bash
docker compose up postgres redis -d
```

### 4. Start the backend

```bash
cd backend
npm install
npm run db:push       # Create database tables
npm run dev           # Start with hot-reload (port 3001)
```

### 5. Start the frontend

```bash
cd frontend
npm install
npm run dev           # Start Next.js (port 3000)
```

Open [http://localhost:3000](http://localhost:3000) 🎉

---

## 🐳 Docker Compose (Full Stack)

```bash
# Copy and configure env files first, then:
docker compose up --build
```

Services:
| Service | Port |
|---------|------|
| Frontend | 3000 |
| Backend API | 3001 |
| PostgreSQL | 5432 |
| Redis | 6379 |

---

## 📋 API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/auth/login` | Get Mendeley OAuth authorization URL |
| `GET` | `/api/auth/callback` | OAuth callback (redirect from Mendeley) |
| `POST` | `/api/auth/refresh` | Refresh access token |
| `GET` | `/api/auth/session/:id` | Check session validity |

### Papers

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/papers` | List papers (supports `?year=&topic=&minRelevance=&search=&page=&limit=`) |
| `GET` | `/api/papers/:id` | Get a single paper with its summary |
| `POST` | `/api/papers/sync` | Sync library from Mendeley (requires `X-Session-ID` header) |
| `POST` | `/api/papers/:id/process` | Queue paper for background AI processing |
| `POST` | `/api/papers/:id/process/sync` | Process paper synchronously |

### Summaries

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/summaries` | List all AI summaries |
| `GET` | `/api/summaries/:paperId` | Get summary for a specific paper |

---

## 🤖 AI Summary Format

Each processed paper gets a structured JSON summary:

```json
{
  "title": "Paper Title",
  "research_problem": "What problem does this paper address?",
  "objective": "What is the stated goal?",
  "methodology": "How was the research conducted?",
  "data_used": "What datasets or materials were used?",
  "key_findings": "What were the main results?",
  "limitations": "What are the acknowledged limitations?",
  "contributions": "What does this paper contribute to the field?",
  "keywords": ["keyword1", "keyword2"],
  "relevance_score": 8.5,
  "summary_short": "A concise 2-3 sentence summary",
  "summary_detailed": "A comprehensive paragraph summary"
}
```

---

## 🗄️ Database Schema

### `papers` table
| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Internal ID |
| `mendeley_id` | String | Mendeley document ID |
| `title` | String | Paper title |
| `authors` | JSON | Array of `{firstName, lastName}` |
| `abstract` | Text | Paper abstract |
| `year` | Int | Publication year |
| `journal` | String | Journal/source name |
| `tags` | JSON | Mendeley tags |
| `pdf_text` | Text | Extracted PDF text |
| `processed_at` | DateTime | When AI processed this paper |

### `summaries` table
| Column | Type | Description |
|--------|------|-------------|
| `paper_id` | UUID | FK to `papers.id` |
| `research_problem` | Text | Extracted research problem |
| `objective` | Text | Paper objective |
| `methodology` | Text | Research methodology |
| `data_used` | Text | Data/datasets used |
| `key_findings` | Text | Main findings |
| `limitations` | Text | Paper limitations |
| `contributions` | Text | Scientific contributions |
| `keywords` | JSON | Extracted keywords |
| `relevance_score` | Float | 0–10 academic relevance score |
| `summary_short` | Text | 2-3 sentence summary |
| `summary_detailed` | Text | Full detailed summary |
| `raw_json` | JSON | Complete LLM response |

---

## ⚙️ Background Jobs

Papers can be processed asynchronously using BullMQ + Redis:

```bash
# Queue a paper for processing via API
POST /api/papers/:id/process

# Or sync and process all papers
curl -X POST http://localhost:3001/api/papers/sync \
  -H "X-Session-ID: your_session_id"
```

Job configuration:
- **Concurrency**: 2 simultaneous jobs
- **Retries**: 3 attempts with exponential backoff (5s base)
- **Cleanup**: Keeps last 100 completed / 50 failed jobs

---

## 🔐 Mendeley API Setup

1. Go to [Elsevier Developer Portal](https://dev.mendeley.com/)
2. Create a new application
3. Set **Redirect URI** to `http://localhost:3001/api/auth/callback`
4. Copy **Client ID** and **Client Secret** to `backend/.env`

---

## 🧪 Running Tests

```bash
cd backend
npm test
```

Tests cover:
- `PdfService`: text cleaning, citation removal, chunking
- `AiService`: prompt building, mock summary fallback
- `MendeleyService`: URL generation, document normalization, pagination

---

## 📁 Project Structure

```
Mendeley/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma        # Database models
│   ├── src/
│   │   ├── config/index.js      # Environment config
│   │   ├── db/prisma.js         # Prisma client
│   │   ├── routes/
│   │   │   ├── auth.js          # OAuth routes
│   │   │   ├── papers.js        # Paper CRUD + sync
│   │   │   └── summaries.js     # Summary endpoints
│   │   ├── services/
│   │   │   ├── mendeleyService.js  # Mendeley API client
│   │   │   ├── pdfService.js       # PDF processing
│   │   │   ├── aiService.js        # OpenAI summarization
│   │   │   └── paperService.js     # Business logic
│   │   ├── jobs/
│   │   │   └── processPaperJob.js  # BullMQ queue
│   │   ├── tests/
│   │   │   └── services.test.js    # Unit tests
│   │   └── app.js               # Express entry point
│   ├── Dockerfile
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.jsx       # Nav + auth
│   │   │   ├── PaperCard.jsx    # Paper list card
│   │   │   ├── SearchBar.jsx    # Search input
│   │   │   └── Filters.jsx      # Year/topic/relevance filters
│   │   ├── lib/
│   │   │   └── api.js           # API client
│   │   ├── pages/
│   │   │   ├── index.jsx        # Papers list
│   │   │   ├── summaries.jsx    # Summaries list
│   │   │   ├── callback.jsx     # OAuth callback
│   │   │   └── papers/[id].jsx  # Paper detail
│   │   └── styles/globals.css
│   ├── Dockerfile
│   ├── package.json
│   └── .env.example
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 🔧 Development Notes

- **No OpenAI key?** The system works without it — summaries use abstract text as a fallback.
- **No Redis?** The job worker starts in "best-effort" mode; synchronous processing via `/process/sync` still works.
- **No Mendeley credentials?** Papers can be manually inserted into the database for testing.
- **Rate limits**: Mendeley API calls include automatic retry on HTTP 429.
