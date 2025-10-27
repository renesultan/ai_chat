# messages.py — API routes for message operations (send, fetch history)

import asyncio
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlmodel import Session
from app.deps import get_session, settings
from app.repo import MessageRepo, UserRepo
from app.schemas import MessageSend, MessageOut
from app.ws import ws_hub
from app.bot import bot_service

router = APIRouter()


@router.post("/send", response_model=MessageOut)
async def send_message(
    payload: MessageSend,
    background_tasks: BackgroundTasks,
    session: Session = Depends(get_session),
):
    """Send a message and broadcast it via WebSocket."""
    # Validate users exist
    from_user = UserRepo.get_by_id(session, payload.from_id)
    to_user = UserRepo.get_by_id(session, payload.to_id)

    if not from_user or not to_user:
        raise HTTPException(status_code=404, detail="User not found")

    # Persist message
    message = MessageRepo.create(session, payload.from_id, payload.to_id, payload.text)

    # Broadcast to WebSocket room
    await ws_hub.broadcast_to_users(
        payload.from_id,
        payload.to_id,
        "message:new",
        {
            "id": message.id,
            "fromId": message.from_id,
            "toId": message.to_id,
            "text": message.text,
            "createdAt": message.created_at.isoformat(),
        },
    )

    # If message is to bot, trigger bot reply in background
    if to_user.username == settings.bot_username:
        background_tasks.add_task(
            bot_service.handle_bot_message,
            message.id,
            message.text,
            message.from_id,
            to_user.id
        )

    return message


@router.get("/history", response_model=list[MessageOut])
def get_history(
    u1: int,
    u2: int,
    limit: int = 50,
    session: Session = Depends(get_session),
):
    """Get message history between two users."""
    messages = MessageRepo.get_history(session, u1, u2, limit)
    return messages
