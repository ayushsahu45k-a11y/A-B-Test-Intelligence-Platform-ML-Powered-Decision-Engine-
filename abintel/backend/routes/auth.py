"""Auth router"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import hashlib, secrets, datetime

router = APIRouter()

USERS = {
    "admin@abintel.io": {"password": hashlib.sha256("admin123".encode()).hexdigest(), "role": "admin", "name": "Admin User"},
    "analyst@abintel.io": {"password": hashlib.sha256("analyst123".encode()).hexdigest(), "role": "analyst", "name": "Analyst"},
}

class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/login")
async def login(body: LoginRequest):
    user = USERS.get(body.email)
    pw_hash = hashlib.sha256(body.password.encode()).hexdigest()
    if not user or user["password"] != pw_hash:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = secrets.token_hex(32)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"email": body.email, "role": user["role"], "name": user["name"]},
        "expires_in": 86400
    }

@router.post("/register")
async def register(body: LoginRequest):
    if body.email in USERS:
        raise HTTPException(status_code=409, detail="Email already registered")
    USERS[body.email] = {
        "password": hashlib.sha256(body.password.encode()).hexdigest(),
        "role": "analyst",
        "name": body.email.split("@")[0]
    }
    return {"created": True, "role": "analyst"}

@router.get("/me")
async def me():
    return {"email": "admin@abintel.io", "role": "admin", "name": "Admin User"}
