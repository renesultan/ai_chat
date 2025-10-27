# schemas.py — Pydantic models for request/response validation

from datetime import datetime
from pydantic import BaseModel, Field


# ========== User Schemas ==========

class UserRegister(BaseModel):
    """Request schema for user registration."""
    username: str = Field(..., min_length=1, max_length=50)


class UserOut(BaseModel):
    """Response schema for user data."""
    id: int
    username: str
    created_at: datetime

    class Config:
        from_attributes = True


# ========== Message Schemas ==========

class MessageSend(BaseModel):
    """Request schema for sending a message."""
    from_id: int = Field(..., alias="fromId")
    to_id: int = Field(..., alias="toId")
    text: str = Field(..., min_length=1)

    class Config:
        populate_by_name = True


class MessageOut(BaseModel):
    """Response schema for message data."""
    id: int
    from_id: int = Field(..., alias="fromId")
    to_id: int = Field(..., alias="toId")
    text: str
    created_at: datetime = Field(..., alias="createdAt")

    class Config:
        from_attributes = True
        populate_by_name = True


# ========== WebSocket Event Schemas ==========

class WSMessageNew(BaseModel):
    """WebSocket event for new persisted message."""
    event: str = "message:new"
    data: MessageOut


class WSMessageStream(BaseModel):
    """WebSocket event for streaming bot message chunks."""
    event: str = "message:stream"
    data: dict  # { tempId: str, delta: str }
