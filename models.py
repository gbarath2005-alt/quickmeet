from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List, Literal
from datetime import datetime
from bson import ObjectId

# ---------- Auth ----------
class SignupModel(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6)

class LoginModel(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    user_name: str

# ---------- Rooms ----------
RoomType = Literal["unlimited", "temporary"]
RoomVisibility = Literal["public", "private"]

class RoomCreateModel(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    type: RoomType = "unlimited"
    max_members: int = Field(10, ge=2, le=500)
    visibility: RoomVisibility = "public"
    expiry_minutes: Optional[int] = Field(None, ge=1, le=10080)

    @validator('expiry_minutes', always=True)
    def validate_expiry(cls, v, values):
        if values.get('type') == 'temporary' and v is None:
            raise ValueError('expiry_minutes is required for temporary rooms')
        return v

class JoinRoomModel(BaseModel):
    user_name: str = Field(..., min_length=1, max_length=50)

class RoomInfo(BaseModel):
    room_id: str
    name: str
    type: str
    visibility: str
    max_members: int
    created_by: str
    admin_name: str
    members: List[str]
    created_at: datetime
    expires_at: Optional[datetime] = None
    members_count: int

    class Config:
        json_encoders = {
            ObjectId: str,
            datetime: lambda v: v.isoformat()
        }

class MessageModel(BaseModel):
    room_id: str
    sender: str
    content: str
    timestamp: datetime

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    created_at: datetime

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }