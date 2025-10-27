# `/web` – Client Application

This folder contains the **frontend client** for the AI Chat project.
It is a single-page application built with **React**, **Vite**, and **TailwindCSS** that provides the user interface for real-time 1:1 chat and interaction with an AI bot.

---

## Overview

The client handles:

- User registration and login (via username only)
- Displaying a list of users (including the AI bot)
- Real-time 1:1 chat using WebSockets
- Persistent message history fetched via REST API
- AI bot streaming responses token-by-token

---

## System Component Diagram

![System Component Diagram](docs/diagrams/client_component.png)

<details>
<summary>📋 Mermaid source code (for AI agents)</summary>

```mermaid
%% Component diagram – what modules exist and how they depend on each other
flowchart LR
  subgraph Web["/web (React + Vite + Tailwind)"]
    subgraph Pages["pages/"]
      Login["Login.tsx"]
      Chat["Chat.tsx"]
    end

    subgraph Components["components/"]
      UserList["UserList.tsx"]
      Thread["Thread.tsx"]
      MessageBubble["MessageBubble.tsx"]
      Composer["Composer.tsx"]
    end

    subgraph Core["src/ root"]
      App["App.tsx"]
      Main["main.tsx"]
      API["api.ts"]
      WS["ws.ts"]
      Types["types.ts"]
    end

    subgraph Lib["lib/"]
      Time["time.ts"]
    end

    Main --> App
    App --> Login
    App --> Chat

    Chat --> UserList
    Chat --> Thread
    Thread --> MessageBubble
    Thread --> Composer

    Login --> API
    UserList --> API
    Thread --> API
    Composer --> API

    Chat --> WS
    Thread --> WS

    MessageBubble --> Time
    Thread --> Time

    App --> Types
    API --> Types
    WS --> Types
    Components --> Types
    Pages --> Types
  end
```

</details>

---

## Logical Class Diagram

<details>
<summary>📋 Mermaid source code (for AI agents)</summary>

```mermaid
classDiagram
  direction LR

  class App {
    +state: AppState
    +bootstrapFromLocalStorage(): void
    +render(): JSX.Element
  }

  class Login {
    +props: LoginProps
    +state: LoginState
    +submit(): Promise~void~
  }

  class Chat {
    +props: ChatProps
    +state: ChatState
    +selectPeer(u: User): void
    +loadUsers(): Promise~void~
  }

  class UserList {
    +props: UserListProps
  }

  class Thread {
    +props: ThreadProps
    +state: ThreadState
    +loadHistory(): Promise~void~
    +connectWS(): void
    +handleIncoming(msg: MessageLike): void
  }

  class Composer {
    +props: ComposerProps
    +state: ComposerState
    +submit(): Promise~void~
  }

  class MessageBubble {
    +props: MessageBubbleProps
  }

  class API {
    +register(username: string): Promise~User~
    +listUsers(): Promise~User[]~
    +getHistory(u1: string, u2: string, limit: number): Promise~Message[]~
    +send(from: string, to: string, text: string): Promise~Message~
  }

  class WSClient {
    +connect(meId: string, peerId: string): void
    +onMessage(cb: Function): void
    +emit(event: string, payload: any): void
    +disconnect(): void
  }

  class Time {
    +format(ts: string): string
  }

  %% ---------- Interfaces / Types ----------
  class AppState {
    +user: User
    +peer: User
  }

  class LoginProps {
    +onLoggedIn(user: User): void
  }
  class LoginState {
    +username: string
    +loading: boolean
    +error: string
  }

  class ChatProps {
    +user: User
  }
  class ChatState {
    +users: User[]
    +peer: User
  }

  class UserListProps {
    +users: User[]
    +currentUser: User
    +onSelect(u: User): void
  }

  class ThreadProps {
    +me: User
    +peer: User
  }
  class ThreadState {
    +messages: Message[]
    +pendingBot: TempMessage
    +loading: boolean
    +error: string
  }

  class ComposerProps {
    +onSend(text: string): Promise~void~
  }
  class ComposerState {
    +text: string
    +sending: boolean
  }

  class MessageBubbleProps {
    +msg: MessageLike
    +meId: string
  }

  class User {
    +id: string
    +username: string
    +createdAt: string
  }

  class Message {
    +id: string
    +fromId: string
    +toId: string
    +text: string
    +createdAt: string
  }

  class TempMessage {
    +tempId: string
    +text: string
    +inProgress: boolean
  }

  class MessageLike {
    <<interface>>
    %% Represents either Message or TempMessage
  }

  %% ---------- Relations ----------
  App --> Login
  App --> Chat
  Chat --> UserList
  Chat --> Thread
  Thread --> MessageBubble
  Thread --> Composer

  Login --> API
  Chat --> API
  Thread --> API
  Composer --> API

  Thread --> WSClient
  MessageBubble --> Time

  App --> AppState
  Login --> LoginProps
  Login --> LoginState
  Chat --> ChatProps
  Chat --> ChatState
  UserList --> UserListProps
  Thread --> ThreadProps
  Thread --> ThreadState
  Composer --> ComposerProps
  Composer --> ComposerState

  API --> User
  API --> Message
  Thread --> Message
  Thread --> TempMessage
  MessageBubble --> MessageLike

```

