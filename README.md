# AI Chat — Realtime 1:1 + AI Bot (Take-Home)

A minimal, production-style chat app that supports **1:1 real-time messaging**, **persistent history**, and an **AI auto-reply bot**. Built for a 4-hour take-home: clean seams, simple stack, demo-proof offline.

## What works by demo time

- Register with a username (no passwords)
- List users (includes `@bot`)
- 1:1 chat with real-time updates via WebSockets
- Persistent history (SQLite)
- Message `@bot` → streamed reply (OpenAI if key present, deterministic fallback otherwise)

## Stack

- **Backend:** Python · FastAPI + Uvicorn, native WebSockets, SQLModel (SQLite)
- **Frontend:** React + Vite + Tailwind
- **AI:** OpenAI-compatible API (optional), fallback streaming

## How to run (dev)

```bash
# server
cd server
uv sync
uv run uvicorn app.main:app --reload --port 8000

# web (in another terminal)
cd web
npm i
npm run dev
```

Env files:

- `server/.env` → `OPENAI_API_KEY=...` (optional), `DATABASE_URL=sqlite:///./chat.db`
- `web/.env` or vite env → `VITE_API_BASE=http://localhost:8000`, `VITE_WS_BASE=ws://localhost:8000`

## Endpoints (REST)

| Method | Path                            | Body                        | Returns                            |
| -----: | ------------------------------- | --------------------------- | ---------------------------------- |
|   POST | `/register`                   | `{ "username": "alice" }` | `{ id, username }`               |
|    GET | `/users`                      | –                          | `[{ id, username }, ...]`        |
|    GET | `/history?u1=1&u2=2&limit=50` | –                          | `[{ id, fromId, toId, text,..}]` |
|   POST | `/send`                       | `{ fromId, toId, text }`  | `{ id, fromId, toId, text,..}`   |

## Realtime (WS)

- Connect: `ws://localhost:8000/ws?userId=<id>&peerId=<id>`
- Server → Client events:
  - `message:new` → final persisted message
  - `message:stream` → `{ tempId, delta }` token chunks (bot)

## High-level diagram

```mermaid
flowchart LR
  subgraph Client["Web (React + Vite + Tailwind)"]
    UI["Chat UI"]
    RESTC["REST fetch"]
    WSC["WebSocket client"]
    LS["LocalStorage"]
  end
  subgraph Server["FastAPI + Uvicorn"]
    Routes["REST"]
    Hub["WS hub (rooms)"]
    Bot["AI bot (OpenAI + fallback)"]
    Users["Users service"]
    Msgs["Messages service"]
  end
  subgraph DB["SQLite (SQLModel)"]
    U[(User)]
    M[(Message)]
  end
  UI --> RESTC --> Routes
  UI --> WSC --> Hub
  Routes --> Users --> U
  Routes --> Msgs --> M
  Hub --> UI
  Hub --> Bot --> Msgs
```

## Next steps

- Phase 1: boot server + DB (**walking skeleton**)
- Phase 2: users & messages REST
- Phase 3: WS room hub + broadcast
- Phase 4: bot streaming (fallback + OpenAI)
- Phase 5: frontend MVP
- Phase 6: polish (docs, logs, UX)
