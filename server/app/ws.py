# ws.py — WebSocket connection manager and message broadcasting

import json
from typing import Dict, Set
from fastapi import WebSocket


class WSHub:
    """WebSocket connection manager with room-based broadcasting."""

    def __init__(self):
        # room_key -> Set of active WebSocket connections
        self.connections: Dict[str, Set[WebSocket]] = {}

    @staticmethod
    def get_room_key(user1_id: int, user2_id: int) -> str:
        """Generate deterministic room key for two users."""
        min_id, max_id = sorted([user1_id, user2_id])
        return f"room:{min_id}:{max_id}"

    async def connect(self, websocket: WebSocket, user_id: int, peer_id: int) -> None:
        """Add a WebSocket connection to a room."""
        await websocket.accept()
        room = self.get_room_key(user_id, peer_id)
        if room not in self.connections:
            self.connections[room] = set()
        self.connections[room].add(websocket)
        print(f"[WS] User {user_id} joined room {room}")

    def disconnect(self, websocket: WebSocket, user_id: int, peer_id: int) -> None:
        """Remove a WebSocket connection from a room."""
        room = self.get_room_key(user_id, peer_id)
        if room in self.connections:
            self.connections[room].discard(websocket)
            if not self.connections[room]:
                del self.connections[room]
        print(f"[WS] User {user_id} left room {room}")

    async def broadcast(self, room: str, event: str, data: dict) -> None:
        """Send a message to all connections in a room."""
        if room not in self.connections:
            return

        message = json.dumps({"event": event, "data": data})
        dead_connections = set()

        for ws in self.connections[room]:
            try:
                await ws.send_text(message)
            except Exception as e:
                print(f"[WS] Error sending to client: {e}")
                dead_connections.add(ws)

        # Clean up dead connections
        for ws in dead_connections:
            self.connections[room].discard(ws)

    async def broadcast_to_users(
        self, user1_id: int, user2_id: int, event: str, data: dict
    ) -> None:
        """Broadcast a message to all connections in a user pair's room."""
        room = self.get_room_key(user1_id, user2_id)
        await self.broadcast(room, event, data)


# Global WebSocket hub instance
ws_hub = WSHub()
