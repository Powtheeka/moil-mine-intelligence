import os
import joblib
import pandas as pd

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel


# ============================================================
# PATHS
# ============================================================

PROJECT_ROOT = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

MODEL_PATH = os.path.join(
    PROJECT_ROOT,
    "production",
    "models",
    "production_forecast_model.pkl"
)


# ============================================================
# LOAD MODEL
# ============================================================

if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(
        f"Model not found: {MODEL_PATH}"
    )

model = joblib.load(MODEL_PATH)


# ============================================================
# FASTAPI
# ============================================================

app = FastAPI(
    title="MOIL Production Forecast API",
    description="Production forecasting module for manganese mining.",
    version="1.0.0"
)


# ============================================================
# REQUEST MODEL
# ============================================================

class ProductionRequest(BaseModel):

    region: str
    date: str

    production_target_tonnes: float

    rainfall_mm: float
    avg_temperature_c: float
    max_temperature_c: float
    min_temperature_c: float
    relative_humidity_pct: float
    wind_speed_kmh: float
    heavy_rain_days: float

    equipment_availability_pct: float
    downtime_hours: float
    blasting_delay_hours: float

    scenario_type: str = "NORMAL"


# ============================================================
# REGION INFORMATION
# ============================================================

REGION_INFO = {

    "Balaghat": {
        "state": "MADHYA PRADESH",
        "mineral": "Manganese Ore",
        "baseline_annual_production_tonnes": 944207
    },

    "Bhandara": {
        "state": "MAHARASHTRA",
        "mineral": "Manganese Ore",
        "baseline_annual_production_tonnes": 944207
    }
}


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/")
def root():

    return {
        "message": "MOIL Production Forecast API is running",
        "model": "CatBoostRegressor",
        "status": "ready"
    }


# ============================================================
# PREDICTION ENDPOINT
# ============================================================

@app.post("/production/predict")
def predict_production(request: ProductionRequest):

    # --------------------------------------------------------
    # Validate region
    # --------------------------------------------------------

    if request.region not in REGION_INFO:

        raise HTTPException(
            status_code=400,
            detail=(
                f"Unsupported region '{request.region}'. "
                f"Use: {list(REGION_INFO.keys())}"
            )
        )

    region_info = REGION_INFO[request.region]


    # --------------------------------------------------------
    # Parse date
    # --------------------------------------------------------

    try:

        date = pd.to_datetime(request.date)

    except Exception:

        raise HTTPException(
            status_code=400,
            detail="Invalid date. Use YYYY-MM-DD."
        )


    year = date.year
    month_num = date.month


    # --------------------------------------------------------
    # Calculate monthly baseline
    # --------------------------------------------------------

    annual_baseline = (
        region_info[
            "baseline_annual_production_tonnes"
        ]
    )

    monthly_baseline = annual_baseline / 12


    # --------------------------------------------------------
    # Historical context
    #
    # For this first API test we use the current operational
    # values as the historical context values.
    #
    # Later these will come from the historical database.
    # --------------------------------------------------------

    historical_production_baseline = monthly_baseline

    historical_production_target = (
        request.production_target_tonnes
    )

    historical_equipment_availability = (
        request.equipment_availability_pct / 100
    )

    historical_downtime_hours = (
        request.downtime_hours
    )

    historical_blasting_delay_hours = (
        request.blasting_delay_hours
    )

    historical_working_hours = 208.0


    # --------------------------------------------------------
    # Build model input
    # --------------------------------------------------------

    input_data = pd.DataFrame([{

        "year": year,

        "month_num": month_num,

        "state": region_info["state"],

        "mineral": region_info["mineral"],

        "region": request.region,

        "baseline_annual_production_tonnes":
            annual_baseline,

        "baseline_monthly_production_tonnes":
            monthly_baseline,

        "rainfall_mm":
            request.rainfall_mm,

        "avg_temperature_c":
            request.avg_temperature_c,

        "max_temperature_c":
            request.max_temperature_c,

        "min_temperature_c":
            request.min_temperature_c,

        "relative_humidity_pct":
            request.relative_humidity_pct,

        "wind_speed_kmh":
            request.wind_speed_kmh,

        "heavy_rain_days":
            request.heavy_rain_days,

        "equipment_availability_pct":
            request.equipment_availability_pct,

        "downtime_hours":
            request.downtime_hours,

        "blasting_delay_hours":
            request.blasting_delay_hours,

        "production_target_tonnes":
            request.production_target_tonnes,

        "historical_production_baseline":
            historical_production_baseline,

        "historical_production_target":
            historical_production_target,

        "historical_equipment_availability":
            historical_equipment_availability,

        "historical_downtime_hours":
            historical_downtime_hours,

        "historical_blasting_delay_hours":
            historical_blasting_delay_hours,

        "historical_working_hours":
            historical_working_hours,

        "scenario_type":
            request.scenario_type
    }])


    # --------------------------------------------------------
    # Prediction
    # --------------------------------------------------------

    try:

        predicted_production = float(
            model.predict(input_data)[0]
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Model prediction failed: {str(e)}"
        )


    # --------------------------------------------------------
    # Shortfall
    # --------------------------------------------------------

    shortfall = (
        request.production_target_tonnes
        -
        predicted_production
    )

    shortfall_percent = (
        shortfall
        /
        request.production_target_tonnes
        *
        100
    )


    # --------------------------------------------------------
    # Risk
    # --------------------------------------------------------

    if shortfall_percent <= 5:

        risk_level = "LOW"

    elif shortfall_percent <= 10:

        risk_level = "MEDIUM"

    else:

        risk_level = "HIGH"


    # --------------------------------------------------------
    # Response
    # --------------------------------------------------------

    return {

        "region": request.region,

        "date": request.date,

        "predicted_production_tonnes":
            round(predicted_production, 2),

        "production_target_tonnes":
            round(
                request.production_target_tonnes,
                2
            ),

        "shortfall_tonnes":
            round(shortfall, 2),

        "shortfall_percent":
            round(shortfall_percent, 2),

        "risk_level":
            risk_level
    }