"""
Bayesian A/B Test Decision Engine
Core ML layer — production-grade implementation
"""
import numpy as np
from scipy import stats
from typing import Tuple, Dict, Any, Optional
import logging
from dataclasses import dataclass
from enum import Enum

logger = logging.getLogger(__name__)

class Decision(str, Enum):
    SCALE_VARIANT_B = "scale_variant_b"
    STOP_TEST = "stop_test"
    CONTINUE = "continue"
    INSUFFICIENT_DATA = "insufficient_data"

@dataclass
class BayesianResult:
    prob_a_wins: float
    prob_b_wins: float
    expected_uplift: float
    expected_loss_a: float
    expected_loss_b: float
    credible_interval_a: Tuple[float, float]
    credible_interval_b: Tuple[float, float]
    posterior_mean_a: float
    posterior_mean_b: float
    decision: Decision
    decision_confidence: float
    decision_reason: str
    roi_estimate: float
    revenue_impact: float
    sample_size_reached: bool
    model_version: str = "bayesian-v3.2.1"

class BayesianDecisionEngine:
    """
    Bayesian Beta-Binomial conjugate model for A/B test decisions.
    Uses Thompson Sampling for probability estimation and
    Expected Loss criterion for early stopping decisions.
    """
    
    # Decision thresholds (configurable per business context)
    PROB_THRESHOLD_SCALE = 0.95      # P(B>A) to recommend scaling
    PROB_THRESHOLD_STOP_LOSING = 0.05 # P(B>A) to recommend stopping
    EXPECTED_LOSS_THRESHOLD = 0.001   # Expected loss tolerance
    MIN_SAMPLES_PER_VARIANT = 100     # Minimum before any decision
    ROPE_WIDTH = 0.001               # Region of Practical Equivalence
    
    def __init__(self, prior_alpha: float = 1.0, prior_beta: float = 1.0):
        """
        Args:
            prior_alpha: Beta distribution alpha prior (successes)
            prior_beta: Beta distribution beta prior (failures)
        """
        self.prior_alpha = prior_alpha
        self.prior_beta = prior_beta
    
    def compute(
        self,
        conversions_a: int,
        visitors_a: int,
        conversions_b: int,
        visitors_b: int,
        baseline_revenue: float = 100.0,
        daily_visitors: int = 1000,
    ) -> BayesianResult:
        """
        Run full Bayesian analysis and produce ML decision.
        
        Args:
            conversions_a: Number of conversions in control
            visitors_a: Total visitors in control
            conversions_b: Number of conversions in variant
            visitors_b: Total visitors in variant
            baseline_revenue: Average revenue per conversion ($)
            daily_visitors: Daily visitor count for ROI projection
        """
        # Posterior parameters (Beta-Binomial conjugate update)
        alpha_a = self.prior_alpha + conversions_a
        beta_a = self.prior_beta + (visitors_a - conversions_a)
        alpha_b = self.prior_alpha + conversions_b
        beta_b = self.prior_beta + (visitors_b - conversions_b)
        
        # Posterior means (point estimates)
        mean_a = alpha_a / (alpha_a + beta_a)
        mean_b = alpha_b / (alpha_b + beta_b)
        
        # Monte Carlo simulation for P(B > A)
        n_samples = 50_000
        samples_a = np.random.beta(alpha_a, beta_a, n_samples)
        samples_b = np.random.beta(alpha_b, beta_b, n_samples)
        
        prob_b_wins = float(np.mean(samples_b > samples_a))
        prob_a_wins = 1.0 - prob_b_wins
        
        # Expected uplift
        expected_uplift = (mean_b - mean_a) / mean_a if mean_a > 0 else 0.0
        
        # Expected loss calculation (decision-theoretic stopping criterion)
        loss_a = np.mean(np.maximum(samples_b - samples_a, 0))
        loss_b = np.mean(np.maximum(samples_a - samples_b, 0))
        
        # 95% Credible intervals
        ci_a = (float(np.percentile(samples_a, 2.5)), float(np.percentile(samples_a, 97.5)))
        ci_b = (float(np.percentile(samples_b, 2.5)), float(np.percentile(samples_b, 97.5)))
        
        # ROPE analysis — practical significance
        in_rope = float(np.mean(np.abs(samples_b - samples_a) < self.ROPE_WIDTH))
        
        # Minimum sample check
        min_samples = min(visitors_a, visitors_b)
        sufficient_data = min_samples >= self.MIN_SAMPLES_PER_VARIANT
        
        # ROI estimation
        uplift_conversions_daily = (mean_b - mean_a) * daily_visitors
        daily_revenue_impact = uplift_conversions_daily * baseline_revenue
        annual_revenue_impact = daily_revenue_impact * 365
        
        # Decision logic
        decision, confidence, reason = self._make_decision(
            prob_b_wins=prob_b_wins,
            prob_a_wins=prob_a_wins,
            loss_a=float(loss_a),
            loss_b=float(loss_b),
            expected_uplift=expected_uplift,
            in_rope=in_rope,
            sufficient_data=sufficient_data,
            min_samples=min_samples
        )
        
        return BayesianResult(
            prob_a_wins=round(prob_a_wins, 4),
            prob_b_wins=round(prob_b_wins, 4),
            expected_uplift=round(expected_uplift * 100, 2),
            expected_loss_a=round(float(loss_a), 6),
            expected_loss_b=round(float(loss_b), 6),
            credible_interval_a=(round(ci_a[0]*100, 2), round(ci_a[1]*100, 2)),
            credible_interval_b=(round(ci_b[0]*100, 2), round(ci_b[1]*100, 2)),
            posterior_mean_a=round(mean_a * 100, 3),
            posterior_mean_b=round(mean_b * 100, 3),
            decision=decision,
            decision_confidence=round(confidence, 3),
            decision_reason=reason,
            roi_estimate=round(annual_revenue_impact, 0),
            revenue_impact=round(daily_revenue_impact, 0),
            sample_size_reached=sufficient_data
        )
    
    def _make_decision(
        self,
        prob_b_wins: float,
        prob_a_wins: float,
        loss_a: float,
        loss_b: float,
        expected_uplift: float,
        in_rope: float,
        sufficient_data: bool,
        min_samples: int
    ) -> Tuple[Decision, float, str]:
        """
        Decision logic based on Expected Loss + Probability thresholds.
        Returns: (decision, confidence_score, human_readable_reason)
        """
        if not sufficient_data:
            return (
                Decision.INSUFFICIENT_DATA,
                0.1,
                f"Only {min_samples} samples collected. Need at least {self.MIN_SAMPLES_PER_VARIANT} per variant before making decisions."
            )
        
        # Strong winner — scale immediately
        if prob_b_wins >= self.PROB_THRESHOLD_SCALE and loss_b < self.EXPECTED_LOSS_THRESHOLD:
            confidence = prob_b_wins
            return (
                Decision.SCALE_VARIANT_B,
                confidence,
                f"Variant B wins with {prob_b_wins*100:.1f}% probability. "
                f"Expected uplift of {expected_uplift*100:.1f}%. "
                f"Expected loss near zero ({loss_b:.5f}). Scale to 100% of traffic."
            )
        
        # Clear loser — stop and re-hypothesis
        if prob_b_wins <= self.PROB_THRESHOLD_STOP_LOSING:
            confidence = prob_a_wins
            return (
                Decision.STOP_TEST,
                confidence,
                f"Variant B is losing. P(A wins)={prob_a_wins*100:.1f}%. "
                f"Stop test, revert to control, and revise hypothesis."
            )
        
        # Practically equivalent — stop (no business value)
        if in_rope > 0.85:
            return (
                Decision.STOP_TEST,
                0.75,
                f"Variants are practically equivalent (ROPE={in_rope*100:.0f}%). "
                f"No meaningful business difference. Consider new hypothesis."
            )
        
        # Trending positive — continue collecting data
        if prob_b_wins >= 0.7:
            days_to_significance = max(1, int((self.PROB_THRESHOLD_SCALE - prob_b_wins) / 0.01))
            return (
                Decision.CONTINUE,
                prob_b_wins,
                f"Variant B trending positive ({prob_b_wins*100:.1f}%). "
                f"Continue for approximately {days_to_significance} more days. "
                f"Current uplift: {expected_uplift*100:.1f}%."
            )
        
        # Inconclusive — continue
        return (
            Decision.CONTINUE,
            0.5,
            f"Results inconclusive. P(B wins)={prob_b_wins*100:.1f}%. "
            f"Continue collecting data for statistical power."
        )
    
    def compute_required_sample_size(
        self,
        baseline_rate: float,
        minimum_detectable_effect: float,
        alpha: float = 0.05,
        power: float = 0.80
    ) -> int:
        """
        Calculate required sample size per variant using power analysis.
        Uses z-test approximation for proportions.
        """
        z_alpha = stats.norm.ppf(1 - alpha / 2)
        z_beta = stats.norm.ppf(power)
        
        p1 = baseline_rate
        p2 = baseline_rate * (1 + minimum_detectable_effect)
        p_bar = (p1 + p2) / 2
        
        n = (
            (z_alpha * np.sqrt(2 * p_bar * (1 - p_bar)) +
             z_beta * np.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2
        ) / (p2 - p1) ** 2
        
        return int(np.ceil(n))
    
    def detect_drift(self, recent_rates: list, historical_mean: float) -> Dict[str, Any]:
        """
        Simple drift detection using KL divergence proxy.
        Flags if recent conversion behavior deviates from expected.
        """
        if len(recent_rates) < 7:
            return {"drift_detected": False, "drift_score": 0.0, "status": "insufficient_history"}
        
        recent_mean = np.mean(recent_rates[-7:])
        drift_score = abs(recent_mean - historical_mean) / (historical_mean + 1e-8)
        drift_detected = drift_score > 0.10
        
        return {
            "drift_detected": drift_detected,
            "drift_score": round(float(drift_score), 4),
            "recent_mean": round(float(recent_mean), 4),
            "historical_mean": round(float(historical_mean), 4),
            "status": "drift_alert" if drift_detected else "stable",
            "recommendation": "Investigate data pipeline or user behavior shift." if drift_detected else "Normal."
        }


# Singleton engine
engine = BayesianDecisionEngine()
