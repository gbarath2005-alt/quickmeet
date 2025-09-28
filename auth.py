from fastapi import APIRouter, HTTPException, status, Depends
from database import users_collection
from models import SignupModel, LoginModel, TokenResponse
from utils import hash_password, verify_password, create_access_token, get_current_user
from datetime import datetime
from bson import ObjectId

auth_router = APIRouter(prefix="/api/v1/auth", tags=["Auth"])

@auth_router.post("/signup", status_code=status.HTTP_201_CREATED)
async def signup(user: SignupModel):
    # Check if user already exists
    existing_user = users_collection.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    # Hash password and create user
    hashed_password = hash_password(user.password)
    user_data = {
        "name": user.name,
        "email": user.email,
        "password": hashed_password,
        "created_at": datetime.utcnow(),
        "last_login": datetime.utcnow()
    }
    
    result = users_collection.insert_one(user_data)
    user_id = str(result.inserted_id)
    
    # Create token
    token = create_access_token({"sub": user_id, "name": user.name})
    
    return {
        "message": "User created successfully",
        "user_id": user_id,
        "access_token": token,
        "token_type": "bearer"
    }

@auth_router.post("/login", response_model=TokenResponse)
async def login(user: LoginModel):
    # Find user by email
    db_user = users_collection.find_one({"email": user.email})
    if not db_user or not verify_password(user.password, db_user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # Update last login
    users_collection.update_one(
        {"_id": db_user["_id"]},
        {"$set": {"last_login": datetime.utcnow()}}
    )

    # Create token
    token = create_access_token({"sub": str(db_user["_id"]), "name": db_user["name"]})
    
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=str(db_user["_id"]),
        user_name=db_user["name"]
    )

@auth_router.get("/me")
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    db_user = users_collection.find_one({"_id": ObjectId(current_user["id"])})
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": str(db_user["_id"]),
        "name": db_user["name"],
        "email": db_user["email"],
        "created_at": db_user["created_at"]
    }

@auth_router.post("/logout")
async def logout():
    # For JWT tokens, logout is handled client-side by removing the token
    return {"message": "Logged out successfully"}