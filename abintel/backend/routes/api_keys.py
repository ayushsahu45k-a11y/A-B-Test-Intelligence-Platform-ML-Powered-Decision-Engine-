"""API Keys router"""
from fastapi import APIRouter
import secrets, hashlib
from datetime import datetime

router = APIRouter()
KEYS_DB = {
    "sk-abt-prod-a1b2c3d4e5f6g7h8": {"name": "Production", "type": "prod", "created": "2025-01-15", "requests_today": 8420},
    "sk-abt-dev-x9y8z7w6v5u4t3s2": {"name": "Development", "type": "dev", "created": "2025-02-01", "requests_today": 127},
}

@router.get("/")
async def list_keys():
    return [{"id": k, "name": v["name"], "type": v["type"], "created": v["created"], "requests_today": v["requests_today"], "masked": k[:12]+"••••"} for k, v in KEYS_DB.items()]

@router.post("/")
async def create_key(name: str = "New Key", type: str = "dev"):
    key = f"sk-abt-{type}-{secrets.token_hex(16)}"
    KEYS_DB[key] = {"name": name, "type": type, "created": datetime.utcnow().strftime("%Y-%m-%d"), "requests_today": 0}
    return {"key": key, "name": name}

@router.delete("/{key_id}")
async def revoke_key(key_id: str):
    if key_id in KEYS_DB:
        del KEYS_DB[key_id]
    return {"revoked": True}
