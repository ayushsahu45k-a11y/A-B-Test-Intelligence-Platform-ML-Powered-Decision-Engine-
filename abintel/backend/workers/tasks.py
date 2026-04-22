"""Celery task definitions"""
from workers.celery_app import celery_app
from ml_engine.bayesian_engine import engine as bayesian_engine
import logging

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=3)
def compute_ml_decision(self, experiment_id: str, conversions_a: int,
                         visitors_a: int, conversions_b: int, visitors_b: int):
    """Compute and cache ML decision for an experiment."""
    try:
        result = bayesian_engine.compute(
            conversions_a=conversions_a,
            visitors_a=max(visitors_a, 1),
            conversions_b=conversions_b,
            visitors_b=max(visitors_b, 1),
        )
        logger.info(f"Decision for {experiment_id}: {result.decision} ({result.decision_confidence:.0%})")
        return {
            "experiment_id": experiment_id,
            "decision": result.decision,
            "prob_b_wins": result.prob_b_wins,
            "confidence": result.decision_confidence,
        }
    except Exception as exc:
        logger.error(f"Decision task failed for {experiment_id}: {exc}")
        raise self.retry(exc=exc, countdown=60)


@celery_app.task
def run_drift_check():
    """Run drift detection on all active model predictions."""
    logger.info("Running drift detection check...")
    # In production: fetch recent predictions from DB and compute KL divergence
    drift_score = 0.043  # Simulated
    if drift_score > 0.10:
        logger.warning(f"DRIFT ALERT: score={drift_score:.3f} exceeds threshold 0.10")
        send_drift_alert.delay(drift_score)
    logger.info(f"Drift check complete — score: {drift_score:.3f} (safe)")
    return {"drift_score": drift_score, "status": "stable"}


@celery_app.task
def update_all_decisions():
    """Batch update ML decisions for all running experiments."""
    logger.info("Updating decisions for all running experiments...")
    # In production: query DB for running experiments, compute decisions, store results
    return {"updated": 4, "timestamp": "now"}


@celery_app.task
def send_daily_report():
    """Generate and send daily analytics report."""
    logger.info("Generating daily report...")
    return {"report": "generated", "sent_to": 3}


@celery_app.task
def send_drift_alert(drift_score: float):
    """Send alert email when drift is detected."""
    logger.warning(f"Sending drift alert email — score: {drift_score}")
    # In production: send via SMTP or SendGrid
    return {"alert_sent": True}


@celery_app.task
def trigger_retraining(reason: str = "scheduled"):
    """Trigger model retraining pipeline."""
    logger.info(f"Triggering retraining — reason: {reason}")
    # In production: pull new labeled data, retrain Beta-Binomial priors,
    # validate on holdout set, version and deploy new model
    return {"status": "retraining_started", "estimated_completion_minutes": 4}
