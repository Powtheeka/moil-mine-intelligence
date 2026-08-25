import pandas as pd
import os


# -----------------------------------
# 1. File paths
# -----------------------------------

INPUT_PATH = "outputs/cleaned_dataset1.csv"

OUTPUT_DIR = "outputs"

FEATURES_PATH = os.path.join(
    OUTPUT_DIR,
    "dataset1_features.csv"
)

TARGETS_PATH = os.path.join(
    OUTPUT_DIR,
    "dataset1_targets.csv"
)

METADATA_PATH = os.path.join(
    OUTPUT_DIR,
    "dataset1_metadata.csv"
)


# -----------------------------------
# 2. Load cleaned dataset
# -----------------------------------

print("Loading cleaned Dataset 1...")

df = pd.read_csv(INPUT_PATH)

print("Total records:", len(df))


# -----------------------------------
# 3. Sort consistently
# -----------------------------------

df = df.sort_values(
    by=["region", "sample_id"]
).reset_index(drop=True)


# -----------------------------------
# 4. Save metadata
# -----------------------------------

metadata_columns = [
    "sample_id",
    "region",
    "district",
    "state",
    "location",
    "sample_type",
    "latitude",
    "longitude",
    "rock_type",
    "geology",
    "host_rock"
]

metadata = df[metadata_columns].copy()

metadata.to_csv(
    METADATA_PATH,
    index=False
)


# -----------------------------------
# 5. Create target file
# -----------------------------------

targets = df[
    ["sample_id", "mno_percent"]
].copy()

targets.to_csv(
    TARGETS_PATH,
    index=False
)

print("Target saved successfully.")


# -----------------------------------
# 6. Select categorical features
# -----------------------------------

categorical_columns = [
    "region",
    "sample_type",
    "rock_type",
    "geology",
    "host_rock"
]


# -----------------------------------
# 7. Handle missing values
# -----------------------------------

for column in categorical_columns:

    df[column] = (
        df[column]
        .fillna("Unknown")
        .astype(str)
        .str.strip()
    )


# -----------------------------------
# 8. One-hot encode categories
# -----------------------------------

categorical_features = pd.get_dummies(
    df[categorical_columns],
    columns=categorical_columns,
    dtype=int
)


# -----------------------------------
# 9. Keep raw numerical features
# -----------------------------------
# Scaling will be done later using
# training data only.

numerical_features = df[
    [
        "latitude",
        "longitude"
    ]
].copy()


# -----------------------------------
# 10. Combine features
# -----------------------------------

features = pd.concat(
    [
        df[["sample_id"]],
        numerical_features,
        categorical_features
    ],
    axis=1
)


# -----------------------------------
# 11. Save features
# -----------------------------------

features.to_csv(
    FEATURES_PATH,
    index=False
)


# -----------------------------------
# 12. Summary
# -----------------------------------

print("\nFeature preparation completed!")

print("Number of samples:", len(features))

print(
    "Number of input features:",
    features.shape[1] - 1
)

print("\nSaved feature file:")
print(FEATURES_PATH)

print("\nSaved target file:")
print(TARGETS_PATH)

print("\nSaved metadata file:")
print(METADATA_PATH)