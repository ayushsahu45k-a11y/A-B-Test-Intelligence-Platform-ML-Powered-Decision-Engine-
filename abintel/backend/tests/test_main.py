"""
ABIntel Test Suite
Tests for Bayesian ML engine, API endpoints, and decision logic
"""
import pytest
from fastapi.testclient import TestClient
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from ml_engine.bayesian_engine import BayesianDecisionEngine, Decision

# ─── ML Engine Tests ──────────────────────────────────────────

class TestBayesianEngine:
    def setup_method(self):
        self.engine = BayesianDecisionEngine()

    def test_clear_winner_recommends_scale(self):
        """Variant B with 98% probability should trigger scale_variant_b"""
        result = self.engine.compute(
            conversions_a=100,  visitors_a=10000,
            conversions_b=150,  visitors_b=10000,
        )
        assert result.prob_b_wins > 0.90
        assert result.decision == Decision.SCALE_VARIANT_B

    def test_clear_loser_recommends_stop(self):
        """Variant B much worse than A should trigger stop_test"""
        result = self.engine.compute(
            conversions_a=200,  visitors_a=5000,
            conversions_b=50,   visitors_b=5000,
        )
        assert result.prob_b_wins < 0.10
        assert result.decision == Decision.STOP_TEST

    def test_insufficient_data(self):
        """Less than MIN_SAMPLES should return insufficient_data"""
        result = self.engine.compute(
            conversions_a=5, visitors_a=50,
            conversions_b=7, visitors_b=50,
        )
        assert result.decision == Decision.INSUFFICIENT_DATA

    def test_probabilities_sum_to_one(self):
        result = self.engine.compute(
            conversions_a=500, visitors_a=10000,
            conversions_b=520, visitors_b=10000,
        )
        assert abs(result.prob_a_wins + result.prob_b_wins - 1.0) < 0.001

    def test_positive_uplift_when_b_better(self):
        result = self.engine.compute(
            conversions_a=500, visitors_a=10000,
            conversions_b=650, visitors_b=10000,
        )
        assert result.expected_uplift > 0

    def test_negative_uplift_when_b_worse(self):
        result = self.engine.compute(
            conversions_a=500, visitors_a=10000,
            conversions_b=350, visitors_b=10000,
        )
        assert result.expected_uplift < 0

    def test_credible_intervals_ordered(self):
        result = self.engine.compute(
            conversions_a=500, visitors_a=10000,
            conversions_b=600, visitors_b=10000,
        )
        assert result.credible_interval_a[0] < result.credible_interval_a[1]
        assert result.credible_interval_b[0] < result.credible_interval_b[1]

    def test_roi_positive_when_b_wins(self):
        result = self.engine.compute(
            conversions_a=500, visitors_a=10000,
            conversions_b=700, visitors_b=10000,
            baseline_revenue=100.0,
            daily_visitors=1000,
        )
        assert result.roi_estimate > 0

    def test_sample_size_calculation(self):
        # MDE of 20% relative (0.01 absolute on 5% base) is realistic
        n = self.engine.compute_required_sample_size(
            baseline_rate=0.05,
            minimum_detectable_effect=0.20,  # 20% relative lift detectable
        )
        assert n > 100
        assert n < 1_000_000

    def test_drift_detection_stable(self):
        rates = [0.05, 0.051, 0.049, 0.05, 0.052, 0.048, 0.05]
        result = self.engine.detect_drift(rates, historical_mean=0.05)
        assert result["drift_detected"] == False
        assert result["drift_score"] < 0.10

    def test_drift_detection_alert(self):
        rates = [0.05] * 6 + [0.08]  # Sudden spike
        result = self.engine.detect_drift(rates, historical_mean=0.05)
        assert result["drift_score"] > 0


# ─── API Endpoint Tests ───────────────────────────────────────

@pytest.fixture
def client():
    from main import app
    return TestClient(app)


class TestHealthEndpoint:
    def test_health_check(self, client):
        resp = client.get("/api/v1/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "healthy"
        assert "version" in data


class TestExperimentsAPI:
    def test_list_experiments(self, client):
        resp = client.get("/api/v1/experiments/")
        assert resp.status_code == 200
        data = resp.json()
        assert isinstance(data, list)
        assert len(data) >= 4  # Pre-populated sample data

    def test_get_experiment(self, client):
        resp = client.get("/api/v1/experiments/exp_001")
        assert resp.status_code == 200
        data = resp.json()
        assert data["id"] == "exp_001"
        assert "conversions_a" in data

    def test_get_nonexistent_experiment(self, client):
        resp = client.get("/api/v1/experiments/exp_does_not_exist")
        assert resp.status_code == 404

    def test_create_experiment(self, client):
        payload = {
            "name": "Test Button Color",
            "description": "Red vs blue button",
            "hypothesis": "Red button increases urgency and improves conversion by 10%",
            "category": "UI/UX",
            "baseline_rate": 0.05,
            "minimum_detectable_effect": 0.005,
            "expected_daily_visitors": 1000,
            "baseline_revenue_per_conversion": 50.0,
        }
        resp = client.post("/api/v1/experiments/", json=payload)
        assert resp.status_code == 201
        data = resp.json()
        assert data["name"] == payload["name"]
        assert data["status"] == "running"
        assert "id" in data

    def test_create_experiment_invalid(self, client):
        """Missing required fields should return 422"""
        resp = client.post("/api/v1/experiments/", json={"name": "x"})
        assert resp.status_code == 422

    def test_get_ml_decision(self, client):
        resp = client.get("/api/v1/experiments/exp_001/decision")
        assert resp.status_code == 200
        data = resp.json()
        assert "prob_b_wins" in data
        assert "decision" in data
        assert "decision_reason" in data
        assert "roi_annual_estimate" in data
        assert 0 <= data["prob_b_wins"] <= 1
        assert 0 <= data["prob_a_wins"] <= 1

    def test_record_event(self, client):
        payload = {"variant": "B", "converted": True, "user_id": "test_user"}
        resp = client.post("/api/v1/experiments/exp_001/events", json=payload)
        assert resp.status_code == 200
        data = resp.json()
        assert data["recorded"] == True

    def test_record_invalid_variant(self, client):
        resp = client.post("/api/v1/experiments/exp_001/events",
                          json={"variant": "C", "converted": True})
        assert resp.status_code == 422

    def test_sample_size(self, client):
        resp = client.get("/api/v1/experiments/exp_001/sample-size")
        assert resp.status_code == 200
        data = resp.json()
        assert "required_per_variant" in data
        assert data["required_per_variant"] > 0


class TestMLAPI:
    def test_predict_endpoint(self, client):
        resp = client.post("/api/v1/ml/predict", json={
            "conversions_a": 500, "visitors_a": 10000,
            "conversions_b": 650, "visitors_b": 10000,
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "prob_b_wins" in data
        assert "decision" in data

    def test_model_info(self, client):
        resp = client.get("/api/v1/ml/model-info")
        assert resp.status_code == 200
        data = resp.json()
        assert "accuracy" in data
        assert "drift_score" in data


class TestAnalyticsAPI:
    def test_overview(self, client):
        resp = client.get("/api/v1/analytics/overview")
        assert resp.status_code == 200
        data = resp.json()
        assert "total_experiments" in data
        assert "avg_uplift_pct" in data

    def test_time_series(self, client):
        resp = client.get("/api/v1/analytics/time-series?days=7")
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 7
        assert "rate_a" in data[0]
        assert "rate_b" in data[0]
