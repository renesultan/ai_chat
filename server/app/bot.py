# bot.py — AI bot logic for generating automated responses

import asyncio
import random
from typing import AsyncGenerator
from sqlmodel import Session
from app.deps import settings
from app.models import Message
from app.repo import MessageRepo
from app.ws import ws_hub


class BotService:
    """AI Bot service with OpenAI integration and fallback."""

    def __init__(self):
        self.openai_client = None
        if settings.openai_api_key:
            try:
                from openai import AsyncOpenAI
                self.openai_client = AsyncOpenAI(api_key=settings.openai_api_key)
                print(f"[BOT] OpenAI client initialized with model: {settings.openai_model}")
            except Exception as e:
                print(f"[BOT] Failed to initialize OpenAI: {e}")
        else:
            print("[BOT] Running in fallback mode (no OpenAI API key configured)")

    def _build_conversation_history(
        self, messages: list[Message], user_id: int, bot_id: int
    ) -> list[dict]:
        """Convert message history to OpenAI chat format."""
        chat_messages = [
            {
                "role": "system",
                "content": "You are a helpful assistant in a chat application. Keep responses concise and friendly.",
            }
        ]

        for msg in messages:
            role = "assistant" if msg.from_id == bot_id else "user"
            chat_messages.append({"role": role, "content": msg.text})

        return chat_messages

    async def generate_reply(
        self, user_message: str, conversation_history: list[Message], from_user_id: int, bot_id: int
    ) -> AsyncGenerator[str, None]:
        """Generate streaming reply from the bot."""
        if self.openai_client:
            async for chunk in self._openai_stream(
                user_message, conversation_history, from_user_id, bot_id
            ):
                yield chunk
        else:
            async for chunk in self._fallback_stream(user_message):
                yield chunk

    async def _openai_stream(
        self, user_message: str, conversation_history: list[Message], from_user_id: int, bot_id: int
    ) -> AsyncGenerator[str, None]:
        """Stream response from OpenAI API."""
        try:
            # Build messages from conversation history
            messages = self._build_conversation_history(conversation_history, from_user_id, bot_id)

            # Add the current user message
            messages.append({"role": "user", "content": user_message})

            print(f"[BOT] Sending {len(messages)} messages to OpenAI (including system message)")

            stream = await self.openai_client.chat.completions.create(
                model=settings.openai_model,
                messages=messages,
                stream=True,
            )

            async for chunk in stream:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content

        except Exception as e:
            print(f"[BOT] OpenAI error: {e}, falling back to local response")
            async for chunk in self._fallback_stream(user_message):
                yield chunk

    async def _fallback_stream(self, user_message: str) -> AsyncGenerator[str, None]:
        """Generate deterministic fallback response with streaming simulation."""
        responses = [
            "Thanks for your message! I'm a simple bot without AI capabilities right now.",
            f"I received: '{user_message[:50]}...' - I'm a basic bot for demo purposes.",
            "Hello! I'm running in fallback mode. Set OPENAI_API_KEY to enable AI replies.",
            "I'm a demo bot! Your message has been received loud and clear.",
        ]
        response = random.choice(responses)

        # Simulate streaming by yielding word by word
        words = response.split()
        for word in words:
            yield word + " "
            await asyncio.sleep(0.05)  # Simulate network delay

    async def handle_bot_message(
        self, user_message_id: int, user_message_text: str, from_user_id: int, bot_id: int
    ) -> None:
        """Handle incoming message to bot and generate streaming reply."""
        from app.deps import engine

        print(f"[BOT] Starting reply to message {user_message_id} from user {from_user_id}")
        temp_id = f"temp-{user_message_id}"
        accumulated_text = ""

        # Fetch conversation history (excluding the current message)
        with Session(engine) as session:
            # Get recent messages between user and bot (before the current message)
            history = MessageRepo.get_history(
                session,
                from_user_id,
                bot_id,
                limit=settings.bot_context_messages
            )
            # Filter out the current message if it's already in the history
            conversation_history = [msg for msg in history if msg.id != user_message_id]

        print(f"[BOT] Using {len(conversation_history)} previous messages as context")

        # Stream the bot's reply token by token
        async for delta in self.generate_reply(
            user_message_text, conversation_history, from_user_id, bot_id
        ):
            accumulated_text += delta
            # Broadcast stream chunk
            await ws_hub.broadcast_to_users(
                from_user_id,
                bot_id,
                "message:stream",
                {
                    "tempId": temp_id,
                    "delta": delta,
                    "fromId": bot_id,
                    "toId": from_user_id,
                },
            )

        print(f"[BOT] Finished streaming, total length: {len(accumulated_text)}")

        # Create new session for background task
        with Session(engine) as session:
            # Persist final bot message
            bot_reply = MessageRepo.create(
                session,
                from_id=bot_id,
                to_id=from_user_id,
                text=accumulated_text.strip(),
            )

            print(f"[BOT] Persisted reply message ID: {bot_reply.id}")

            # Broadcast final persisted message
            await ws_hub.broadcast_to_users(
                from_user_id,
                bot_id,
                "message:new",
                {
                    "id": bot_reply.id,
                    "fromId": bot_reply.from_id,
                    "toId": bot_reply.to_id,
                    "text": bot_reply.text,
                    "createdAt": bot_reply.created_at.isoformat(),
                },
            )

            print(f"[BOT] Broadcast complete for message {bot_reply.id}")


# Global bot service instance
bot_service = BotService()
