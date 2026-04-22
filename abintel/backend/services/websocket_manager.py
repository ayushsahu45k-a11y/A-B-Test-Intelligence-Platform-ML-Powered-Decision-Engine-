"""WebSocket connection manager for real-time experiment updates"""
from fastapi import WebSocket
from typing import Dict, List
import json
import logging

logger = logging.getLogger(__name__)

class ConnectionManager:
    def __init__(self):
        # experiment_id -> list of websocket connections
        self.active_connections: Dict[str, List[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, experiment_id: str):
        await websocket.accept()
        if experiment_id not in self.active_connections:
            self.active_connections[experiment_id] = []
        self.active_connections[experiment_id].append(websocket)
        logger.info(f"WebSocket connected: {experiment_id} ({len(self.active_connections[experiment_id])} clients)")
    
    def disconnect(self, websocket: WebSocket, experiment_id: str):
        if experiment_id in self.active_connections:
            try:
                self.active_connections[experiment_id].remove(websocket)
            except ValueError:
                pass
    
    async def broadcast_update(self, experiment_id: str, data: dict):
        """Send update to all clients watching this experiment."""
        if experiment_id not in self.active_connections:
            return
        
        message = json.dumps(data)
        dead = []
        for websocket in self.active_connections[experiment_id]:
            try:
                await websocket.send_text(message)
            except Exception:
                dead.append(websocket)
        
        for ws in dead:
            self.disconnect(ws, experiment_id)
    
    async def broadcast_all(self, data: dict):
        """Broadcast to all connected clients."""
        message = json.dumps(data)
        for exp_id, connections in self.active_connections.items():
            for ws in connections:
                try:
                    await ws.send_text(message)
                except Exception:
                    pass

manager = ConnectionManager()
