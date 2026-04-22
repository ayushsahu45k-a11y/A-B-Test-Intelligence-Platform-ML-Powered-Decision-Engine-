"""Redis caching service — with graceful fallback"""
import json
import logging
from typing import Any, Optional

logger = logging.getLogger(__name__)

# Simple in-memory fallback cache
_memory_cache: dict = {}

async def cache_get(key: str) -> Optional[Any]:
    try:
        if key in _memory_cache:
            data, expires = _memory_cache[key]
            import time
            if expires > time.time():
                return data
            del _memory_cache[key]
    except Exception as e:
        logger.warning(f"Cache get failed: {e}")
    return None

async def cache_set(key: str, value: Any, ttl: int = 300) -> bool:
    try:
        import time
        _memory_cache[key] = (value, time.time() + ttl)
        return True
    except Exception as e:
        logger.warning(f"Cache set failed: {e}")
        return False

async def cache_delete(key: str) -> bool:
    _memory_cache.pop(key, None)
    return True

redis_client = None  # Would be aioredis.Redis in production
