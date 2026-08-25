import os
import numpy as np
import pandas as pd


# ==========================================
# PATHS
# ==========================================

INPUT_DATASET = "outputs/cleaned_dataset1.csv"

OUTPUT_FILE = "outputs/background_points.csv"


# ==========================================
# SETTINGS
# ==========================================

NUM_BACKGROUND_POINTS = 2000

# Minimum distance from a known manganese
# sample in approximate kilometers
MIN_DISTANCE_KM = 1.0

RANDOM_SEED = 42


# ==========================================
# LOAD KNOWN SAMPLES
# ==========================================

print("Loading known manganese samples...")

df = pd.read_csv(INPUT_DATASET)

known_coordinates = df[
    [
        "latitude",
        "longitude"
    ]
].dropna()

print(
    f"Known manganese samples: "
    f"{len(known_coordinates)}"
)


# ==========================================
# STUDY AREA
# ==========================================

min_lat = known_coordinates[
    "latitude"
].min()

max_lat = known_coordinates[
    "latitude"
].max()

min_lon = known_coordinates[
    "longitude"
].min()

max_lon = known_coordinates[
    "longitude"
].max()


# Add a small geographic buffer

BUFFER = 0.05

min_lat -= BUFFER
max_lat += BUFFER

min_lon -= BUFFER
max_lon += BUFFER


print("\nStudy area:")

print(
    f"Latitude: "
    f"{min_lat:.4f} → {max_lat:.4f}"
)

print(
    f"Longitude: "
    f"{min_lon:.4f} → {max_lon:.4f}"
)


# ==========================================
# HAVERSINE DISTANCE
# ==========================================

def haversine_distance_km(
    lat1,
    lon1,
    lat2,
    lon2
):

    earth_radius = 6371.0

    lat1 = np.radians(lat1)
    lat2 = np.radians(lat2)

    dlat = lat2 - lat1

    dlon = np.radians(
        lon2 - lon1
    )

    a = (
        np.sin(dlat / 2) ** 2
        +
        np.cos(lat1)
        * np.cos(lat2)
        * np.sin(dlon / 2) ** 2
    )

    c = 2 * np.arctan2(
        np.sqrt(a),
        np.sqrt(1 - a)
    )

    return earth_radius * c


# ==========================================
# GENERATE BACKGROUND POINTS
# ==========================================

print(
    "\nGenerating background points..."
)

rng = np.random.default_rng(
    RANDOM_SEED
)

background_points = []

attempts = 0

max_attempts = (
    NUM_BACKGROUND_POINTS * 100
)


while (
    len(background_points)
    < NUM_BACKGROUND_POINTS
    and attempts < max_attempts
):

    attempts += 1

    latitude = rng.uniform(
        min_lat,
        max_lat
    )

    longitude = rng.uniform(
        min_lon,
        max_lon
    )

    # Calculate distance to every known
    # manganese sample

    distances = haversine_distance_km(
        latitude,
        longitude,
        known_coordinates[
            "latitude"
        ].values,
        known_coordinates[
            "longitude"
        ].values
    )

    # Reject if too close to any known
    # manganese sample

    if np.min(distances) < MIN_DISTANCE_KM:
        continue

    background_points.append({
        "background_id":
            f"BG_{len(background_points) + 1:04d}",

        "latitude":
            latitude,

        "longitude":
            longitude,

        "label": 0
    })


# ==========================================
# CREATE DATAFRAME
# ==========================================

background_df = pd.DataFrame(
    background_points
)


# ==========================================
# VALIDATION
# ==========================================

print("\n==============================")
print("BACKGROUND POINT VALIDATION")
print("==============================")

print(
    f"Requested points: "
    f"{NUM_BACKGROUND_POINTS}"
)

print(
    f"Generated points: "
    f"{len(background_df)}"
)

print(
    f"Generation attempts: "
    f"{attempts}"
)

print(
    f"Minimum required distance: "
    f"{MIN_DISTANCE_KM} km"
)

print("\nMissing values:")

print(
    background_df.isnull().sum()
)

print("\nDuplicate coordinates:")

print(
    background_df[
        ["latitude", "longitude"]
    ].duplicated().sum()
)


# ==========================================
# SAVE
# ==========================================

os.makedirs(
    "outputs",
    exist_ok=True
)

background_df.to_csv(
    OUTPUT_FILE,
    index=False
)

print(
    "\nBackground points created "
    "successfully!"
)

print(
    f"Saved to:\n{OUTPUT_FILE}"
)

print("\nFirst 5 points:")

print(
    background_df.head()
)