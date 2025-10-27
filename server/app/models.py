# models.py — SQLAlchemy ORM models for database tables

from datetime import datetime
from typing import Optional
from sqlmodel import Field, SQLModel


class User(SQLModel, table=True):
    """User model representing registered chat participants."""

    __tablename__ = "users"

    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True, max_length=50)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Message(SQLModel, table=True):
    """Message model representing chat messages between users."""

    __tablename__ = "messages"

    id: Optional[int] = Field(default=None, primary_key=True)
    from_id: int = Field(foreign_key="users.id", index=True)
    to_id: int = Field(foreign_key="users.id", index=True)
    text: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
