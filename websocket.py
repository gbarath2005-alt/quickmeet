from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, status
from utils import decode_token
from database import rooms_collection, messages_collection
from datetime import datetime
import json
import logging

logger = logging.getLogger(__name__)
websocket_router = APIRouter(prefix="/api/v1", tags=["WebSocket"])

class ConnectionManager:
    def __init__(self):
        self.active_connections = {}  # { room_id: [WebSocket] }

    async def connect(self, websocket: WebSocket, room_id: str):
        await websocket.accept()
        self.active_connections.setdefault(room_id, []).append(websocket)

    def disconnect(self, websocket: WebSocket, room_id: str):
        if room_id in self.active_connections:
            if websocket in self.active_connections[room_id]:
                self.active_connections[room_id].remove(websocket)
            if not self.active_connections[room_id]:
                del self.active_connections[room_id]

    async def send(self, websocket: WebSocket, data: dict):
        try:
            await websocket.send_text(json.dumps(data, default=str))
        except Exception as e:
            logger.error(f"Send error: {e}")

    async def broadcast(self, room_id: str, data: dict):
        if room_id not in self.active_connections:
            return
        for ws in list(self.active_connections[room_id]):
            try:
                await ws.send_text(json.dumps(data, default=str))
            except Exception:
                self.disconnect(ws, room_id)

manager = ConnectionManager()

@websocket_router.websocket("/room/{room_id}/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    room_id: str,
    token: str = Query(...),
    user: str = Query(None)
):
    # Validate token
    user_info = decode_token(token)
    if not user_info:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    # Check room existence
    room = rooms_collection.find_one({"room_id": room_id})
    if not room:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    # ✅ Check room expiration
    if room["type"] == "temporary" and room.get("expires_at"):
        expires_at = room["expires_at"]  # already datetime
        if datetime.utcnow() > expires_at:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

    user_name = user or user_info.get("name", "Guest")

    # Add user to room members if not present
    if user_name not in room.get("members", []):
        rooms_collection.update_one({"room_id": room_id}, {"$push": {"members": user_name}})
        room = rooms_collection.find_one({"room_id": room_id})

    await manager.connect(websocket, room_id)

    # Send room info to user
    await manager.send(websocket, {
        "type": "room_info",
        "room": {
            "room_id": room["room_id"],
            "name": room["name"],
            "type": room["type"],
            "visibility": room.get("visibility", "public"),
            "max_members": room["max_members"],
            "members": room.get("members", []),
            "admin_name": room.get("admin_name"),
            "created_at": room.get("created_at"),
            "expires_at": room.get("expires_at")
        },
        "members_count": len(room.get("members", []))
    })

    # Notify others
    await manager.broadcast(room_id, {
        "type": "user_joined",
        "user": user_name,
        "members_count": len(room.get("members", [])),
        "members_list": room.get("members", []),
        "timestamp": datetime.utcnow().isoformat()
    })

    try:
        while True:
            msg = await websocket.receive_text()
            try:
                payload = json.loads(msg)
            except json.JSONDecodeError:
                continue

            # Chat message
            if payload.get("type") == "chat_message":
                content = payload.get("content", "").strip()
                if content:
                    now = datetime.utcnow()
                    messages_collection.insert_one({
                        "room_id": room_id,
                        "sender": user_name,
                        "content": content,
                        "timestamp": now
                    })
                    await manager.broadcast(room_id, {
                        "type": "chat_message",
                        "message": {
                            "sender": user_name,
                            "content": content,
                            "timestamp": now.isoformat()
                        }
                    })

            # Typing notification
            elif payload.get("type") == "typing":
                await manager.broadcast(room_id, {
                    "type": "user_typing",
                    "user": user_name,
                    "is_typing": payload.get("is_typing", False)
                })

    except WebSocketDisconnect:
        manager.disconnect(websocket, room_id)
        rooms_collection.update_one({"room_id": room_id}, {"$pull": {"members": user_name}})

        updated_room = rooms_collection.find_one({"room_id": room_id})

        # ✅ Fix: only broadcast if room still exists
        if updated_room:
            await manager.broadcast(room_id, {
                "type": "user_left",
                "user": user_name,
                "members_count": len(updated_room.get("members", [])),
                "timestamp": datetime.utcnow().isoformat()
            })

    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        manager.disconnect(websocket, room_id)
        try:
            await websocket.close()
        except:
            pass