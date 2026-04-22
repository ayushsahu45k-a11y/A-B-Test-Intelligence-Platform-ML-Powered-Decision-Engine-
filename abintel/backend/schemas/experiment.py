"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, Field, validator
from typing import Optional, Tuple
from enum import Enum
from datetime import datetime

class ExperimentStatus(str, Enum):
    RUNNING = "running"
    PAUSED = "paused"
    COMPLETED = "completed"

class ExperimentCreate(BaseModel):
    name: str = Field(..., min_length=3, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    hypothesis: str = Field(..., min_length=10)
    category: str = Field(..., examples=["UI/UX", "Pricing", "Checkout", "Email", "Onboarding"])
    baseline_rate: float = Field(..., ge=0.001, le=1.0, description="Current conversion rate (0.0-1.0)")
    minimum_detectable_effect: float = Field(0.005, ge=0.001, le=1.0)
    expected_daily_visitors: int = Field(1000, ge=10)
    baseline_revenue_per_conversion: float = Field(100.0, ge=0)

    class Config:
        json_schema_extra = {
            "example": {
                "name": "Homepage CTA Button Color",
                "description": "Test green vs blue button",
                "hypothesis": "Green CTA will increase conversions by 15%",
                "category": "UI/UX",
                "baseline_rate": 0.052,
                "minimum_detectable_effect": 0.005,
                "expected_daily_visitors": 2000,
                "baseline_revenue_per_conversion": 85.0
            }
        }

class ExperimentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[ExperimentStatus] = None

class ExperimentResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    status: ExperimentStatus
    category: str
    conversions_a: int
    visitors_a: int
    conversions_b: int
    visitors_b: int
    created_at: datetime

class EventRecord(BaseModel):
    variant: str = Field(..., pattern="^[ABab]$")
    converted: bool
    user_id: Optional[str] = None
    session_id: Optional[str] = None
    metadata: Optional[dict] = None

    class Config:
        json_schema_extra = {
            "example": {
                "variant": "B",
                "converted": True,
                "user_id": "usr_abc123",
                "metadata": {"device": "mobile", "country": "US"}
            }
        }

class DecisionResponse(BaseModel):
    experiment_id: str
    prob_a_wins: float
    prob_b_wins: float
    expected_uplift_pct: float
    decision: str
    decision_confidence: float
    decision_reason: str
    roi_annual_estimate: float
    model_version: str

class StatsResponse(BaseModel):
    experiment_id: str
    conversion_rate_a: float
    conversion_rate_b: float
    relative_uplift: float
    credible_interval_a: Tuple[float, float]
    credible_interval_b: Tuple[float, float]
    prob_b_wins: float
    sample_size_a: int
    sample_size_b: int
