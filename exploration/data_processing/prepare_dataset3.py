import os
import time
import requests
import pandas as pd


# ==========================================
# PATHS
# ==========================================

INPUT_DATASET = "outputs/cleaned_dataset1.csv"
OUTPUT_FILE = "outputs/dataset3_environment.csv"


# ==========================================
# NASA POWER SETTINGS
# ==========================================

START_DATE = "20240101"
END_DATE = "20251231"

PARAMETERS = "PRECTOTCORR,T2M"

BASE_URL = (
    "https://power.larc.nasa.gov/api/"
    "temporal/daily/point"
)


# ==========================================
# LOAD SAMPLE LOCATIONS
# ==========================================

print("Loading Dataset 1...")

df = pd.read_csv(INPUT_DATASET)

print(f"Total samples: {len(df)}")

required_columns = [
    "sample_id",
    "latitude",
    "longitude"
]

missing_columns = [
    column
    for column in required_columns
    if column not in df.columns
]

if missing_columns:
    raise ValueError(
        f"Missing columns: {missing_columns}"
    )


# ==========================================
# FETCH NASA POWER DATA
# ==========================================

def get_environment_data(
    latitude,
    longitude
):

    params = {
        "parameters": PARAMETERS,
        "community": "RE",
        "longitude": longitude,
        "latitude": latitude,
        "start": START_DATE,
        "end": END_DATE,
        "format": "JSON"
    }

    try:

        response = requests.get(
            BASE_URL,
            params=params,
            timeout=30
        )

        response.raise_for_status()

        data = response.json()

        parameter_data = (
            data["properties"]["parameter"]
        )

        precipitation = list(
            parameter_data[
                "PRECTOTCORR"
            ].values()
        )

        temperature = list(
            parameter_data[
                "T2M"
            ].values()
        )

        # Remove NASA missing-value marker

        precipitation = [
            value
            for value in precipitation
            if value != -999
        ]

        temperature = [
            value
            for value in temperature
            if value != -999
        ]

        if (
            len(precipitation) == 0
            or len(temperature) == 0
        ):
            return None, None

        avg_precipitation = (
            sum(precipitation)
            / len(precipitation)
        )

        avg_temperature = (
            sum(temperature)
            / len(temperature)
        )

        return (
            avg_precipitation,
            avg_temperature
        )

    except Exception as error:

        print(
            f"Error for "
            f"({latitude}, {longitude}): "
            f"{error}"
        )

        return None, None


# ==========================================
# PROCESS ALL LOCATIONS
# ==========================================

environment_records = []

print(
    "\nFetching NASA POWER "
    "environmental data..."
)


for index, row in df.iterrows():

    sample_id = row["sample_id"]

    latitude = row["latitude"]

    longitude = row["longitude"]

    print(
        f"Processing "
        f"{index + 1}/{len(df)}: "
        f"{sample_id}"
    )

    avg_precipitation, avg_temperature = (
        get_environment_data(
            latitude,
            longitude
        )
    )

    environment_records.append({

        "sample_id": sample_id,

        "latitude": latitude,

        "longitude": longitude,

        "avg_precipitation_mm_day":
            avg_precipitation,

        "avg_temperature_c":
            avg_temperature

    })

    # Small delay to avoid excessive requests

    time.sleep(0.2)


# ==========================================
# CREATE DATAFRAME
# ==========================================

environment_df = pd.DataFrame(
    environment_records
)


# ==========================================
# VALIDATION
# ==========================================

print("\n==============================")
print("DATASET 3 VALIDATION")
print("==============================")

print(
    f"Total records: "
    f"{len(environment_df)}"
)

print("\nMissing values:")

print(
    environment_df.isnull().sum()
)

duplicate_ids = environment_df[
    "sample_id"
].duplicated().sum()

print(
    f"\nDuplicate sample IDs: "
    f"{duplicate_ids}"
)


# ==========================================
# SAVE DATASET
# ==========================================

os.makedirs(
    "outputs",
    exist_ok=True
)

environment_df.to_csv(
    OUTPUT_FILE,
    index=False
)

print(
    "\nDataset 3 created successfully!"
)

print(
    f"Saved to:\n{OUTPUT_FILE}"
)

print("\nFirst 5 records:")

print(
    environment_df.head()
)


# ==========================================
# FEATURE STATISTICS
# ==========================================

print("\n==============================")
print("ENVIRONMENT FEATURE STATISTICS")
print("==============================")

print(
    environment_df[
        [
            "avg_precipitation_mm_day",
            "avg_temperature_c"
        ]
    ].describe()
)