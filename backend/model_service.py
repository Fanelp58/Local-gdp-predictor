from __future__ import annotations

from pathlib import Path
from typing import Any
import joblib
import numpy as np
import pandas as pd

ROOT_DIR = Path(__file__).resolve().parent.parent
BUNDLE_PATH = ROOT_DIR / "growth_model_bundle.pkl"


class VARModelService:
    """Service layer wrapping the serialized VAR econometric model and Benin macro data."""

    def __init__(self, bundle_path: Path = BUNDLE_PATH) -> None:
        if not bundle_path.exists():
            raise FileNotFoundError(
                f"Model bundle not found at '{bundle_path}'. Run train_and_serialize_model.py first."
            )
        bundle = joblib.load(bundle_path)
        self.model_fit = bundle["model_fit"]
        self.df_growth: pd.DataFrame = bundle["df_growth"]
        self.df_full: pd.DataFrame = bundle["df_full"]
        self.diagnostics: dict[str, Any] = bundle["diagnostics"]

    @staticmethod
    def _reconstruct_levels(growth_rates: np.ndarray | list[float], last_level: float) -> list[float]:
        levels: list[float] = []
        current = float(last_level)
        for rate in growth_rates:
            current *= 1.0 + float(rate) / 100.0
            levels.append(current)
        return levels

    def get_overview(self) -> dict[str, Any]:
        last_year = int(self.df_full.index[-1])
        first_year = int(self.df_full.index[0])
        return {
            "start_year": first_year,
            "end_year": last_year,
            "n_observations": int(len(self.df_full)),
            "n_growth_observations": int(len(self.df_growth)),
            "k_ar": int(self.model_fit.k_ar),
            "aic": float(self.model_fit.aic),
            "bic": float(self.model_fit.bic),
            "latest_gdp": float(self.df_full["PIB"].iloc[-1]),
            "latest_gdp_growth": float(self.df_growth["Croissance_PIB"].iloc[-1]),
            "latest_investment": float(self.df_full["Investissement"].iloc[-1]),
            "latest_investment_growth": float(self.df_growth["Croissance_Investissement"].iloc[-1]),
            "latest_trade_balance": float(self.df_full["Balance commerciale"].iloc[-1]),
            "latest_trade_balance_growth": float(self.df_growth["Croissance_Balance_Comm"].iloc[-1]),
        }

    def get_historical_data(self) -> list[dict[str, Any]]:
        merged = self.df_full.join(self.df_growth, how="left")
        records: list[dict[str, Any]] = []
        for year, row in merged.iterrows():
            records.append(
                {
                    "year": int(year),
                    "gdp": float(row["PIB"]),
                    "investment": float(row["Investissement"]),
                    "trade_balance": float(row["Balance commerciale"]),
                    "gdp_growth": None if pd.isna(row["Croissance_PIB"]) else float(row["Croissance_PIB"]),
                    "investment_growth": None
                    if pd.isna(row["Croissance_Investissement"])
                    else float(row["Croissance_Investissement"]),
                    "trade_balance_growth": None
                    if pd.isna(row["Croissance_Balance_Comm"])
                    else float(row["Croissance_Balance_Comm"]),
                }
            )
        return records

    def get_forecast(self, horizon: int = 5, confidence: float = 0.95) -> dict[str, Any]:
        alpha = round(1.0 - confidence, 4)
        k_ar = int(self.model_fit.k_ar)
        last_lags = self.df_growth.values[-k_ar:]
        point_fc, lower_fc, upper_fc = self.model_fit.forecast_interval(
            last_lags, steps=horizon, alpha=alpha
        )

        cols = list(self.df_growth.columns)
        idx_gdp = cols.index("Croissance_PIB")
        idx_inv = cols.index("Croissance_Investissement")
        idx_tb = cols.index("Croissance_Balance_Comm")

        last_gdp_level = float(self.df_full["PIB"].iloc[-1])
        last_year = int(self.df_full.index[-1])

        gdp_levels = self._reconstruct_levels(point_fc[:, idx_gdp], last_gdp_level)
        gdp_lower = self._reconstruct_levels(lower_fc[:, idx_gdp], last_gdp_level)
        gdp_upper = self._reconstruct_levels(upper_fc[:, idx_gdp], last_gdp_level)

        forecast_rows: list[dict[str, Any]] = []
        for step in range(horizon):
            forecast_rows.append(
                {
                    "year": last_year + 1 + step,
                    "gdp_predicted": gdp_levels[step],
                    "gdp_lower": gdp_lower[step],
                    "gdp_upper": gdp_upper[step],
                    "gdp_growth": float(point_fc[step, idx_gdp]),
                    "gdp_growth_lower": float(lower_fc[step, idx_gdp]),
                    "gdp_growth_upper": float(upper_fc[step, idx_gdp]),
                    "investment_growth": float(point_fc[step, idx_inv]),
                    "trade_balance_growth": float(point_fc[step, idx_tb]),
                }
            )

        return {
            "horizon": horizon,
            "confidence": confidence,
            "last_historical_year": last_year,
            "last_historical_gdp": last_gdp_level,
            "forecast": forecast_rows,
        }

    def simulate_shock(
        self,
        horizon: int = 5,
        confidence: float = 0.95,
        investment_shock_pp: float = 0.0,
        trade_balance_shock_pp: float = 0.0,
        shock_duration: int = 1,
    ) -> dict[str, Any]:
        baseline = self.get_forecast(horizon=horizon, confidence=confidence)
        cols = list(self.df_growth.columns)
        idx_gdp = cols.index("Croissance_PIB")
        idx_inv = cols.index("Croissance_Investissement")
        idx_tb = cols.index("Croissance_Balance_Comm")

        k_ar = int(self.model_fit.k_ar)
        intercept = np.asarray(self.model_fit.intercept, dtype=float)
        coefs = np.asarray(self.model_fit.coefs, dtype=float)  # shape: (k_ar, n_vars, n_vars)

        history = [row.copy() for row in self.df_growth.values[-k_ar:]]
        sim_growth: list[np.ndarray] = []

        for step in range(horizon):
            y_next = intercept.copy()
            for lag in range(k_ar):
                y_next += coefs[lag] @ history[-1 - lag]

            if step < shock_duration:
                y_next[idx_inv] += investment_shock_pp
                y_next[idx_tb] += trade_balance_shock_pp

            history.append(y_next)
            sim_growth.append(y_next)

        sim_matrix = np.vstack(sim_growth)
        last_gdp_level = float(self.df_full["PIB"].iloc[-1])
        sim_gdp_levels = self._reconstruct_levels(sim_matrix[:, idx_gdp], last_gdp_level)

        rows: list[dict[str, Any]] = []
        for step, base_row in enumerate(baseline["forecast"]):
            sim_gdp = sim_gdp_levels[step]
            base_gdp = base_row["gdp_predicted"]
            delta_abs = sim_gdp - base_gdp
            delta_pct = (delta_abs / base_gdp) * 100.0 if base_gdp else 0.0
            rows.append(
                {
                    "year": base_row["year"],
                    "baseline_gdp": base_gdp,
                    "baseline_lower": base_row["gdp_lower"],
                    "baseline_upper": base_row["gdp_upper"],
                    "baseline_gdp_growth": base_row["gdp_growth"],
                    "simulated_gdp": sim_gdp,
                    "simulated_gdp_growth": float(sim_matrix[step, idx_gdp]),
                    "simulated_investment_growth": float(sim_matrix[step, idx_inv]),
                    "simulated_trade_balance_growth": float(sim_matrix[step, idx_tb]),
                    "delta_gdp_abs": delta_abs,
                    "delta_gdp_pct": delta_pct,
                }
            )

        return {
            "horizon": horizon,
            "confidence": confidence,
            "investment_shock_pp": investment_shock_pp,
            "trade_balance_shock_pp": trade_balance_shock_pp,
            "shock_duration": shock_duration,
            "simulation": rows,
        }

    def get_diagnostics(self) -> dict[str, Any]:
        dw = {k: float(v) for k, v in self.diagnostics["durbin_watson"].items()}
        sw = {k: float(v) for k, v in self.diagnostics["shapiro_wilk"].items()}
        white_raw = self.diagnostics.get("white_test")
        white_p = None if white_raw is None else float(white_raw)

        return {
            "k_ar": int(self.model_fit.k_ar),
            "nobs": int(self.model_fit.nobs),
            "aic": float(self.model_fit.aic),
            "bic": float(self.model_fit.bic),
            "hqic": float(self.model_fit.hqic),
            "fpe": float(self.model_fit.fpe),
            "durbin_watson": dw,
            "shapiro_wilk": sw,
            "white_test_p_value": white_p,
        }
