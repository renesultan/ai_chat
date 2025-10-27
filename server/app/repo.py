# repo.py — Data access layer for database operations (CRUD)

from sqlmodel import Session, select
from app.models import User, Message


class UserRepo:
    """Repository for User CRUD operations."""

    @staticmethod
    def get_by_username(session: Session, username: str) -> User | None:
        """Find a user by username."""
        statement = select(User).where(User.username == username)
        return session.exec(statement).first()

    @staticmethod
    def get_by_id(session: Session, user_id: int) -> User | None:
        """Find a user by ID."""
        return session.get(User, user_id)

    @staticmethod
    def create(session: Session, username: str) -> User:
        """Create a new user."""
        user = User(username=username)
        session.add(user)
        session.commit()
        session.refresh(user)
        return user

    @staticmethod
    def get_or_create(session: Session, username: str) -> User:
        """Get existing user or create new one."""
        user = UserRepo.get_by_username(session, username)
        if user:
            return user
        return UserRepo.create(session, username)

    @staticmethod
    def list_all(session: Session) -> list[User]:
        """List all users."""
        statement = select(User).order_by(User.created_at)
        return list(session.exec(statement).all())


class MessageRepo:
    """Repository for Message CRUD operations."""

    @staticmethod
    def create(session: Session, from_id: int, to_id: int, text: str) -> Message:
        """Create a new message."""
        message = Message(from_id=from_id, to_id=to_id, text=text)
        session.add(message)
        session.commit()
        session.refresh(message)
        return message

    @staticmethod
    def get_history(
        session: Session, user1_id: int, user2_id: int, limit: int = 50
    ) -> list[Message]:
        """Get message history between two users."""
        statement = (
            select(Message)
            .where(
                ((Message.from_id == user1_id) & (Message.to_id == user2_id))
                | ((Message.from_id == user2_id) & (Message.to_id == user1_id))
            )
            .order_by(Message.created_at.desc())
            .limit(limit)
        )
        messages = list(session.exec(statement).all())
        return list(reversed(messages))  # Return in chronological order
