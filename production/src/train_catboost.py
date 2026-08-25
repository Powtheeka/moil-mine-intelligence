import os
import json
import joblib
import numpy as np
import pandas as pd

from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


# ============================================================
# PATHS
# ============================================================

PROJECT_ROOT = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "..")
)

DATA_PATH = os.path.join(
    PROJECT_ROOT,
    "production",
    "data",
    "processed",
    "training_dataset.csv"
)

MODEL_DIR = os.path.join(
    PROJECT_ROOT,
    "production",
    "models"
)

OUTPUT_DIR = os.path.join(
    PROJECT_ROOT,
    "production",
    "outputs"
)

os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

MODEL_PATH = os.path.join(
    MODEL_DIR,
    "production_forecast_model.pkl"
)

METRICS_PATH = os.path.join(
    OUTPUT_DIR,
    "model_metrics.json"
)

PREDICTIONS_PATH = os.path.join(
    OUTPUT_DIR,
    "test_predictions.csv"
)


# ============================================================
# TARGET
# ============================================================

TARGET = "actual_production_tonnes"


# ============================================================
# FEATURES
# ============================================================
#
# These are the conditions available BEFORE production occurs.
#
# We deliberately DO NOT use:
#
# actual_production_tonnes  -> target
# shortfall_tonnes          -> calculated from actual
# shortfall_pct             -> calculated from actual
# risk_level                -> derived from shortfall
# scenario_id               -> identifier only
# source_anchor             -> metadata
# data_type                 -> metadata
#
# ============================================================

FEATURES = [
    # Time
    "year",
    "month_num",

    # Location
    "state",
    "mineral",
    "region",

    # Production baseline
    "baseline_annual_production_tonnes",
    "baseline_monthly_production_tonnes",

    # Weather
    "rainfall_mm",
    "avg_temperature_c",
    "max_temperature_c",
    "min_temperature_c",
    "relative_humidity_pct",
    "wind_speed_kmh",
    "heavy_rain_days",

    # Equipment / operations
    "equipment_availability_pct",
    "downtime_hours",
    "blasting_delay_hours",

    # Production target
    "production_target_tonnes",

    # Historical context
    "historical_production_baseline",
    "historical_production_target",
    "historical_equipment_availability",
    "historical_downtime_hours",
    "historical_blasting_delay_hours",
    "historical_working_hours",

    # Scenario
    "scenario_type",
]


CATEGORICAL_FEATURES = [
    "state",
    "mineral",
    "region",
    "scenario_type",
]


# ============================================================
# LOAD DATA
# ============================================================

print("=" * 70)
print("LOADING TRAINING DATA")
print("=" * 70)

print(f"\nFile:")
print(DATA_PATH)

df = pd.read_csv(DATA_PATH)

print(f"\nDataset shape: {df.shape}")


# ============================================================
# CHECK COLUMNS
# ============================================================

required_columns = FEATURES + [TARGET]

missing_columns = [
    column
    for column in required_columns
    if column not in df.columns
]

if missing_columns:

    print("\nERROR — Missing columns:")

    for column in missing_columns:
        print(f"  - {column}")

    raise SystemExit(1)


print("\nAll required columns found.")


# ============================================================
# DATE
# ============================================================

df["date"] = pd.to_datetime(df["date"])

df = df.sort_values("date").reset_index(drop=True)


print("\nDate range:")
print(
    f"{df['date'].min().strftime('%Y-%m-%d')}"
    f" → "
    f"{df['date'].max().strftime('%Y-%m-%d')}"
)


# ============================================================
# REMOVE MISSING VALUES
# ============================================================

before = len(df)

df = df.dropna(
    subset=required_columns
).copy()

after = len(df)

print("\nMissing-value cleaning:")
print(f"Rows before: {before}")
print(f"Rows after : {after}")
print(f"Removed    : {before - after}")


# ============================================================
# CHRONOLOGICAL SPLIT
# ============================================================
#
# IMPORTANT:
#
# We do NOT randomly split the rows.
#
# Your dataset contains multiple scenarios for the same month.
# Random splitting could put scenarios from the same month
# into both training and testing.
#
# Instead:
#
# Earlier months -> training
# Later months   -> testing
#
# ============================================================

print("\n" + "=" * 70)
print("CHRONOLOGICAL TRAIN / TEST SPLIT")
print("=" * 70)

unique_dates = sorted(
    df["date"].drop_duplicates()
)

split_index = int(
    len(unique_dates) * 0.80
)

train_dates = unique_dates[:split_index]
test_dates = unique_dates[split_index:]

train_df = df[
    df["date"].isin(train_dates)
].copy()

test_df = df[
    df["date"].isin(test_dates)
].copy()

print(f"\nTotal months : {len(unique_dates)}")
print(f"Train months : {len(train_dates)}")
print(f"Test months  : {len(test_dates)}")

print(
    "\nTraining period:"
    f" {train_df['date'].min().strftime('%Y-%m-%d')}"
    f" → "
    f"{train_df['date'].max().strftime('%Y-%m-%d')}"
)

