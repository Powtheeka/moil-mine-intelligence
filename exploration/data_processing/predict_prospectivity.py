import pandas as pd
from catboost import CatBoostClassifier


# ==========================================
# PATHS
# ==========================================

TERRAIN_FILE = (
    "outputs/prediction_grid_terrain.csv"
)

ENVIRONMENT_FILE = (
    "outputs/prediction_grid_environment.csv"
)

MODEL_FILE = (
    "models/prospectivity_catboost_no_coordinates.cbm"
)

OUTPUT_FILE = (
    "outputs/prospectivity_predictions.csv"
)


# ==========================================
# LOAD DATA
# ==========================================

print("Loading prediction features...")

terrain_df = pd.read_csv(
    TERRAIN_FILE
)

environment_df = pd.read_csv(
    ENVIRONMENT_FILE
)


print(
    f"Terrain records: "
    f"{len(terrain_df)}"
)

print(
    f"Environment records: "
    f"{len(environment_df)}"
)


# ==========================================
# MERGE FEATURES
# ==========================================

print(
    "\nMerging terrain and "
    "environmental features..."
)


df = terrain_df.merge(

    environment_df[
        [
            "grid_id",
            "avg_precipitation_mm_day",
            "avg_temperature_c"
        ]
    ],

    on="grid_id",

    how="inner"

)


print(
    f"Total prediction records: "
    f"{len(df)}"
)


# ==========================================
# FEATURES
# IMPORTANT:
# Must match the model training features
# ==========================================

features = [

    "elevation_m",

    "slope_degrees",

    "aspect_degrees",

    "terrain_ruggedness",

    "avg_precipitation_mm_day",

    "avg_temperature_c"

]


print(
    "\nFeatures used:"
)

for feature in features:

    print(
        " -",
        feature
    )


# ==========================================
# VALIDATE
# ==========================================

print(
    "\nMissing values:"
)

print(
    df[
        features
    ].isnull().sum()
)


if df[features].isnull().sum().sum() > 0:

    raise ValueError(
        "Missing values found "
        "in prediction features."
    )


# ==========================================
# LOAD MODEL
# ==========================================

print(
    "\nLoading CatBoost model..."
)


model = CatBoostClassifier()

model.load_model(
    MODEL_FILE
)


# ==========================================
# PREDICT PROSPECTIVITY
# ==========================================

print(
    "\nPredicting manganese "
    "prospectivity..."
)


probabilities = model.predict_proba(

    df[features]

)[:, 1]


df[
    "prospectivity_score"
] = probabilities


# ==========================================
# CREATE PROSPECTIVITY CLASS
# ==========================================

def classify_prospectivity(
    score
):

    if score >= 0.70:

        return "High"

    elif score >= 0.40:

        return "Medium"

    else:

        return "Low"


df[
    "prospectivity_class"
] = df[
    "prospectivity_score"
].apply(
    classify_prospectivity
)


# ==========================================
# FINAL OUTPUT
# ==========================================

output_df = df[

    [

        "grid_id",

        "latitude",

        "longitude",

        "elevation_m",

        "slope_degrees",

        "aspect_degrees",

        "terrain_ruggedness",

        "avg_precipitation_mm_day",

        "avg_temperature_c",

        "prospectivity_score",

        "prospectivity_class"

    ]

]


# ==========================================
# SAVE
# ==========================================

output_df.to_csv(

    OUTPUT_FILE,

    index=False

)


# ==========================================
# RESULTS
# ==========================================

print(
    "\n=============================="
)

print(
    "PROSPECTIVITY PREDICTION RESULTS"
)

print(
    "=============================="
)


print(
    f"\nTotal locations predicted: "
    f"{len(output_df)}"
)


print(
    "\nProspectivity class distribution:"
)

print(
    output_df[
        "prospectivity_class"
    ].value_counts()
)


print(
    "\nProspectivity score statistics:"
)

print(
    output_df[
        "prospectivity_score"
    ].describe()
)


print(
    "\nTop 10 high-potential locations:"
)

print(

    output_df.sort_values(

        "prospectivity_score",

        ascending=False

    ).head(10)[

        [

            "grid_id",

            "latitude",

            "longitude",

            "prospectivity_score",

            "prospectivity_class"

        ]

    ]

)


print(
    f"\nPredictions saved to:\n"
    f"{OUTPUT_FILE}"
)