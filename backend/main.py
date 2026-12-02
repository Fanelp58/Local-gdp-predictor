from __future__ import annotations

from pathlib import Path
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .model_service import VARModelService

app = FastAPI(
    title="Benin Real GDP VAR Predictor API",
    description="Econometric VAR API for forecasting and simulating Benin's Real GDP.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

service = VARModelService()


class SimulationRequest(BaseModel):
    horizon: int = Field(default=5, ge=1, le=10)
    confidence: float = Field(default=0.95)
    investment_shock_pp: float = Field(default=0.0, ge=-50.0, le=50.0)
    trade_balance_shock_pp: float = Field(default=0.0, ge=-100.0, le=100.0)
    shock_duration: int = Field(default=1, ge=1, le=10)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/overview")
def overview():
    return service.get_overview()


@app.get("/api/data")
def historical_data():
    return {"data": service.get_historical_data()}


@app.get("/api/forecast")
def forecast(
    horizon: int = Query(default=5, ge=1, le=10),
    confidence: float = Query(default=0.95),
):
    if confidence not in (0.90, 0.95, 0.99):
        raise HTTPException(status_code=400, detail="confidence must be 0.90, 0.95, or 0.99")
    return service.get_forecast(horizon=horizon, confidence=confidence)


@app.post("/api/simulate")
def simulate(req: SimulationRequest):
    if req.confidence not in (0.90, 0.95, 0.99):
        raise HTTPException(status_code=400, detail="confidence must be 0.90, 0.95, or 0.99")
    return service.simulate_shock(
        horizon=req.horizon,
        confidence=req.confidence,
        investment_shock_pp=req.investment_shock_pp,
        trade_balance_shock_pp=req.trade_balance_shock_pp,
        shock_duration=min(req.shock_duration, req.horizon),
    )


@app.get("/api/diagnostics")
def diagnostics():
    return service.get_diagnostics()


# Serve built React frontend in production if frontend/dist exists
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        target = FRONTEND_DIST / full_path
        if full_path and target.exists() and target.is_file():
            return FileResponse(target)
        return FileResponse(FRONTEND_DIST / "index.html")
