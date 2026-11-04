"""Thread-safe WebSocket Connection Manager for real-time telemetry and risk events."""

import asyncio
import json
import logging
from typing import Set
from fastapi import WebSocket
from app.schemas import WSEvent

logger = logging.getLogger(__name__)


class WebSocketManager:
    def __init__(self):
        self._active_connections: Set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self._active_connections.add(websocket)
        logger.info("WebSocket client connected. Active: %d", len(self._active_connections))

    async def disconnect(self, websocket: WebSocket) -> None:
        async with self._lock:
            self._active_connections.discard(websocket)
        logger.info("WebSocket client disconnected. Active: %d", len(self._active_connections))

    async def broadcast(self, event: WSEvent) -> None:
        if not self._active_connections:
            return

        payload_str = event.model_dump_json()
        dead_connections = set()

        async with self._lock:
            connections = list(self._active_connections)

        for conn in connections:
            try:
                await conn.send_text(payload_str)
            except Exception as e:
                logger.debug("Failed sending WebSocket to client, queueing disconnect: %s", e)
                dead_connections.add(conn)

        if dead_connections:
            async with self._lock:
                for dead in dead_connections:
                    self._active_connections.discard(dead)
            logger.info("Removed %d dead WebSocket connections. Active: %d", len(dead_connections), len(self._active_connections))

    @property
    def active_count(self) -> int:
        return len(self._active_connections)


ws_manager = WebSocketManager()
