from fastapi import HTTPException
from database import rooms_collection
from datetime import datetime
from typing import Dict, List, Optional
import logging

logger = logging.getLogger(__name__)

class RoomVisibilityManager:
    def __init__(self):
        self.public_room_cache = {}
        self.private_room_codes = set()
    
    async def validate_room_access(self, room_id: str, user_id: str = None) -> Dict:
        """
        Validate if a user can access a room based on visibility settings
        """
        try:
            room = rooms_collection.find_one({"room_id": room_id})
            if not room:
                raise HTTPException(status_code=404, detail="Room not found")
            
            # Check if room has expired
            if self._is_room_expired(room):
                await self._cleanup_expired_room(room_id)
                raise HTTPException(status_code=410, detail="Room has expired")
            
            # Check if room is full
            if self._is_room_full(room):
                raise HTTPException(status_code=400, detail="Room is full")
            
            return room
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error validating room access: {str(e)}")
            raise HTTPException(status_code=500, detail="Internal server error")
    
    async def can_user_join_room(self, room_id: str, user_name: str, user_id: str = None) -> bool:
        """
        Check if a user can join a specific room
        """
        try:
            room = await self.validate_room_access(room_id, user_id)
            
            # For private rooms, additional checks might be needed
            if room.get("visibility") == "private":
                # Add any private room specific logic here
                # For now, private rooms are joinable with room ID
                pass
                
            return True
            
        except HTTPException:
            return False
    
    async def get_visible_rooms(self, user_id: str = None, include_private: bool = False) -> List[Dict]:
        """
        Get list of rooms visible to the user
        """
        try:
            now = datetime.utcnow()
            query = {
                "$and": [
                    {
                        "$or": [
                            {"type": "unlimited"},
                            {"expires_at": {"$gt": now}},
                            {"expires_at": None},
                        ]
                    }
                ]
            }
            
            # If not including private rooms, only show public ones
            if not include_private:
                query["$and"].append({"visibility": "public"})
            
            rooms = list(rooms_collection.find(query).sort("created_at", -1))
            
            # Format room data
            visible_rooms = []
            for room in rooms:
                room_data = {
                    "room_id": room["room_id"],
                    "name": room["name"],
                    "type": room["type"],
                    "visibility": room.get("visibility", "public"),
                    "max_members": room["max_members"],
                    "created_by": room["created_by"],
                    "admin_name": room.get("admin_name", "Unknown"),
                    "members": room.get("members", []),
                    "created_at": room["created_at"],
                    "expires_at": room.get("expires_at"),
                    "members_count": len(room.get("members", [])),
                    "is_public": room.get("visibility", "public") == "public"
                }
                visible_rooms.append(room_data)
            
            return visible_rooms
            
        except Exception as e:
            logger.error(f"Error fetching visible rooms: {str(e)}")
            raise HTTPException(status_code=500, detail="Internal server error")
    
    async def get_public_rooms(self) -> List[Dict]:
        """
        Get only public rooms
        """
        return await self.get_visible_rooms(include_private=False)
    
    async def get_user_accessible_rooms(self, user_id: str) -> List[Dict]:
        """
        Get all rooms accessible to a specific user (public + private they've joined)
        """
        try:
            # Get public rooms
            public_rooms = await self.get_public_rooms()
            
            # Get private rooms the user is a member of
            now = datetime.utcnow()
            private_rooms_query = {
                "visibility": "private",
                "members": {"$in": [user_id]},  # Assuming user_id is in members list
                "$or": [
                    {"type": "unlimited"},
                    {"expires_at": {"$gt": now}},
                    {"expires_at": None},
                ]
            }
            
            private_rooms = list(rooms_collection.find(private_rooms_query))
            private_rooms_formatted = []
            
            for room in private_rooms:
                room_data = {
                    "room_id": room["room_id"],
                    "name": room["name"],
                    "type": room["type"],
                    "visibility": "private",
                    "max_members": room["max_members"],
                    "created_by": room["created_by"],
                    "admin_name": room.get("admin_name", "Unknown"),
                    "members": room.get("members", []),
                    "created_at": room["created_at"],
                    "expires_at": room.get("expires_at"),
                    "members_count": len(room.get("members", [])),
                    "is_public": False
                }
                private_rooms_formatted.append(room_data)
            
            return public_rooms + private_rooms_formatted
            
        except Exception as e:
            logger.error(f"Error fetching user accessible rooms: {str(e)}")
            raise HTTPException(status_code=500, detail="Internal server error")
    
    async def update_room_visibility(self, room_id: str, new_visibility: str, user_id: str) -> bool:
        """
        Update room visibility (only room admin can do this)
        """
        try:
            room = rooms_collection.find_one({"room_id": room_id})
            if not room:
                raise HTTPException(status_code=404, detail="Room not found")
            
            # Check if user is room admin
            if room["created_by"] != user_id:
                raise HTTPException(status_code=403, detail="Only room admin can change visibility")
            
            # Validate visibility value
            if new_visibility not in ["public", "private"]:
                raise HTTPException(status_code=400, detail="Invalid visibility value")
            
            # Update visibility
            result = rooms_collection.update_one(
                {"room_id": room_id},
                {"$set": {"visibility": new_visibility}}
            )
            
            return result.modified_count > 0
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error updating room visibility: {str(e)}")
            raise HTTPException(status_code=500, detail="Internal server error")
    
    async def is_room_public(self, room_id: str) -> bool:
        """
        Check if a room is public
        """
        try:
            room = rooms_collection.find_one({"room_id": room_id})
            if not room:
                return False
            
            return room.get("visibility", "public") == "public"
            
        except Exception as e:
            logger.error(f"Error checking room visibility: {str(e)}")
            return False
    
    async def get_room_visibility_info(self, room_id: str) -> Dict:
        """
        Get detailed visibility information for a room
        """
        try:
            room = rooms_collection.find_one({"room_id": room_id})
            if not room:
                raise HTTPException(status_code=404, detail="Room not found")
            
            visibility_info = {
                "room_id": room_id,
                "name": room["name"],
                "visibility": room.get("visibility", "public"),
                "is_public": room.get("visibility", "public") == "public",
                "is_private": room.get("visibility", "public") != "public",
                "can_join_directly": room.get("visibility", "public") == "public",
                "requires_invite": room.get("visibility", "public") != "public",
                "admin_name": room.get("admin_name", "Unknown"),
                "member_count": len(room.get("members", [])),
                "max_members": room["max_members"]
            }
            
            return visibility_info
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error fetching room visibility info: {str(e)}")
            raise HTTPException(status_code=500, detail="Internal server error")
    
    def _is_room_expired(self, room: Dict) -> bool:
        """Check if a room has expired"""
        if room["type"] == "temporary" and room.get("expires_at"):
            return datetime.utcnow() > room["expires_at"]
        return False
    
    def _is_room_full(self, room: Dict) -> bool:
        """Check if a room is full"""
        current_members = len(room.get("members", []))
        return current_members >= room["max_members"]
    
    async def _cleanup_expired_room(self, room_id: str):
        """Clean up expired room"""
        try:
            from database import messages_collection
            rooms_collection.delete_one({"room_id": room_id})
            messages_collection.delete_many({"room_id": room_id})
            logger.info(f"Cleaned up expired room: {room_id}")
        except Exception as e:
            logger.error(f"Error cleaning up expired room: {str(e)}")

# Global instance
visibility_manager = RoomVisibilityManager()

# Utility functions for easy import
async def validate_room_access(room_id: str, user_id: str = None) -> Dict:
    """Validate if a user can access a room"""
    return await visibility_manager.validate_room_access(room_id, user_id)

async def get_public_rooms() -> List[Dict]:
    """Get only public rooms"""
    return await visibility_manager.get_public_rooms()

async def get_user_accessible_rooms(user_id: str) -> List[Dict]:
    """Get all rooms accessible to a specific user"""
    return await visibility_manager.get_user_accessible_rooms(user_id)

async def is_room_public(room_id: str) -> bool:
    """Check if a room is public"""
    return await visibility_manager.is_room_public(room_id)

async def update_room_visibility(room_id: str, new_visibility: str, user_id: str) -> bool:
    """Update room visibility"""
    return await visibility_manager.update_room_visibility(room_id, new_visibility, user_id)

async def get_room_visibility_info(room_id: str) -> Dict:
    """Get detailed visibility information for a room"""
    return await visibility_manager.get_room_visibility_info(room_id)