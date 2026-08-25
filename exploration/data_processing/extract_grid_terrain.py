import os
import glob
import numpy as np
import pandas as pd
import rasterio


# ==========================================
# PATHS
# ==========================================

INPUT_FILE = "outputs/prediction_grid.csv"

DEM_FOLDER = "data/raw/dem"

OUTPUT_FILE = (
    "outputs/prediction_grid_terrain.csv"
)


# ==========================================
# LOAD PREDICTION GRID
# ==========================================

print("Loading prediction grid...")

df = pd.read_csv(INPUT_FILE)

print(
    f"Total grid points: {len(df)}"
)


# ==========================================
# FIND DEM FILES
# ==========================================

dem_files = sorted(
    glob.glob(
        os.path.join(
            DEM_FOLDER,
            "*.tif"
        )
    )
)


print(
    f"\nDEM files found: "
    f"{len(dem_files)}"
)


for file in dem_files:

    print(
        " -",
        os.path.basename(file)
    )


if len(dem_files) == 0:

    raise FileNotFoundError(
        "No DEM files found."
    )


# ==========================================
# FIND CORRECT DEM
# ==========================================

def get_dem_for_point(
    latitude,
    longitude
):

    for dem_path in dem_files:

        with rasterio.open(
            dem_path
        ) as dataset:

            bounds = dataset.bounds

            if (
                bounds.left
                <= longitude
                <= bounds.right

                and

                bounds.bottom
                <= latitude
                <= bounds.top
            ):

                return dem_path

    return None


# ==========================================
# EXTRACT FEATURES
# ==========================================

terrain_records = []


print(
    "\nExtracting terrain features..."
)


for index, row in df.iterrows():

    grid_id = row["grid_id"]

    latitude = row["latitude"]

    longitude = row["longitude"]


    dem_path = get_dem_for_point(
        latitude,
        longitude
    )


    # --------------------------------------
    # NO DEM FOUND
    # --------------------------------------

    if dem_path is None:

        terrain_records.append({

            "grid_id": grid_id,

            "latitude": latitude,

            "longitude": longitude,

            "elevation_m": np.nan,

            "slope_degrees": np.nan,

            "aspect_degrees": np.nan,

            "terrain_ruggedness": np.nan,

            "dem_source": None

        })

        continue


    # --------------------------------------
    # OPEN DEM
    # --------------------------------------

    with rasterio.open(
        dem_path
    ) as src:


        row_index, col_index = (
            src.index(
                longitude,
                latitude
            )
        )


        # Extract 3 × 3 terrain window

        elevation = src.read(

            1,

            window=(

                (
                    max(
                        row_index - 1,
                        0
                    ),

                    min(
                        row_index + 2,
                        src.height
                    )
                ),

                (
                    max(
                        col_index - 1,
                        0
                    ),

                    min(
                        col_index + 2,
                        src.width
                    )
                )

            )

        )


        # --------------------------------------
        # HANDLE NODATA
        # --------------------------------------

        elevation = elevation.astype(
            float
        )


        if src.nodata is not None:

            elevation[
                elevation
                == src.nodata
            ] = np.nan


        # --------------------------------------
        # CENTER ELEVATION
        # --------------------------------------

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


        # ======================================
        # CALCULATE SLOPE AND ASPECT
        # ======================================

        if (

            elevation.shape[0] >= 2

            and

            elevation.shape[1] >= 2

            and

            not np.all(
                np.isnan(elevation)
            )

        ):


            # ----------------------------------
            # CONVERT DEGREE RESOLUTION
            # TO METERS
            # ----------------------------------

            latitude_rad = np.radians(
                latitude
            )


            meters_per_degree_lat = (

                111132.92

                - 559.82
                * np.cos(
                    2
                    * latitude_rad
                )

                + 1.175
                * np.cos(
                    4
                    * latitude_rad
                )

            )


            meters_per_degree_lon = (

                111412.84
                * np.cos(
                    latitude_rad
                )

                - 93.5
                * np.cos(
                    3
                    * latitude_rad
                )

            )


            pixel_x_m = (

                src.res[0]

                * meters_per_degree_lon

            )


            pixel_y_m = (

                abs(
                    src.res[1]
                )

                * meters_per_degree_lat

            )


            # ----------------------------------
            # ELEVATION GRADIENT
            # ----------------------------------

            gradient_rows, gradient_cols = (
                np.gradient(

                    elevation,

                    pixel_y_m,

                    pixel_x_m

                )
            )


            center_y = min(
                1,
                gradient_rows.shape[0] - 1
            )

            center_x = min(
                1,
                gradient_cols.shape[1] - 1
            )


            dz_dx = gradient_cols[
                center_y,
                center_x
            ]


            dz_dnorth = -gradient_rows[
                center_y,
                center_x
            ]


            # ----------------------------------
            # SLOPE
            # ----------------------------------

            slope = np.degrees(

                np.arctan(

                    np.sqrt(

                        dz_dx ** 2

                        +

                        dz_dnorth ** 2

                    )

                )

            )


            # ----------------------------------
            # ASPECT
            # ----------------------------------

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


        # ======================================
        # TERRAIN RUGGEDNESS
        # ======================================

        if (

            not np.isnan(
                elevation_value
            )

            and

            not np.all(
                np.isnan(elevation)
            )

        ):

            terrain_ruggedness = (
                np.nanmean(

                    np.abs(

                        elevation

                        -

                        elevation_value

                    )

                )
            )

        else:

            terrain_ruggedness = np.nan


    # ==========================================
    # SAVE RECORD
    # ==========================================

    terrain_records.append({

        "grid_id": grid_id,

        "latitude": latitude,

        "longitude": longitude,

        "elevation_m": elevation_value,

        "slope_degrees": slope,

        "aspect_degrees": aspect,

        "terrain_ruggedness":
            terrain_ruggedness,

        "dem_source":
            os.path.basename(
                dem_path
            )

    })


# ==========================================
# CREATE DATAFRAME
# ==========================================

terrain_df = pd.DataFrame(
    terrain_records
)


# ==========================================
# VALIDATION
# ==========================================

print(
    "\n=============================="
)

print(
    "GRID TERRAIN VALIDATION"
)

print(
    "=============================="
)


print(
    f"\nTotal records: "
    f"{len(terrain_df)}"
)


print(
    "\nMissing values:"
)


print(
    terrain_df
    .isnull()
    .sum()
)


print(
    "\nDuplicate grid IDs:"
)


print(
    terrain_df[
        "grid_id"
    ]
    .duplicated()
    .sum()
)


# ==========================================
# SAVE
# ==========================================

terrain_df.to_csv(

    OUTPUT_FILE,

    index=False

)


print(
    "\nGrid terrain extraction "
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
    terrain_df.head()
)