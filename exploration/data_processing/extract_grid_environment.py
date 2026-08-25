import time
import requests
import pandas as pd


# ==========================================
# PATHS
# ==========================================

INPUT_FILE = (
    "outputs/prediction_grid.csv"
)

OUTPUT_FILE = (
    "outputs/prediction_grid_environment.csv"
)


# ==========================================
# NASA POWER SETTINGS
# ==========================================

START_DATE = "20240101"
END_DATE = "20251231"

BASE_URL = (
    "https://power.larc.nasa.gov"
    "/api/temporal/daily/point"
)


# ==========================================
# LOAD GRID
# ==========================================

print("Loading prediction grid...")

df = pd.read_csv(
    INPUT_FILE
)

print(
    f"Total grid points: {len(df)}"
)


# ==========================================
# FUNCTION: GET ENVIRONMENT DATA
# ==========================================

def get_environment_data(
    latitude,
    longitude
):

    params = {

        "parameters":
            "PRECTOTCORR,T2M",

        "community":
            "RE",

        "longitude":
            longitude,

        "latitude":
            latitude,

        "start":
            START_DATE,

        "end":
            END_DATE,

        "format":
            "JSON"

    }

    try:

        response = requests.get(
            BASE_URL,
            params=params,
            timeout=30
        )

        response.raise_for_status()

        data = response.json()

        parameters = data[
            "properties"
        ][
            "parameter"
        ]

        precipitation = list(
            parameters[
                "PRECTOTCORR"
            ].values()
        )

        temperature = list(
            parameters[
                "T2M"
            ].values()
        )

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
            f"\nERROR at "
            f"{latitude}, {longitude}: "
            f"{error}"
        )

        return (
            None,
            None
        )


# ==========================================
# EXTRACT ENVIRONMENT FEATURES
# ==========================================

environment_records = []


print(
    "\nExtracting environmental features..."
)


for index, row in df.iterrows():

    grid_id = row["grid_id"]

    latitude = row["latitude"]

    longitude = row["longitude"]


    precipitation, temperature = (
        get_environment_data(
            latitude,
            longitude
        )
    )


    environment_records.append({

        "grid_id":
            grid_id,

        "latitude":
            latitude,

        "longitude":
            longitude,

        "avg_precipitation_mm_day":
            precipitation,

        "avg_temperature_c":
            temperature

    })


    # Progress indicator

    if (
        (index + 1) % 50 == 0
    ):

        print(
            f"Processed "
            f"{index + 1} / "
            f"{len(df)}"
        )


    # Small delay to avoid
    # overwhelming the API

    time.sleep(0.05)


# ==========================================
# CREATE DATAFRAME
# ==========================================

environment_df = pd.DataFrame(
    environment_records
)


# ==========================================
# VALIDATION
# ==========================================

print(
    "\n=============================="
)

print(
    "GRID ENVIRONMENT VALIDATION"
)

print(
    "=============================="
)


print(
    f"\nTotal records: "
    f"{len(environment_df)}"
)


print(
    "\nMissing values:"
)

print(
    environment_df
    .isnull()
    .sum()
)


print(
    "\nDuplicate grid IDs:"
)

print(
    environment_df[
        "grid_id"
    ]
    .duplicated()
    .sum()
)


# ==========================================
# SAVE
# ==========================================

environment_df.to_csv(
    OUTPUT_FILE,
    index=False
)


print(
    "\nGrid environmental extraction "
    "completed successfully!"
)

print(
    f"Saved to:\n"
    f"{OUTPUT_FILE}"
)


print(
    "\nFirst 5 records:"
)

print(
    environment_df.head()
)