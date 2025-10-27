# main.py — Entrypoint for FastAPI, mounts routes and WebSocket hub

from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session
from app.deps import init_db, get_session, settings, engine
from app.routes import users, messages
from app.ws import ws_hub
from app.repo import UserRepo


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    # Startup
    print("[STARTUP] Initializing database...")
    init_db()

    # Ensure bot user exists
    with Session(engine) as session:
        bot = UserRepo.get_or_create(session, settings.bot_username)
        print(f"[STARTUP] Bot user ready: {bot.username} (ID: {bot.id})")

    print("[STARTUP] Server ready")
    yield
    # Shutdown
    print("[SHUTDOWN] Cleaning up...")


app = FastAPI(
    title="AI Chat Server",
    description="Real-time chat with AI bot support",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(users.router, tags=["users"])
app.include_router(messages.router, tags=["messages"])


@app.get("/")
def root():
    """Health check endpoint."""
    return {"status": "ok", "message": "AI Chat Server is running"}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, userId: int, peerId: int):
    """WebSocket endpoint for real-time messaging."""
    await ws_hub.connect(websocket, userId, peerId)
    try:
        while True:
            # Keep connection alive and listen for messages
            data = await websocket.receive_text()
            # Client messages are sent via REST /send endpoint
            # This just keeps the connection alive
    except WebSocketDisconnect:
        ws_hub.disconnect(websocket, userId, peerId)