print(
    "Testing period :"
    f" {test_df['date'].min().strftime('%Y-%m-%d')}"
    f" → "
    f"{test_df['date'].max().strftime('%Y-%m-%d')}"
)

print(f"\nTraining rows: {len(train_df)}")
print(f"Testing rows : {len(test_df)}")


# ============================================================
# CREATE X / y
# ============================================================

X_train = train_df[FEATURES].copy()
y_train = train_df[TARGET].copy()

X_test = test_df[FEATURES].copy()
y_test = test_df[TARGET].copy()


# ============================================================
# CATBOOST CATEGORICAL INDICES
# ============================================================

categorical_indices = [
    FEATURES.index(column)
    for column in CATEGORICAL_FEATURES
]


# ============================================================
# TRAIN MODEL
# ============================================================

print("\n" + "=" * 70)
print("TRAINING CATBOOST")
print("=" * 70)

model = CatBoostRegressor(
    iterations=600,
    depth=7,
    learning_rate=0.05,
    loss_function="RMSE",
    eval_metric="RMSE",
    random_seed=42,
    verbose=100
)

model.fit(
    X_train,
    y_train,
    cat_features=categorical_indices,
    eval_set=(X_test, y_test),
    use_best_model=True
)


# ============================================================
# PREDICTIONS
# ============================================================

print("\n" + "=" * 70)
print("EVALUATING MODEL")
print("=" * 70)

predictions = model.predict(X_test)

mae = mean_absolute_error(
    y_test,
    predictions
)

rmse = np.sqrt(
    mean_squared_error(
        y_test,
        predictions
    )
)

r2 = r2_score(
    y_test,
    predictions
)

print(f"\nMAE  : {mae:,.2f} tonnes")
print(f"RMSE : {rmse:,.2f} tonnes")
print(f"R²   : {r2:.4f}")


# ============================================================
# SAVE MODEL
# ============================================================

joblib.dump(
    model,
    MODEL_PATH
)

print("\nModel saved:")
print(MODEL_PATH)


# ============================================================
# SAVE TEST PREDICTIONS
# ============================================================

prediction_output = test_df[
    [
        "date",
        "region",
        "scenario_type",
        "production_target_tonnes",
        TARGET
    ]
].copy()

prediction_output[
    "predicted_production_tonnes"
] = predictions

prediction_output[
    "prediction_error_tonnes"
] = (
    prediction_output[TARGET]
    -
    prediction_output[
        "predicted_production_tonnes"
    ]
)

prediction_output[
    "predicted_shortfall_tonnes"
] = (
    prediction_output[
        "production_target_tonnes"
    ]
    -
    prediction_output[
        "predicted_production_tonnes"
    ]
)

prediction_output[
    "predicted_shortfall_pct"
] = (
    prediction_output[
        "predicted_shortfall_tonnes"
    ]
    /
    prediction_output[
        "production_target_tonnes"
    ]
    * 100
)

prediction_output.to_csv(
    PREDICTIONS_PATH,
    index=False
)

print("\nTest predictions saved:")
print(PREDICTIONS_PATH)


# ============================================================
# SAVE METRICS
# ============================================================

metrics = {
    "model": "CatBoostRegressor",
    "target": TARGET,
    "training_rows": int(len(train_df)),
    "testing_rows": int(len(test_df)),
    "training_start": train_df[
        "date"
    ].min().strftime("%Y-%m-%d"),
    "training_end": train_df[
        "date"
    ].max().strftime("%Y-%m-%d"),
    "testing_start": test_df[
        "date"
    ].min().strftime("%Y-%m-%d"),
    "testing_end": test_df[
        "date"
    ].max().strftime("%Y-%m-%d"),
    "mae_tonnes": round(float(mae), 2),
    "rmse_tonnes": round(float(rmse), 2),
    "r2": round(float(r2), 4)
}

with open(
    METRICS_PATH,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        metrics,
        file,
        indent=2
    )

print("\nMetrics saved:")
print(METRICS_PATH)


# ============================================================
# FEATURE IMPORTANCE
# ============================================================

print("\n" + "=" * 70)
print("FEATURE IMPORTANCE")
print("=" * 70)

importance = model.get_feature_importance()

feature_importance = pd.DataFrame(
    {
        "feature": FEATURES,
        "importance": importance
    }
).sort_values(
    "importance",
    ascending=False
)

print(
    feature_importance.to_string(
        index=False
    )
)


# ============================================================
# FINAL
# ============================================================

print("\n" + "=" * 70)
print("CATBOOST TRAINING COMPLETE")
print("=" * 70)

print("\nCreated:")

print(
    f"  Model      : {MODEL_PATH}"
)

print(
    f"  Predictions: {PREDICTIONS_PATH}"
)

print(
    f"  Metrics    : {METRICS_PATH}"
)

print("\nNext step:")
print("Generate the production forecast line graph.")