import pandas as pd
import os


# -----------------------------
# 1. Define file paths
# -----------------------------

BALAGHAT_PATH = "data/raw/balaghat_manganese.csv"
BHANDARA_PATH = "data/raw/bhandara_manganese.csv"

OUTPUT_DIR = "outputs"
OUTPUT_PATH = os.path.join(OUTPUT_DIR, "cleaned_dataset1.csv")


# -----------------------------
# 2. Create output folder
# -----------------------------

os.makedirs(OUTPUT_DIR, exist_ok=True)


# -----------------------------
# 3. Load datasets
# -----------------------------

print("Loading datasets...")

balaghat = pd.read_csv(BALAGHAT_PATH)
bhandara = pd.read_csv(BHANDARA_PATH)

print("\nBalaghat records:", len(balaghat))
print("Bhandara records:", len(bhandara))


# -----------------------------
# 4. Combine datasets
# -----------------------------

df = pd.concat(
    [balaghat, bhandara],
    ignore_index=True
)

print("\nCombined records:", len(df))


# -----------------------------
# 5. Remove duplicate rows
# -----------------------------

before = len(df)

df = df.drop_duplicates()

after = len(df)

print("\nDuplicate rows removed:", before - after)
print("Records after duplicate removal:", after)


# -----------------------------
# 6. Remove duplicate sample IDs
# -----------------------------

before = len(df)

df = df.drop_duplicates(
    subset=["sample_id"],
    keep="first"
)

after = len(df)

print("\nDuplicate sample IDs removed:", before - after)


# -----------------------------
# 7. Clean text columns
# -----------------------------

text_columns = [
    "region",
    "district",
    "state",
    "location",
    "sample_type",
    "rock_type",
    "geology",
    "host_rock",
    "resource",
    "exploration_stage",
    "source"
]

for column in text_columns:

    if column in df.columns:

        df[column] = (
            df[column]
            .astype(str)
            .str.strip()
            .replace("nan", pd.NA)
        )


# -----------------------------
# 8. Convert numeric columns
# -----------------------------

numeric_columns = [
    "latitude",
    "longitude",
    "mno_percent"
]

for column in numeric_columns:

    df[column] = pd.to_numeric(
        df[column],
        errors="coerce"
    )


# -----------------------------
# 9. Validate coordinates
# -----------------------------

invalid_coordinates = df[
    ~df["latitude"].between(-90, 90)
    |
    ~df["longitude"].between(-180, 180)
]

print("\nInvalid coordinate records:")
print(len(invalid_coordinates))


print("\nInvalid coordinate record(s):")

print(
    invalid_coordinates[
        [
            "sample_id",
            "region",
            "latitude",
            "longitude",
            "rock_type",
            "mno_percent"
        ]
    ]
)

# Remove rows with invalid coordinates

df = df[
    df["latitude"].between(-90, 90)
    &
    df["longitude"].between(-180, 180)
]


# -----------------------------
# 10. Check missing values
# -----------------------------

print("\nMissing values per column:")

print(
    df.isnull()
    .sum()
)


# -----------------------------
# 11. Sort dataset
# -----------------------------

df = df.sort_values(
    by=["region", "sample_id"]
)


# -----------------------------
# 12. Reset index
# -----------------------------

df = df.reset_index(
    drop=True
)


# -----------------------------
# 13. Save cleaned dataset
# -----------------------------

df.to_csv(
    OUTPUT_PATH,
    index=False
)


print("\nPreprocessing completed successfully!")

print("Final dataset size:", len(df))

print("\nSaved to:")
print(OUTPUT_PATH)