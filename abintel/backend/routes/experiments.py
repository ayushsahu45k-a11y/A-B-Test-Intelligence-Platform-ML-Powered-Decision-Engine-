"""
Experiments API Router
Full CRUD + real-time ML decision integration
"""
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks, Query
from typing import List, Optional
from datetime import datetime, timedelta
import uuid
import logging
from schemas.experiment import (
    ExperimentCreate, ExperimentUpdate, ExperimentResponse,
    EventRecord, DecisionResponse, StatsResponse
)
from ml_engine.bayesian_engine import engine as bayesian_engine
from services.redis_service import cache_get, cache_set

logger = logging.getLogger(__name__)
router = APIRouter()

# In-memory store (replace with PostgreSQL in production)
EXPERIMENTS_DB: dict = {}
EVENTS_DB: dict = {}

SAMPLE_DATA = [
    {
        "id": "exp_001",
        "name": "Homepage CTA Button",
        "description": "Green vs Blue primary action button",
        "hypothesis": "Changing CTA color to green will increase clicks by 15%",
        "status": "running",
        "category": "UI/UX",
        "conversions_a": 645, "visitors_a": 12430,
        "conversions_b": 802, "visitors_b": 12401,
        "baseline_rate": 0.052,
        "mde": 0.005,
        "created_at": (datetime.utcnow() - timedelta(days=12)).isoformat(),
        "owner_id": "user_001",
        "daily_visitors": 2000,
        "baseline_revenue": 85.0,
    },
    {
        "id": "exp_002",
        "name": "Checkout Flow Redesign",
        "description": "3-step vs single page checkout",
        "hypothesis": "Single-page checkout reduces drop-off by 20%",
        "status": "running",
        "category": "Checkout",
        "conversions_a": 276, "visitors_a": 8902,
        "conversions_b": 338, "visitors_b": 8890,
        "baseline_rate": 0.031,
        "mde": 0.003,
        "created_at": (datetime.utcnow() - timedelta(days=7)).isoformat(),
        "owner_id": "user_001",
        "daily_visitors": 1500,
        "baseline_revenue": 220.0,
    },
    {
        "id": "exp_003",
        "name": "Pricing Page Layout",
        "description": "Feature-focused vs price-focused table",
        "hypothesis": "Feature-first pricing drives higher plan upgrades",
        "status": "paused",
        "category": "Pricing",
        "conversions_a": 125, "visitors_a": 5210,
        "conversions_b": 120, "visitors_b": 5198,
        "baseline_rate": 0.024,
        "mde": 0.002,
        "created_at": (datetime.utcnow() - timedelta(days=14)).isoformat(),
        "owner_id": "user_001",
        "daily_visitors": 800,
        "baseline_revenue": 499.0,
    },
    {
        "id": "exp_004",
        "name": "Email Subject Line AI",
        "description": "AI-generated vs manual email subjects",
        "hypothesis": "AI-optimized subjects increase open rates by 30%",
        "status": "completed",
        "category": "Email",
        "conversions_a": 9100, "visitors_a": 50000,
        "conversions_b": 12350, "visitors_b": 50000,
        "baseline_rate": 0.182,
        "mde": 0.01,
        "created_at": (datetime.utcnow() - timedelta(days=21)).isoformat(),
        "owner_id": "user_001",
        "daily_visitors": 5000,
        "baseline_revenue": 45.0,
    }
]

# Pre-populate
for exp in SAMPLE_DATA:
    EXPERIMENTS_DB[exp["id"]] = exp

@router.get("/", response_model=List[dict])
async def list_experiments(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    offset: int = Query(0)
):
    """List all experiments with optional filters."""
    cache_key = f"experiments:list:{status}:{category}:{limit}:{offset}"
    cached = await cache_get(cache_key)
    if cached:
        return cached
    
    exps = list(EXPERIMENTS_DB.values())
    if status:
        exps = [e for e in exps if e["status"] == status]
    if category:
        exps = [e for e in exps if e.get("category") == category]
    
    result = exps[offset:offset+limit]
    await cache_set(cache_key, result, ttl=30)  # 30s cache
    return result

@router.post("/", status_code=201)
async def create_experiment(
    body: ExperimentCreate,
    background_tasks: BackgroundTasks
):
    """Create a new A/B experiment."""
    exp_id = f"exp_{uuid.uuid4().hex[:8]}"
    experiment = {
        "id": exp_id,
        "name": body.name,
        "description": body.description,
        "hypothesis": body.hypothesis,
        "status": "running",
        "category": body.category,
        "conversions_a": 0, "visitors_a": 0,
        "conversions_b": 0, "visitors_b": 0,
        "baseline_rate": body.baseline_rate,
        "mde": body.minimum_detectable_effect,
        "created_at": datetime.utcnow().isoformat(),
        "owner_id": "user_001",
        "daily_visitors": body.expected_daily_visitors,
        "baseline_revenue": body.baseline_revenue_per_conversion,
    }
    EXPERIMENTS_DB[exp_id] = experiment
    
    # Calculate required sample size in background
    background_tasks.add_task(
        compute_sample_size_bg,
        exp_id,
        body.baseline_rate,
        body.minimum_detectable_effect
    )
    
    logger.info(f"Experiment created: {exp_id} — {body.name}")
    return experiment

