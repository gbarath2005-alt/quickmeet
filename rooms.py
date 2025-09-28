from fastapi import APIRouter, HTTPException, Depends
from database import rooms_collection, messages_collection
from models import RoomCreateModel, JoinRoomModel, RoomInfo
from utils import get_current_user
from datetime import datetime, timedelta
import logging, random, string
from typing import List

# Import the new visibility manager
from visibility import visibility_manager, validate_room_access, get_public_rooms

logger = logging.getLogger(__name__)

# Main router (prefix /api/v1/rooms)
rooms_router = APIRouter(prefix="/api/v1/rooms", tags=["Rooms"])

# Extra router for compatibility with frontend (prefix /api/v1)
extra_router = APIRouter(prefix="/api/v1", tags=["Rooms"])

def generate_room_id(length=8):
    """Generate a random room ID"""
    characters = string.ascii_uppercase + string.digits
    return ''.join(random.choices(characters, k=length))

# ---------- Shared create room logic ----------
async def create_room_common(room: RoomCreateModel, current_user: dict):
    try:
        # Generate unique room ID
        room_id = generate_room_id()
        while rooms_collection.find_one({"room_id": room_id}):
            room_id = generate_room_id()

        # Expiry for temporary rooms
        expires_at = None
        if room.type == "temporary" and room.expiry_minutes:
            expires_at = datetime.utcnow() + timedelta(minutes=room.expiry_minutes)

        room_data = {
            "room_id": room_id,
            "name": room.name,
            "type": room.type,
            "visibility": room.visibility,  # Store visibility
            "max_members": room.max_members,
            "created_at": datetime.utcnow(),
            "expires_at": expires_at,
            "created_by": current_user["id"],
            "admin_name": current_user["name"],
            "admin_id": current_user["id"],
            "members": [current_user["name"]],
            "exited_members": []
        }

        rooms_collection.insert_one(room_data)

        return {
            "message": "Room created successfully",
            "room_id": room_id,
            "room_name": room.name,
            "user_name": current_user["name"],
            "visibility": room.visibility,  # Return visibility in response
            "expires_at": expires_at.isoformat() if expires_at else None
        }

    except Exception as e:
        logger.error(f"Error creating room: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# ---------- Shared join room logic ----------
async def join_room_common(room_id: str, data: JoinRoomModel, current_user: dict):
    try:
        # Use visibility manager to validate access
        room = await validate_room_access(room_id, current_user["id"])
        
        current_members = len(room.get("members", []))
        if current_members >= room["max_members"]:
            raise HTTPException(status_code=400, detail="Room is full")

        if data.user_name not in room.get("members", []):
            rooms_collection.update_one(
                {"room_id": room_id},
                {"$push": {"members": data.user_name}}
            )
            current_members += 1

        return {
            "message": "Joined room successfully",
            "room_name": room["name"],
            "user_name": data.user_name,
            "visibility": room.get("visibility", "public"),
            "members_count": current_members
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error joining room: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# ---------- Endpoints ----------

# Old endpoint (frontend may be using this)
@extra_router.post("/create-room")
async def create_room_v2(room: RoomCreateModel, current_user: dict = Depends(get_current_user)):
    return await create_room_common(room, current_user)

# New preferred endpoint
@rooms_router.post("/create")
async def create_room_v1(room: RoomCreateModel, current_user: dict = Depends(get_current_user)):
    return await create_room_common(room, current_user)

# New preferred join endpoint
@rooms_router.post("/join/{room_id}")
async def join_room(room_id: str, data: JoinRoomModel, current_user: dict = Depends(get_current_user)):
    return await join_room_common(room_id, data, current_user)

# 🔥 Legacy join endpoint for frontend compatibility
@extra_router.post("/join-room/{room_id}")
async def join_room_legacy(room_id: str, data: JoinRoomModel, current_user: dict = Depends(get_current_user)):
    return await join_room_common(room_id, data, current_user)

# ✅ Root endpoint (fixes 404 for GET /api/v1/rooms)
@rooms_router.get("", response_model=List[RoomInfo])
async def get_rooms_root(current_user: dict = Depends(get_current_user)):
    return await get_active_rooms(current_user)

# Existing endpoint (still works at /api/v1/rooms/list)
@rooms_router.get("/list", response_model=List[RoomInfo])
async def get_active_rooms(current_user: dict = Depends(get_current_user)):
    try:
        # Use visibility manager to get public rooms
        rooms = await get_public_rooms()
        
        room_list = []
        for room in rooms:
            room_list.append(RoomInfo(
                room_id=room["room_id"],
                name=room["name"],
                type=room["type"],
                visibility=room.get("visibility", "public"),
                max_members=room["max_members"],
                created_by=room["created_by"],
                admin_name=room["admin_name"],
                members=room.get("members", []),
                created_at=room["created_at"],
                expires_at=room.get("expires_at"),
                members_count=len(room.get("members", []))
            ))

        return room_list

    except Exception as e:
        logger.error(f"Error fetching rooms: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

@rooms_router.get("/{room_id}")
async def get_room_info(room_id: str, current_user: dict = Depends(get_current_user)):
    try:
        # Use visibility manager to validate access
        room = await validate_room_access(room_id, current_user["id"])

        messages = list(messages_collection.find({"room_id": room_id})
                        .sort("timestamp", -1)
                        .limit(50))

        return {
            "room": {
                "id": room["room_id"],
                "name": room["name"],
                "type": room["type"],
                "visibility": room.get("visibility", "public"),
                "max_members": room["max_members"],
                "admin_name": room.get("admin_name", "Unknown"),
                "members": room.get("members", []),
                "exited_members": room.get("exited_members", []),
                "created_at": room["created_at"].isoformat() if room.get("created_at") else None,
                "expires_at": room["expires_at"].isoformat() if room.get("expires_at") else None,
            },
            "messages": [
                {
                    "sender": msg.get("sender", "Unknown"),
                    "content": msg.get("content", ""),
                    "timestamp": msg.get("timestamp").isoformat() if msg.get("timestamp") else None,
                }
                for msg in reversed(messages)
            ],
            "members_count": len(room.get("members", [])),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching room info: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

# Add new endpoint for room visibility management
@rooms_router.patch("/{room_id}/visibility")
async def change_room_visibility(
    room_id: str, 
    visibility: str, 
    current_user: dict = Depends(get_current_user)
):
    """
    Change room visibility (public/private)
    Only room admin can change visibility
    """
    from visibility import update_room_visibility
    
    success = await update_room_visibility(room_id, visibility, current_user["id"])
    
    if success:
        return {"message": f"Room visibility changed to {visibility}"}
    else:
        raise HTTPException(status_code=500, detail="Failed to update room visibility")

@rooms_router.get("/{room_id}/visibility")
async def get_room_visibility_info(room_id: str, current_user: dict = Depends(get_current_user)):
    """
    Get room visibility information
    """
    from visibility import get_room_visibility_info
    
    return await get_room_visibility_info(room_id)

# Keep existing members and delete endpoints...
@rooms_router.get("/{room_id}/members")
async def get_room_members(room_id: str, current_user: dict = Depends(get_current_user)):
    try:
        room = await validate_room_access(room_id, current_user["id"])

        return {
            "admin_name": room.get("admin_name", "Unknown"),
            "members": room.get("members", []),
            "exited_members": room.get("exited_members", []),
            "members_count": len(room.get("members", [])),
            "max_members": room["max_members"]
        }

    except Exception as e:
        logger.error(f"Error fetching room members: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")

@rooms_router.delete("/{room_id}")
async def delete_room(room_id: str, current_user: dict = Depends(get_current_user)):
    try:
        room = rooms_collection.find_one({"room_id": room_id})
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

        if room["created_by"] != current_user["id"]:
            raise HTTPException(status_code=403, detail="Only room admin can delete the room")

        rooms_collection.delete_one({"room_id": room_id})
        messages_collection.delete_many({"room_id": room_id})

        return {"message": "Room deleted successfully"}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting room: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal server error")