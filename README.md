# Forecasting Benin’s Real GDP Using a VAR Model

## Background

This project models and forecasts the short-to-medium-term trajectory of Benin’s real Gross Domestic Product (GDP) using a Vector AutoRegressive (VAR) econometric model applied to the annual growth rates of three key macroeconomic variables (1993–2024):

* **Real GDP** (constant 2015 USD)
* **Investment** (Gross Fixed Capital Formation, constant 2015 USD)
* **Trade balance** (current USD)

Using real GDP neutralizes inflation effects and focuses on tangible economic output growth.

## Architecture

### 1. Model Training & Serialization (`train_and_serialize_model.py`)
* Loads World Bank data from `donnees_benin.csv`
* Transforms series into annual growth rates to ensure stationarity
* Estimates a VAR model with optimal lag selection via AIC (`k_ar = 1`)
* Computes residual diagnostics: Durbin-Watson (autocorrelation), Shapiro-Wilk (normality), and White test (homoscedasticity)
* Serializes the model, datasets, and diagnostics into `growth_model_bundle.pkl`

### 2. FastAPI Backend (`backend/`)
* `backend/model_service.py`: Wraps `growth_model_bundle.pkl` to serve overview KPIs, historical data, dynamic multi-horizon forecasts (`1–10` years, `90% / 95% / 99%` confidence intervals), and step-by-step VAR shock simulations.
* `backend/main.py`: Exposes REST endpoints (`/api/overview`, `/api/data`, `/api/forecast`, `/api/simulate`, `/api/diagnostics`) and serves the built React frontend when `frontend/dist` is present.

### 3. React + Vite Frontend (`frontend/`)
* Bilingual UI (**French** default / **English** toggle) with **Light / Dark** theme support
* **Overview & Methodology**: Live KPIs and 5-step econometric modeling pipeline
* **Descriptive Analysis**: Interactive Recharts time-series (Levels vs. Growth Rates) and searchable data table
* **Forecast & Simulation**: Adjustable forecast horizon (1–10 years), confidence level selector, interactive What-If shock simulator (Investment & Trade Balance growth shocks), and residual diagnostics

## Running Locally

### Prerequisites
* Python 3.10+
* Node.js 18+

### 1. Backend Setup
```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn backend.main:app --reload --port 8000
```

### 2. Frontend Setup
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to FastAPI on port `8000`).

### Production Single-Server Mode
Build the frontend once (`cd frontend && npm run build`) and run FastAPI alone:
```bash
.venv/bin/uvicorn backend.main:app --port 8000
```
Then open `http://localhost:8000`.

## Repository Structure

```
├── donnees_benin.csv              # Raw macroeconomic data (1993–2024)
├── train_and_serialize_model.py   # VAR model training + diagnostics script
├── growth_model_bundle.pkl        # Serialized model, data & diagnostics
├── backend/
│   ├── main.py                    # FastAPI application & SPA static serving
│   └── model_service.py           # VAR forecasting & shock simulation logic
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/                       # React components, i18n, Recharts UI
├── requirements.txt               # Python backend dependencies
└── README.md
```
