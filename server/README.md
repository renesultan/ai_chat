# Server Architecture – AI Chat System (FastAPI + SQLite + WebSockets)

This document provides a **complete architectural overview** of the server component powering the AI Chat System. It explains how the system is structured, how the components interact, and why the architecture was designed this way. The goal is to give developers a clear, intuitive mental model of how this backend operates.

---

## 🧠 Overview

The server acts as the **central coordination hub** between users, messages, the AI bot, and the client application. It exposes both **RESTful APIs** and **WebSocket endpoints**, handling persistence, real-time communication, and AI integration.

---

## 🏗️ High-Level Architecture

```mermaid
flowchart LR
  subgraph Client["Web App (React + Vite + Tailwind)"]
    RESTC["REST fetch (register/users/history/send)"]
    WSC["WebSocket client (room-based)"]
  end

  subgraph Server["FastAPI + Uvicorn"]
    Routes["REST Endpoints"]
    WSHub["WebSocket Hub (Rooms, Broadcast)"]
    Bot["AI Bot (OpenAI + Fallback)"]
    UsersSvc["Users Service"]
    MsgsSvc["Messages Service"]
  end

  subgraph DB["SQLite via SQLModel"]
    Users[(User Table)]
    Messages[(Message Table)]
  end

  subgraph External["AI Provider (optional)"]
    OpenAI["OpenAI-compatible API"]
  end

  RESTC --> Routes
  WSC --> WSHub
  Routes --> UsersSvc --> Users
  Routes --> MsgsSvc --> Messages
  WSHub --> MsgsSvc
  WSHub --> Bot --> MsgsSvc
  Bot --> OpenAI
  WSHub --> WSC
```

### Key Design Principles

1. **Simplicity:** Local-first, single-process design using SQLite for fast iteration.
2. **Scalability path:** Components can scale independently in the future (e.g. swap SQLite → Postgres).
3. **Resilience:** The bot has a local fallback ensuring offline demos never break.
4. **Predictability:** A consistent flow for sending and receiving messages — persistence first, broadcast second.

---

## 🧩 Folder Structure

```text
server/
 ├─ app/
 │   ├─ main.py          # FastAPI app creation, routes mount
 │   ├─ models.py        # SQLModel definitions for User and Message
 │   ├─ schemas.py       # Pydantic schemas for request/response I/O
 │   ├─ repo.py          # Database CRUD helpers (UserRepo, MessageRepo)
 │   ├─ routes/
 │   │    ├─ users.py    # /register, /users endpoints
 │   │    └─ messages.py # /send, /history endpoints
 │   ├─ ws.py            # WebSocket hub (room mapping, event broadcast)
 │   ├─ bot.py           # AI bot logic (OpenAI + fallback streaming)
 │   └─ deps.py          # Environment and session management
 ├─ .env.example
 ├─ pyproject.toml
 └─ uv.lock
```

Each module has a **single, clear responsibility** and can be tested in isolation.

---

## 🔗 Data Model

```mermaid
classDiagram
  class User {
    +id: int
    +username: str
    +created_at: datetime
  }

  class Message {
    +id: int
    +from_id: int
    +to_id: int
    +text: str
    +created_at: datetime
  }

  User "1" --> "*" Message : sends
  User "1" --> "*" Message : receives
```

- **User** represents a registered participant in the chat system.
- **Message** represents a text message exchanged between two users, always persisted before broadcast.

---

## ⚙️ REST API Layer

### Purpose

- Provide predictable, stateless endpoints for registration, listing users, message history retrieval, and message sending.
- Serve as the entry point for most client actions that don’t require instant feedback.

### Endpoints

| Method   | Path                        | Purpose                                               |
| -------- | --------------------------- | ----------------------------------------------------- |
| `POST` | `/register`               | Create or fetch a user by username.                   |
| `GET`  | `/users`                  | List all users (including @bot).                      |
| `GET`  | `/history?u1=&u2=&limit=` | Retrieve ordered message history between two users.   |
| `POST` | `/send`                   | Send a message, persist it, and trigger WS broadcast. |

### Design Choice

- **Validation:** All inputs validated via Pydantic models.
- **Persistence first:** `/send` always writes to DB before emitting WS event.
- **Single source of truth:** The database is authoritative for message state.

---

## 🔌 WebSocket Hub

### Purpose

Enable **real-time message updates** between connected clients in 1:1 “rooms.”

```mermaid
flowchart LR
  A[Client A] -->|send message| WS[WebSocket Hub]
  WS -->|broadcast| B[Client B]
  WS -->|trigger| DB[(Persist Message)]
  WS -->|trigger bot| BOT[AI Bot]
  BOT -->|stream tokens| WS
  WS -->|stream messages| A
  WS -->|stream messages| B

```

