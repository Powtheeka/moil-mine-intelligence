import numpy as np
import pandas as pd


# ==========================================
# INPUT / OUTPUT
# ==========================================

INPUT_FILE = (
    "outputs/prospectivity_dataset.csv"
)

OUTPUT_FILE = (
    "outputs/prediction_grid.csv"
)


# ==========================================
# LOAD STUDY AREA
# ==========================================

print("Loading prospectivity dataset...")

df = pd.read_csv(
    INPUT_FILE
)


# ==========================================
# STUDY AREA BOUNDS
# ==========================================

lat_min = df["latitude"].min()
lat_max = df["latitude"].max()

lon_min = df["longitude"].min()
lon_max = df["longitude"].max()


print("\n==============================")
print("STUDY AREA")
print("==============================")

print(
    f"Latitude: "
    f"{lat_min:.4f} → {lat_max:.4f}"
)

print(
    f"Longitude: "
    f"{lon_min:.4f} → {lon_max:.4f}"
)


# ==========================================
# CREATE PREDICTION GRID
# ==========================================

# Approximately 1 km spacing.
# 0.01 degrees is roughly 1.1 km.

GRID_SPACING = 0.01


latitudes = np.arange(
    lat_min,
    lat_max,
    GRID_SPACING
)

longitudes = np.arange(
    lon_min,
    lon_max,
    GRID_SPACING
)


grid_records = []


print(
    "\nGenerating prediction grid..."
)


grid_id = 1


for latitude in latitudes:

    for longitude in longitudes:

        grid_records.append({

            "grid_id":
                f"GRID_{grid_id:05d}",

            "latitude":
                latitude,

            "longitude":
                longitude

        })

        grid_id += 1


grid_df = pd.DataFrame(
    grid_records
)


# ==========================================
# SAVE
# ==========================================

grid_df.to_csv(
    OUTPUT_FILE,
    index=False
)


print(
    "\n=============================="
)

print(
    "PREDICTION GRID CREATED"
)

print(
    "=============================="
)


print(
    f"Total grid points: "
    f"{len(grid_df)}"
)


print(
    f"\nSaved to:\n"
    f"{OUTPUT_FILE}"
)


print(
    "\nFirst 5 grid points:"
)

print(
    grid_df.head()
)