@router.get("/{experiment_id}")
async def get_experiment(experiment_id: str):
    """Get experiment with live ML decision."""
    exp = EXPERIMENTS_DB.get(experiment_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found")
    return exp

@router.get("/{experiment_id}/decision")
async def get_ml_decision(experiment_id: str):
    """
    Run Bayesian inference and return ML decision.
    This is the core ML endpoint.
    """
    exp = EXPERIMENTS_DB.get(experiment_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found")
    
    cache_key = f"decision:{experiment_id}:{exp['conversions_a']}:{exp['conversions_b']}"
    cached = await cache_get(cache_key)
    if cached:
        return cached
    
    result = bayesian_engine.compute(
        conversions_a=exp["conversions_a"],
        visitors_a=max(exp["visitors_a"], 1),
        conversions_b=exp["conversions_b"],
        visitors_b=max(exp["visitors_b"], 1),
        baseline_revenue=exp.get("baseline_revenue", 100.0),
        daily_visitors=exp.get("daily_visitors", 1000),
    )
    
    response = {
        "experiment_id": experiment_id,
        "experiment_name": exp["name"],
        "prob_a_wins": result.prob_a_wins,
        "prob_b_wins": result.prob_b_wins,
        "expected_uplift_pct": result.expected_uplift,
        "posterior_rate_a": result.posterior_mean_a,
        "posterior_rate_b": result.posterior_mean_b,
        "credible_interval_a": result.credible_interval_a,
        "credible_interval_b": result.credible_interval_b,
        "decision": result.decision,
        "decision_confidence": result.decision_confidence,
        "decision_reason": result.decision_reason,
        "roi_annual_estimate": result.roi_estimate,
        "daily_revenue_impact": result.revenue_impact,
        "expected_loss_a": result.expected_loss_a,
        "expected_loss_b": result.expected_loss_b,
        "model_version": result.model_version,
        "computed_at": datetime.utcnow().isoformat()
    }
    
    await cache_set(cache_key, response, ttl=60)
    return response

@router.post("/{experiment_id}/events")
async def record_event(experiment_id: str, event: EventRecord):
    """
    Record a conversion event for an experiment.
    Supports batch events for high-throughput integrations.
    """
    exp = EXPERIMENTS_DB.get(experiment_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found")
    
    if event.variant.upper() == "A":
        exp["visitors_a"] += 1
        if event.converted:
            exp["conversions_a"] += 1
    elif event.variant.upper() == "B":
        exp["visitors_b"] += 1
        if event.converted:
            exp["conversions_b"] += 1
    else:
        raise HTTPException(status_code=400, detail="Variant must be 'A' or 'B'")
    
    return {
        "recorded": True,
        "experiment_id": experiment_id,
        "variant": event.variant,
        "converted": event.converted,
        "current_totals": {
            "visitors_a": exp["visitors_a"],
            "visitors_b": exp["visitors_b"],
            "conversions_a": exp["conversions_a"],
            "conversions_b": exp["conversions_b"],
        }
    }

@router.patch("/{experiment_id}/status")
async def update_status(experiment_id: str, status: str):
    """Pause, resume, or complete an experiment."""
    exp = EXPERIMENTS_DB.get(experiment_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found")
    if status not in ["running", "paused", "completed"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    exp["status"] = status
    return {"updated": True, "new_status": status}

@router.delete("/{experiment_id}")
async def delete_experiment(experiment_id: str):
    """Delete an experiment."""
    if experiment_id not in EXPERIMENTS_DB:
        raise HTTPException(status_code=404, detail="Experiment not found")
    del EXPERIMENTS_DB[experiment_id]
    return {"deleted": True, "id": experiment_id}

@router.get("/{experiment_id}/sample-size")
async def required_sample_size(experiment_id: str):
    """Calculate required sample size for experiment."""
    exp = EXPERIMENTS_DB.get(experiment_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found")
    
    n = bayesian_engine.compute_required_sample_size(
        baseline_rate=exp.get("baseline_rate", 0.05),
        minimum_detectable_effect=exp.get("mde", 0.005)
    )
    return {
        "required_per_variant": n,
        "total_required": n * 2,
        "current_a": exp["visitors_a"],
        "current_b": exp["visitors_b"],
        "pct_complete": min(100, round(min(exp["visitors_a"], exp["visitors_b"]) / n * 100, 1))
    }

async def compute_sample_size_bg(exp_id: str, baseline_rate: float, mde: float):
    """Background task to compute and cache sample size."""
    n = bayesian_engine.compute_required_sample_size(baseline_rate, mde)
    await cache_set(f"sample_size:{exp_id}", n, ttl=3600)
    logger.info(f"Sample size computed for {exp_id}: {n} per variant")