### Internal Structure

| Component                                  | Description                                                |
| ------------------------------------------ | ---------------------------------------------------------- |
| `connections: Dict[str, Set[WebSocket]]` | Keeps active sockets per room (`room:<min_id>:<max_id>`) |
| `on_connect()`                           | Adds a socket to a room and confirms readiness.            |
| `on_disconnect()`                        | Removes socket from the active room.                       |
| `broadcast(room, event, payload)`        | Sends JSON payloads to all sockets in that room.           |

### Events

| Event              | Direction         | Description                                            |
| ------------------ | ----------------- | ------------------------------------------------------ |
| `message:new`    | Server → Clients | New message persisted and broadcast to room.           |
| `message:stream` | Server → Clients | Partial token stream from bot reply.                   |
| `error`          | Server → Client  | Error messages for invalid payloads or disconnections. |

---

## 🤖 AI Bot Service

### Overview

The bot acts as a **special system user (`@bot`)**. When any message is sent to it, the backend invokes this service.

```mermaid
sequenceDiagram
  participant User as Human
  participant API as /send Endpoint
  participant BOT as Bot Service
  participant LLM as OpenAI API
  participant WS as WebSocket Hub
  participant DB as SQLite

  User->>API: POST /send {to: @bot}
  API->>DB: persist message
  API->>BOT: trigger reply generation
  BOT->>LLM: stream response tokens
  loop For each token
    LLM-->>BOT: token chunk
    BOT-->>WS: message:stream {deltaText}
  end
  BOT->>DB: persist final message
  BOT->>WS: message:new {final:true}
  WS-->>User: deliver messages in real time
```

### Key Characteristics

- **Streaming:** Replies are streamed token-by-token for responsiveness.
- **Fallback:** If no API key is found, deterministic rule-based responses are emitted locally.
- **Persistence:** The bot’s final reply is stored like any user message.

---

## 💾 Database Layer

- Uses **SQLModel** for declarative ORM-style definitions.
- Synchronous or asynchronous session possible; SQLite handles local persistence.
- Automatically creates tables on app startup.

### Tables

| Table        | Description                                          |
| ------------ | ---------------------------------------------------- |
| `users`    | Stores registered usernames.                         |
| `messages` | Stores all messages with sender/receiver references. |

### Design Rationale

- **SQLite** = zero configuration, no external dependencies.
- Easily swappable with Postgres/Supabase via `DATABASE_URL` env variable.

---

🧩 Interactions Summary

```mermaid
sequenceDiagram
  participant UI as Client (Browser)
  participant REST as REST API
  participant WS as WebSocket Hub
  participant BOT as Bot Service
  participant DB as SQLite

  UI->>REST: POST /register
  REST->>DB: Insert user
  REST-->>UI: {id, username}

  UI->>REST: POST /send
  REST->>DB: Insert message
  REST->>WS: broadcast message:new
  WS-->>UI: message:new

  alt message to @bot
    REST->>BOT: trigger reply
    BOT->>DB: Insert interim message
    BOT->>WS: message:stream (tokens)
    BOT->>DB: Insert final message
    BOT->>WS: message:new (final)
  end
```

---

## ⚙️ Environment Variables

| Variable           | Description                          | Example            |
| ------------------ | ------------------------------------ | ------------------ |
| `OPENAI_API_KEY` | API key for LLM replies              | sk-...             |
| `DATABASE_URL`   | SQLite or Postgres connection string | sqlite:///./app.db |
| `BOT_USERNAME`   | System username for bot              | @bot               |
| `DEBUG`          | Enables verbose logging              | true               |

---

## 🧭 Design Philosophy Recap

| Goal                           | Implementation Choice                                         |
| ------------------------------ | ------------------------------------------------------------- |
| **Speed to demo**        | FastAPI + SQLite (local, minimal setup)                       |
| **Realtime correctness** | WebSocket-based push from backend                             |
| **Offline resilience**   | Local fallback for AI bot                                     |
| **Future scalability**   | Clean modular design; easy swap to Postgres or message broker |
| **Transparency**         | Every step persists data before broadcasting                  |

---

## 🧱 Next Steps for Expansion

1. Replace SQLite with Postgres/Supabase for production readiness.
2. Introduce JWT authentication and session management.
3. Add typing indicators and presence updates in WebSocket hub.
4. Deploy behind reverse proxy (NGINX or Traefik).

---

**End of README.md**
