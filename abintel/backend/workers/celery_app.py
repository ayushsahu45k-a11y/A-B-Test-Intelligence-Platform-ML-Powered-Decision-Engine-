"""
Celery Background Workers
Handles: ML retraining, batch predictions, email alerts, drift checks
"""
from celery import Celery
from celery.schedules import crontab
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

celery_app = Celery(
    "abintel",
    broker="redis://localhost:6379/0",
    backend="redis://localhost:6379/0",
    include=["workers.tasks"]
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    beat_schedule={
        # Run drift check every 6 hours
        "drift-check": {
            "task": "workers.tasks.run_drift_check",
            "schedule": crontab(hour="*/6"),
        },
        # Update all running experiment decisions every 15 minutes
        "update-decisions": {
            "task": "workers.tasks.update_all_decisions",
            "schedule": crontab(minute="*/15"),
        },
        # Daily summary report at 9am UTC
        "daily-report": {
            "task": "workers.tasks.send_daily_report",
            "schedule": crontab(hour=9, minute=0),
        },
    }
)
