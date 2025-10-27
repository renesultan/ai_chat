# users.py — API routes for user management (login, profile, list)

from fastapi import APIRouter, Depends
from sqlmodel import Session
from app.deps import get_session
from app.repo import UserRepo
from app.schemas import UserRegister, UserOut

router = APIRouter()


@router.post("/register", response_model=UserOut)
def register(payload: UserRegister, session: Session = Depends(get_session)):
    """Register or login a user by username (no password required)."""
    user = UserRepo.get_or_create(session, payload.username)
    return user


@router.get("/users", response_model=list[UserOut])
def list_users(session: Session = Depends(get_session)):
    """List all registered users."""
    users = UserRepo.list_all(session)
    return users
