import os
import glob
import numpy as np
import pandas as pd
import rasterio


# ==========================================
# PATHS
# ==========================================

INPUT_DATASET = "outputs/cleaned_dataset1.csv"
DEM_FOLDER = "data/raw/dem"
OUTPUT_FILE = "outputs/dataset2_terrain.csv"


# ==========================================
# LOAD DATASET 1 COORDINATES
# ==========================================

print("Loading Dataset 1...")

df = pd.read_csv(INPUT_DATASET)

print(f"Total Dataset 1 samples: {len(df)}")

required_columns = [
    "sample_id",
    "latitude",
    "longitude"
]

missing_columns = [
    column for column in required_columns
    if column not in df.columns
]

if missing_columns:
    raise ValueError(
        f"Missing required columns: {missing_columns}"
    )

print("Dataset 1 coordinates loaded successfully.")


# ==========================================
# FIND DEM FILES
# ==========================================

dem_files = sorted(
    glob.glob(
        os.path.join(DEM_FOLDER, "*.tif")
    )
)

print(f"\nDEM files found: {len(dem_files)}")

if len(dem_files) == 0:
    raise FileNotFoundError(
        f"No .tif files found in: {DEM_FOLDER}"
    )

for file in dem_files:
    print(" -", os.path.basename(file))


# ==========================================
# FUNCTION: FIND CORRECT DEM TILE
# ==========================================

def get_dem_for_point(latitude, longitude):

    for dem_path in dem_files:

        dataset = rasterio.open(dem_path)

        bounds = dataset.bounds

        if (
            bounds.left <= longitude <= bounds.right
            and
            bounds.bottom <= latitude <= bounds.top
        ):
            return dem_path

    return None


# ==========================================
# EXTRACT TERRAIN FEATURES
# ==========================================

terrain_records = []

print("\nExtracting terrain features...")


for index, row in df.iterrows():

    sample_id = row["sample_id"]
    latitude = row["latitude"]
    longitude = row["longitude"]

    dem_path = get_dem_for_point(
        latitude,
        longitude
    )

    if dem_path is None:

        print(
            f"WARNING: No DEM found for "
            f"{sample_id} "
            f"({latitude}, {longitude})"
        )

        terrain_records.append({
            "sample_id": sample_id,
            "latitude": latitude,
            "longitude": longitude,
            "elevation_m": np.nan,
            "slope_degrees": np.nan,
            "aspect_degrees": np.nan,
            "terrain_ruggedness": np.nan,
            "dem_source": None
        })

        continue


    with rasterio.open(dem_path) as src:

        # Convert longitude/latitude
        # to DEM pixel row and column

        row_index, col_index = src.index(
            longitude,
            latitude
        )

        elevation = src.read(
            1,
            window=(
                (
                    max(row_index - 1, 0),
                    min(row_index + 2, src.height)
                ),
                (
                    max(col_index - 1, 0),
                    min(col_index + 2, src.width)
                )
            )
        )

        # Center pixel elevation

        center_row = min(
            1,
            elevation.shape[0] - 1
        )

        center_col = min(
            1,
            elevation.shape[1] - 1
        )

        elevation_value = elevation[
            center_row,
            center_col
        ]

        # Replace DEM NoData with NaN

        if src.nodata is not None:

            elevation = elevation.astype(float)

            elevation[
                elevation == src.nodata
            ] = np.nan

            if elevation_value == src.nodata:
                elevation_value = np.nan


                # ==========================================
        # CALCULATE SLOPE AND ASPECT
        # ==========================================

        if (
            elevation.shape[0] >= 2
            and elevation.shape[1] >= 2
            and not np.all(np.isnan(elevation))
        ):

            # Convert DEM resolution from degrees
            # to approximate meters

            latitude_rad = np.radians(latitude)

            meters_per_degree_lat = (
                111132.92
                - 559.82 * np.cos(2 * latitude_rad)
                + 1.175 * np.cos(4 * latitude_rad)
            )

            meters_per_degree_lon = (
                111412.84 * np.cos(latitude_rad)
                - 93.5 * np.cos(3 * latitude_rad)
            )

            # Pixel spacing in meters

            pixel_x_m = (
                src.res[0]
                * meters_per_degree_lon
            )

            pixel_y_m = (
                abs(src.res[1])
                * meters_per_degree_lat
            )

            # Calculate elevation gradients

            gradient_rows, gradient_cols = np.gradient(
                elevation,
                pixel_y_m,
                pixel_x_m
            )

            center_y = min(
                1,
                gradient_rows.shape[0] - 1
            )

            center_x = min(
                1,
                gradient_cols.shape[1] - 1
            )

            # East-West gradient

            dz_dx = gradient_cols[
                center_y,
                center_x
            ]

            # North-South gradient

            dz_dnorth = -gradient_rows[
                center_y,
                center_x
            ]

            # Calculate slope

            slope = np.degrees(
                np.arctan(
                    np.sqrt(
                        dz_dx ** 2
                        +
                        dz_dnorth ** 2
                    )
                )
            )

            # Calculate compass aspect

            aspect = np.degrees(
                np.arctan2(
                    -dz_dx,
                    -dz_dnorth
                )
            )

            aspect = (
                aspect + 360
            ) % 360

        else:

            slope = np.nan
            aspect = np.nan


        # Terrain ruggedness:
        # Mean absolute elevation
        # difference from center pixel

        if (
            not np.isnan(elevation_value)
            and not np.all(np.isnan(elevation))
        ):

            terrain_ruggedness = np.nanmean(
                np.abs(
                    elevation
                    -
                    elevation_value
                )
            )

        else:

            terrain_ruggedness = np.nan


    terrain_records.append({

        "sample_id": sample_id,

        "latitude": latitude,

        "longitude": longitude,

        "elevation_m": elevation_value,

        "slope_degrees": slope,

        "aspect_degrees": aspect,

        "terrain_ruggedness": terrain_ruggedness,

        "dem_source": os.path.basename(
            dem_path
        )

    })


# ==========================================
# CREATE DATASET 2
# ==========================================

terrain_df = pd.DataFrame(
    terrain_records
)


# ==========================================
# VALIDATION
# ==========================================

print("\n==============================")
print("DATASET 2 VALIDATION")
print("==============================")

print(
    f"Total terrain records: "
    f"{len(terrain_df)}"
)

print("\nMissing values:")

print(
    terrain_df.isnull().sum()
)


# Check duplicate sample IDs

duplicate_ids = terrain_df[
    "sample_id"
].duplicated().sum()

print(
    f"\nDuplicate sample IDs: "
    f"{duplicate_ids}"
)


# ==========================================
# SAVE DATASET 2
# ==========================================

os.makedirs(
    "outputs",
    exist_ok=True
)

terrain_df.to_csv(
    OUTPUT_FILE,
    index=False
)

print("\nDataset 2 created successfully!")

print(
    f"Saved to:\n{OUTPUT_FILE}"
)

print("\nFirst 5 records:")

print(
    terrain_df.head()
)

print("\n==============================")
print("TERRAIN FEATURE STATISTICS")
print("==============================")

print(
    terrain_df[
        [
            "elevation_m",
            "slope_degrees",
            "aspect_degrees",
            "terrain_ruggedness"
        ]
    ].describe()
)