</details

## Sequence – Login Flow

![Login Flow Sequence](docs/diagrams/sequence_diagram_login.png)

<details>
<summary>📋 Mermaid source code (for AI agents)</summary>

```mermaid
sequenceDiagram
  autonumber
  actor User as User
  participant Login as Login.tsx
  participant API as api.ts
  participant LS as LocalStorage
  participant App as App.tsx

  User->>Login: enter username + Submit
  Login->>API: POST /register { username }
  API-->>Login: { id, username }
  Login->>LS: save { id, username }
  Login-->>App: onLoggedIn(user)
  App->>App: setState(user)
  App-->>User: Show Chat page

```

</details>

---

## Sequence – Open Chat

![Open Chat Sequence](docs/diagrams/sequence_diagram_open_a_chat.png)

<details>
<summary>📋 Mermaid source code (for AI agents)</summary>

```mermaid
sequenceDiagram
  autonumber
  actor User as User
  participant Chat as Chat.tsx
  participant API as api.ts
  participant Thread as Thread.tsx
  participant WS as ws.ts

  Chat->>API: GET /users
  API-->>Chat: users[]
  User->>Chat: click peer
  Chat->>Thread: mount with { me, peer }
  Thread->>API: GET /history?u1=&u2=&limit=50
  API-->>Thread: messages[]
  Thread->>WS: connect(meId, peerId) & join room
  WS-->>Thread: ack (connected)
  Thread-->>User: render history, ready live

```

</details>

---

## Sequence – Send Message

![Send Message Sequence](docs/diagrams/sequence_diagram_send_a_message.png)

<details>
<summary>📋 Mermaid source code (for AI agents)</summary>

```mermaid
sequenceDiagram
  autonumber
  actor User as User
  participant Chat as Chat.tsx
  participant API as api.ts
  participant Thread as Thread.tsx
  participant WS as ws.ts

  Chat->>API: GET /users
  API-->>Chat: users[]
  User->>Chat: click peer
  Chat->>Thread: mount with { me, peer }
  Thread->>API: GET /history?u1=&u2=&limit=50
  API-->>Thread: messages[]
  Thread->>WS: connect(meId, peerId) & join room
  WS-->>Thread: ack (connected)
  Thread-->>User: render history, ready live

```

</details>

---

## Sequence – Bot Streaming

![Bot Streaming Sequence](docs/diagrams/sequence_diagram_bot_streaming_reply.png)

<details>
<summary>📋 Mermaid source code (for AI agents)</summary>

```mermaid
sequenceDiagram
  autonumber
  actor User as User
  participant Composer as Composer.tsx
  participant API as api.ts
  participant Thread as Thread.tsx
  participant WS as ws.ts
  participant Bot as Server Bot

  User->>Composer: send to @bot
  Composer->>API: POST /send { from, to:@bot, text }
  API-->>Composer: 200 OK (user msg saved)
  API-->>WS: broadcast message:new (user msg)
  WS-->>Thread: message:new (user msg)
  Bot-->>WS: message:stream { tempId, delta:"..." }
  WS-->>Thread: message:stream chunks
  Thread->>Thread: render progressive bubble
  Bot-->>WS: message:new { final bot message }
  WS-->>Thread: message:new (bot final)
  Thread->>Thread: replace streamed bubble with final

```

</details>

---

## State Machine – Thread Component

<details>
<summary>📋 Mermaid source code (for AI agents)</summary>

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> LoadingHistory: open(peer)
  LoadingHistory --> Connected: history_loaded_and_ws_connected
  Connected --> Receiving: message_new
  Connected --> Receiving: message_stream
  Receiving --> Connected: render_done
  Connected --> Error: network_or_ws_error
  Error --> Idle: retry_or_back

```

</details>

---

## Design Principles

- REST for deterministic persistence and validation
- WebSockets for instant updates and streaming
- Deterministic room key (`room:<minId>:<maxId>`)
- Minimal client-side state (server is source of truth)
- Simple LocalStorage session resume
- Modular structure for clarity and scalability

---

## Running the Client

```bash
cd web
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

---

_This README documents the `/web` folder in the `ai_chat` monorepo, explaining its architecture, behavior, and flow diagrams for maintainers and reviewers._
