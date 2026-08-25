import os
import time
import requests
import numpy as np
import pandas as pd


# ==========================================
# PATHS
# ==========================================

INPUT_FILE = "outputs/background_points.csv"

OUTPUT_FILE = (
    "outputs/background_environment.csv"
)


# ==========================================
# NASA POWER SETTINGS
# ==========================================

BASE_URL = (
    "https://power.larc.nasa.gov/api/"
    "temporal/daily/point"
)

START_DATE = "20240101"
END_DATE = "20251231"

PARAMETERS = (
    "PRECTOTCORR,T2M"
)


# ==========================================
# LOAD BACKGROUND POINTS
# ==========================================

print("Loading background points...")

df = pd.read_csv(INPUT_FILE)

print(
    f"Total background points: "
    f"{len(df)}"
)


# ==========================================
# FUNCTION: GET NASA POWER DATA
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

        parameters = (
            data["properties"]["parameter"]
        )

        precipitation_values = list(
            parameters["PRECTOTCORR"].values()
        )

        temperature_values = list(
            parameters["T2M"].values()
        )


        # Remove invalid / missing values

        precipitation_values = [

            value

            for value in precipitation_values

            if value is not None
            and value != -999
        ]

        temperature_values = [

            value

            for value in temperature_values

            if value is not None
            and value != -999
        ]


        # Calculate averages

        avg_precipitation = np.mean(
            precipitation_values
        )

        avg_temperature = np.mean(
            temperature_values
        )


        return (
            avg_precipitation,
            avg_temperature
        )


    except Exception as error:

        print(
            f"ERROR for "
            f"({latitude}, {longitude}): "
            f"{error}"
        )

        return (
            np.nan,
            np.nan
        )


# ==========================================
# EXTRACT ENVIRONMENT FEATURES
# ==========================================

environment_records = []

print(
    "\nExtracting NASA POWER "
    "environmental features..."
)


for index, row in df.iterrows():

    background_id = row[
        "background_id"
    ]

    latitude = row[
        "latitude"
    ]

    longitude = row[
        "longitude"
    ]

    label = row[
        "label"
    ]


    # --------------------------------------
    # GET NASA POWER DATA
    # --------------------------------------

    (
        avg_precipitation,
        avg_temperature
    ) = get_environment_data(
        latitude,
        longitude
    )


    # --------------------------------------
    # SAVE RECORD
    # --------------------------------------

    environment_records.append({

        "background_id":
            background_id,

        "latitude":
            latitude,

        "longitude":
            longitude,

        "avg_precipitation_mm_day":
            avg_precipitation,

        "avg_temperature_c":
            avg_temperature,

        "label":
            label
    })


    # --------------------------------------
    # PROGRESS DISPLAY
    # --------------------------------------

    if (
        (index + 1) % 50 == 0
    ):

        print(
            f"Processed "
            f"{index + 1} / {len(df)} "
            f"points"
        )


    # --------------------------------------
    # SMALL DELAY
    # --------------------------------------

    time.sleep(0.1)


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
print("BACKGROUND ENVIRONMENT VALIDATION")
print("==============================")

print(
    f"Total records: "
    f"{len(environment_df)}"
)

print("\nMissing values:")

print(
    environment_df.isnull().sum()
)

print("\nDuplicate background IDs:")

print(
    environment_df[
        "background_id"
    ].duplicated().sum()
)


# ==========================================
# SAVE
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
    "\nBackground environmental extraction "
    "completed successfully!"
)

print(
    f"Saved to:\n{OUTPUT_FILE}"
)

print("\nFirst 5 records:")

print(
    environment_df.head()
)