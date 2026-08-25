from pathlib import Path
import pandas as pd


# =========================================================
# PATHS
# =========================================================

BASE_DIR = Path(__file__).resolve().parents[2]

RAW_DIR = BASE_DIR / "production" / "data" / "raw"
OUT_DIR = BASE_DIR / "production" / "data" / "processed"

OUT_DIR.mkdir(parents=True, exist_ok=True)

DATASET_1 = RAW_DIR / "manganese_production_synthetic_3600_IBM_calibrated.csv"
DATASET_2 = RAW_DIR / "historical_context.csv"
DATASET_3 = RAW_DIR / "weather_daily_3500_records_2018_2025.csv"

OUTPUT = OUT_DIR / "training_dataset.csv"


# =========================================================
# LOAD DATASETS
# =========================================================

print("=" * 60)
print("LOADING DATASETS")
print("=" * 60)

df1 = pd.read_csv(DATASET_1)
df2 = pd.read_csv(DATASET_2)
df3 = pd.read_csv(DATASET_3)

print(f"Dataset 1 shape: {df1.shape}")
print(f"Dataset 2 shape: {df2.shape}")
print(f"Dataset 3 shape: {df3.shape}")


# =========================================================
# CLEAN COLUMN NAMES
# =========================================================

for df in [df1, df2, df3]:
    df.columns = (
        df.columns
        .str.strip()
        .str.lower()
        .str.replace(" ", "_")
    )


# =========================================================
# DATASET 1
# PRODUCTION DATA
# =========================================================

print("\n" + "=" * 60)
print("PREPARING DATASET 1")
print("=" * 60)

# Dataset 1 month values look like:
# 2018-04
# 2018-05
# etc.

df1["date"] = pd.to_datetime(
    df1["month"].astype(str) + "-01",
    errors="coerce"
)

df1["year"] = df1["date"].dt.year
df1["month_num"] = df1["date"].dt.month


# Convert state names into the mining regions
# used by the weather dataset.

state_to_region = {
    "MADHYA PRADESH": "Balaghat",
    "MAHARASHTRA": "Bhandara"
}

df1["state"] = (
    df1["state"]
    .astype(str)
    .str.strip()
    .str.upper()
)

df1["region"] = df1["state"].map(state_to_region)

print("\nDataset 1 regions:")
print(df1["region"].value_counts(dropna=False))


# Check for invalid dates
invalid_dates_1 = df1["date"].isna().sum()

if invalid_dates_1 > 0:
    print(
        f"WARNING: Dataset 1 contains "
        f"{invalid_dates_1} invalid dates."
    )


# =========================================================
# DATASET 3
# WEATHER DATA
# =========================================================

print("\n" + "=" * 60)
print("PREPARING DATASET 3 — WEATHER")
print("=" * 60)

df3["date"] = pd.to_datetime(
    df3["date"],
    errors="coerce"
)

df3["year"] = df3["date"].dt.year
df3["month_num"] = df3["date"].dt.month

df3["region"] = (
    df3["region"]
    .astype(str)
    .str.strip()
    .str.title()
)


# Convert daily weather into monthly features.

weather_monthly = (
    df3
    .groupby(
        ["region", "year", "month_num"],
        as_index=False
    )
    .agg(
        rainfall_mm_weather=(
            "precipitation_mm",
            "sum"
        ),
        avg_temperature_c_weather=(
            "temperature_mean_c",
            "mean"
        ),
        max_temperature_c=(
            "temperature_max_c",
            "mean"
        ),
        min_temperature_c=(
            "temperature_min_c",
            "mean"
        ),
        relative_humidity_pct=(
            "relative_humidity_pct",
            "mean"
        ),
        wind_speed_kmh=(
            "wind_speed_kmh",
            "mean"
        ),
        heavy_rain_days=(
            "heavy_rain_flag",
            "sum"
        )
    )
)

print(
    f"Monthly weather records: "
    f"{len(weather_monthly)}"
)


# =========================================================
# MERGE DATASET 1 + DATASET 3
# =========================================================

print("\n" + "=" * 60)
print("MERGING PRODUCTION + WEATHER")
print("=" * 60)

df = df1.merge(
    weather_monthly,
    on=["region", "year", "month_num"],
    how="left",
    validate="many_to_one"
)

print(
    f"After production + weather: "
    f"{df.shape}"
)


# =========================================================
# DATASET 2
# HISTORICAL / OPERATIONAL CONTEXT
# =========================================================

print("\n" + "=" * 60)
print("PREPARING DATASET 2 — HISTORICAL CONTEXT")
print("=" * 60)


# Dataset 2 date values look like:
#
# 2022-October
# 2021-February
# 2018-August
#
# Convert them into real dates.

df2["context_date"] = pd.to_datetime(
    df2["date"].astype(str),
    format="%Y-%B",
    errors="coerce"
)

df2["year"] = df2["context_date"].dt.year
df2["month_num"] = df2["context_date"].dt.month


