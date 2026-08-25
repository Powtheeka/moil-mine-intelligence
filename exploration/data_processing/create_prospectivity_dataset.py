import os
import pandas as pd


# ==========================================
# INPUT / OUTPUT PATHS
# ==========================================

KNOWN_DATASET = "outputs/cleaned_dataset1.csv"

KNOWN_TERRAIN = "outputs/dataset2_terrain.csv"

KNOWN_ENVIRONMENT = (
    "outputs/dataset3_environment.csv"
)

BACKGROUND_TERRAIN = (
    "outputs/background_terrain.csv"
)

BACKGROUND_ENVIRONMENT = (
    "outputs/background_environment.csv"
)

OUTPUT_FILE = (
    "outputs/prospectivity_dataset.csv"
)


# ==========================================
# LOAD KNOWN MANGANESE DATA
# ==========================================

print("Loading known manganese data...")

known_df = pd.read_csv(
    KNOWN_DATASET
)

known_terrain_df = pd.read_csv(
    KNOWN_TERRAIN
)

known_environment_df = pd.read_csv(
    KNOWN_ENVIRONMENT
)

print(
    f"Known Mn records: {len(known_df)}"
)


# ==========================================
# MERGE KNOWN DATA
# ==========================================

print(
    "\nMerging terrain features "
    "with known Mn samples..."
)

known_final = known_df.merge(

    known_terrain_df[
        [
            "sample_id",
            "elevation_m",
            "slope_degrees",
            "aspect_degrees",
            "terrain_ruggedness"
        ]
    ],

    on="sample_id",

    how="inner"
)


print(
    f"After terrain merge: "
    f"{len(known_final)}"
)


print(
    "\nMerging environmental features..."
)

known_final = known_final.merge(

    known_environment_df[
        [
            "sample_id",
            "avg_precipitation_mm_day",
            "avg_temperature_c"
        ]
    ],

    on="sample_id",

    how="inner"
)


print(
    f"After environment merge: "
    f"{len(known_final)}"
)


# ==========================================
# PREPARE KNOWN MANGANESE DATA
# ==========================================

known_final = known_final[

    [
        "sample_id",
        "latitude",
        "longitude",
        "elevation_m",
        "slope_degrees",
        "aspect_degrees",
        "terrain_ruggedness",
        "avg_precipitation_mm_day",
        "avg_temperature_c"
    ]

].copy()


known_final["label"] = 1


print(
    f"\nFinal known Mn samples: "
    f"{len(known_final)}"
)


# ==========================================
# LOAD BACKGROUND DATA
# ==========================================

print(
    "\nLoading background data..."
)

background_terrain_df = pd.read_csv(
    BACKGROUND_TERRAIN
)

background_environment_df = pd.read_csv(
    BACKGROUND_ENVIRONMENT
)

print(
    f"Background terrain records: "
    f"{len(background_terrain_df)}"
)

print(
    f"Background environment records: "
    f"{len(background_environment_df)}"
)


# ==========================================
# MERGE BACKGROUND DATA
# ==========================================

print(
    "\nMerging background terrain "
    "and environmental features..."
)

background_final = (
    background_terrain_df.merge(

        background_environment_df[
            [
                "background_id",
                "avg_precipitation_mm_day",
                "avg_temperature_c"
            ]
        ],

        on="background_id",

        how="inner"
    )
)


print(
    f"After background merge: "
    f"{len(background_final)}"
)


# ==========================================
# PREPARE BACKGROUND DATA
# ==========================================

background_final = background_final[

    [
        "background_id",
        "latitude",
        "longitude",
        "elevation_m",
        "slope_degrees",
        "aspect_degrees",
        "terrain_ruggedness",
        "avg_precipitation_mm_day",
        "avg_temperature_c"
    ]

].copy()


background_final = (
    background_final.rename(
        columns={
            "background_id": "sample_id"
        }
    )
)


background_final["label"] = 0


# ==========================================
# COMBINE DATASETS
# ==========================================

print(
    "\nCombining known Mn and "
    "background samples..."
)

final_df = pd.concat(

    [
        known_final,
        background_final
    ],

    ignore_index=True
)


# ==========================================
# SHUFFLE DATA
# ==========================================

final_df = final_df.sample(

    frac=1,

    random_state=42

).reset_index(
    drop=True
)


# ==========================================
# VALIDATION
# ==========================================

print("\n==============================")
print("PROSPECTIVITY DATASET VALIDATION")
print("==============================")

print(
    f"Total records: "
    f"{len(final_df)}"
)

print("\nClass distribution:")

print(
    final_df[
        "label"
    ].value_counts()
)


print("\nMissing values:")

print(
    final_df.isnull().sum()
)


print("\nDuplicate sample IDs:")

print(
    final_df[
        "sample_id"
    ].duplicated().sum()
)


print("\nDataset columns:")

print(
    final_df.columns.tolist()
)


# ==========================================
# SAVE
# ==========================================

os.makedirs(
    "outputs",
    exist_ok=True
)


final_df.to_csv(

    OUTPUT_FILE,

    index=False
)


print(
    "\nProspectivity dataset "
    "created successfully!"
)

print(
    f"Saved to:\n{OUTPUT_FILE}"
)


print("\nFirst 5 records:")

print(
    final_df.head()
)