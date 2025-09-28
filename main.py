from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from rooms import rooms_router, extra_router   # ✅ import both
from websocket import websocket_router
from auth import auth_router
from database import init_db

app = FastAPI(title="QuickMeet Backend")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router)
app.include_router(rooms_router)   # /api/v1/rooms/*
app.include_router(extra_router)   # /api/v1/create-room
app.include_router(websocket_router)

@app.on_event("startup")
def startup_db():
    init_db()

@app.get("/")
def root():
    return {"message": "QuickMeet API is running 🚀"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}