# =========================================================
# IMPORTANT REGION FIX
# =========================================================
#
# Dataset 2 uses:
#
# Madhya Pradesh
# Maharashtra
#
# Dataset 1 / weather use:
#
# Balaghat
# Bhandara
#
# Therefore convert Dataset 2 state names to
# the same region names before merging.

df2["region"] = (
    df2["region"]
    .astype(str)
    .str.strip()
    .str.upper()
)

state_to_region_context = {
    "MADHYA PRADESH": "Balaghat",
    "MAHARASHTRA": "Bhandara"
}

df2["region"] = df2["region"].map(
    state_to_region_context
)


print("\nDataset 2 regions after normalization:")
print(df2["region"].value_counts(dropna=False))


# Check invalid dates

invalid_dates_2 = df2["context_date"].isna().sum()

if invalid_dates_2 > 0:
    print(
        f"WARNING: Dataset 2 contains "
        f"{invalid_dates_2} invalid dates."
    )


# =========================================================
# SELECT USEFUL DATASET 2 FEATURES
# =========================================================

context_columns = [
    "year",
    "month_num",
    "region",
    "production_baseline",
    "production_target",
    "equipment_availability",
    "equipment_downtime_hours",
    "blasting_delay_hours",
    "working_hours"
]

missing_context_columns = [
    column
    for column in context_columns
    if column not in df2.columns
]

if missing_context_columns:
    raise ValueError(
        "Dataset 2 is missing expected columns: "
        + str(missing_context_columns)
    )

context = df2[context_columns].copy()


# =========================================================
# AGGREGATE DATASET 2
# =========================================================
#
# Dataset 2 contains multiple mines/scenarios
# for the same region/month.
#
# We aggregate those values so that each
# region + year + month combination has
# exactly ONE historical-context record.
#
# This prevents accidental row multiplication.

context_monthly = (
    context
    .groupby(
        ["region", "year", "month_num"],
        as_index=False
    )
    .agg(
        historical_production_baseline=(
            "production_baseline",
            "mean"
        ),
        historical_production_target=(
            "production_target",
            "mean"
        ),
        historical_equipment_availability=(
            "equipment_availability",
            "mean"
        ),
        historical_downtime_hours=(
            "equipment_downtime_hours",
            "mean"
        ),
        historical_blasting_delay_hours=(
            "blasting_delay_hours",
            "mean"
        ),
        historical_working_hours=(
            "working_hours",
            "mean"
        )
    )
)

print(
    f"\nMonthly historical context records: "
    f"{len(context_monthly)}"
)


# =========================================================
# MERGE DATASET 2
# =========================================================

print("\n" + "=" * 60)
print("MERGING HISTORICAL CONTEXT")
print("=" * 60)

df = df.merge(
    context_monthly,
    on=["region", "year", "month_num"],
    how="left",
    validate="many_to_one"
)

print(
    f"After historical context: "
    f"{df.shape}"
)


# =========================================================
# TARGET CHECK
# =========================================================

TARGET = "actual_production_tonnes"

if TARGET not in df.columns:
    raise ValueError(
        f"Target column '{TARGET}' was not found "
        "in Dataset 1."
    )


# =========================================================
# DUPLICATE CHECK
# =========================================================

before = len(df)

df = df.drop_duplicates()

after = len(df)

print(
    f"\nDuplicate rows removed: "
    f"{before - after}"
)


# =========================================================
# SORT DATA
# =========================================================

df = df.sort_values(
    ["date", "region", "scenario_id"]
).reset_index(drop=True)


# =========================================================
# FINAL DATA QUALITY CHECKS
# =========================================================

print("\n" + "=" * 60)
print("FINAL DATA QUALITY CHECK")
print("=" * 60)

print(f"Final rows: {len(df)}")
print(f"Final columns: {len(df.columns)}")


# Check whether the important joins worked.

weather_columns = [
    "rainfall_mm_weather",
    "avg_temperature_c_weather",
    "max_temperature_c",
    "min_temperature_c",
    "relative_humidity_pct",
    "wind_speed_kmh",
    "heavy_rain_days"
]

context_columns_final = [
    "historical_production_baseline",
    "historical_production_target",
    "historical_equipment_availability",
    "historical_downtime_hours",
    "historical_blasting_delay_hours",
    "historical_working_hours"
]


print("\nWeather missing values:")
print(
    df[weather_columns]
    .isna()
    .sum()
)

print("\nHistorical-context missing values:")
print(
    df[context_columns_final]
    .isna()
    .sum()
)


# =========================================================
# SAVE
# =========================================================

df.to_csv(
    OUTPUT,
    index=False
)


# =========================================================
# FINAL REPORT
# =========================================================

print("\n" + "=" * 60)
print("TRAINING DATASET CREATED SUCCESSFULLY")
print("=" * 60)

print(f"Output file:")
print(OUTPUT)

print(f"\nRows: {len(df)}")
print(f"Columns: {len(df.columns)}")

print("\nFinal columns:")

for column in df.columns:
    print(f"  - {column}")


print("\nFirst 5 rows:")

print(
    df.head(5).to_string(index=False)
)


print("\nOverall missing values:")

print(
    df.isnull().sum()
)

print("\nDone.")