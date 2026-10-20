# Forecasting Benin’s Real GDP Using a VAR Model

## Background

This project aims to model and forecast the short-term trajectory (over a 5-year horizon) of Benin’s real Gross Domestic Product (GDP).

The approach relies on a Vector AutoRegressive (VAR) econometric model applied to the growth rates of three key variables:

* **Real GDP** (in constant 2015 dollars)
* **Investment** (Gross Fixed Capital Formation)
* **Trade balance**

Using real GDP makes it possible to neutralize the effects of inflation and focus on tangible economic growth. ## Objectives

* Build a robust model to predict real GDP growth
* Highlight the role of investments and the external sector in Benin's economic dynamics
* Provide an interactive application for visualization and exploration using Streamlit

## Project Architecture

### 1. Model Training and Serialization (`train_and_serialize_model.py`)

* Data loading and preparation (source: World Bank)
* Transformation into growth rates to ensure stationarity
* Estimation of a VAR (Vector Autoregression) model with optimal lag selection via the AIC criterion
* Residual diagnostics:
* Durbin-Watson (autocorrelation)
* Shapiro-Wilk (normality)
* White test (homoscedasticity)
* Serialization of the model and diagnostics into a `growth_model_bundle.pkl` file

### 2. Streamlit Application (`agg_predictor_app.py`)

* **Home Page**: Project overview, theoretical foundations, and methodology
* **Descriptive Analysis**:
* Exploration of macroeconomic data (GDP, investment, trade balance)
* Interactive visualizations
* **Econometric Analysis**:
* 5-year real GDP forecasts
* 95% confidence interval
​​ * Visualization of projections
* Model diagnostics

## Installation

### Prerequisites

* Python 3.9+
* pip or conda

### Dependencies

Install the necessary libraries:

```bash
pip install -r requirements.txt
```

The `requirements.txt` file should include:

```
pandas
numpy
statsmodels
scipy
joblib
matplotlib
streamlit
```

## Usage

### 1. Train the Model

Run the training script to generate the bundle:

```bash
python train_and_serialize_model.py
```

This creates the file `growth_model_bundle.pkl`.

### 2. Launch the Streamlit application

```bash
streamlit run agg_predictor_app.py
```

Access the application at `http://localhost:8501`

## Repository Structure

```
│── donnees_benin.csv              # Raw macroeconomic data
│── train_and_serialize_model.py   # VAR model training script + diagnostics
│── agg_predictor_app.py           # Streamlit application
│── growth_model_bundle.pkl        # Serialized bundle (model + data + diagnostics)
│── requirements.txt               # Python dependencies
│── README.md                      # Project documentation
```

## Project Limitations

* VAR forecasts are reliable in the short term (2–3 years)
* The model cannot anticipate unforeseen external shocks (crises, economic policy shifts, pandemics)
* The trade balance is expressed in current dollars and then converted into a growth rate, which may introduce additional volatility

## References

* World Bank – World Development Indicators: [Databank](https://databank.worldbank.org/source/world-development-indicators)
* Hamilton, J. D. (1994). *Time Series Analysis*. Princeton University Press
* Lütkepohl, H. (2005). *New Introduction to Multiple Time Series Analysis*. Springer
