"""Analytics router"""
from fastapi import APIRouter
from datetime import datetime, timedelta
import random

router = APIRouter()

@router.get("/overview")
async def analytics_overview():
    return {
        "total_experiments": 24,
        "running_experiments": 4,
        "total_conversions": 47820,
        "avg_uplift_pct": 18.4,
        "total_revenue_impact": 2400000,
        "ml_decisions_made": 127,
        "ml_accuracy": 0.914,
        "time_saved_pct": 43
    }

@router.get("/time-series")
async def time_series(days: int = 30):
    base = datetime.utcnow() - timedelta(days=days)
    data = []
    rate_a, rate_b = 5.0, 5.0
    for i in range(days):
        rate_a += random.uniform(-0.05, 0.08)
        rate_b += random.uniform(-0.02, 0.15)
        data.append({
            "date": (base + timedelta(days=i)).strftime("%Y-%m-%d"),
            "rate_a": round(max(3.0, rate_a), 3),
            "rate_b": round(max(3.0, rate_b), 3),
            "visitors": random.randint(1800, 2400)
        })
    return data

@router.get("/funnel")
async def funnel():
    return [
        {"stage": "Impressions", "count": 120000, "rate": 1.0},
        {"stage": "Clicks", "count": 38400, "rate": 0.32},
        {"stage": "Page Views", "count": 22000, "rate": 0.183},
        {"stage": "Add to Cart", "count": 8800, "rate": 0.073},
        {"stage": "Checkout", "count": 3520, "rate": 0.029},
        {"stage": "Converted", "count": 1760, "rate": 0.0147},
    ]

@router.get("/export")
async def export_report():
    return {
        "export_url": "/api/v1/analytics/download/report_2025.csv",
        "format": "csv",
        "generated_at": datetime.utcnow().isoformat()
    }
