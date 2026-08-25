import pandas as pd


# ==========================================
# PATH
# ==========================================

INPUT_FILE = (
    "outputs/prospectivity_dataset.csv"
)


# ==========================================
# LOAD DATA
# ==========================================

print("Loading prospectivity dataset...")

df = pd.read_csv(
    INPUT_FILE
)


# ==========================================
# SEPARATE CLASSES
# ==========================================

mn_df = df[
    df["label"] == 1
].copy()

background_df = df[
    df["label"] == 0
].copy()


print("\n==============================")
print("DATASET SUMMARY")
print("==============================")

print(
    f"Known manganese points: "
    f"{len(mn_df)}"
)

print(
    f"Background points: "
    f"{len(background_df)}"
)


# ==========================================
# STUDY AREA
# ==========================================

print("\n==============================")
print("SPATIAL RANGE")
print("==============================")

print("\nKnown Mn points:")

print(
    f"Latitude range: "
    f"{mn_df['latitude'].min():.4f}"
    f" → "
    f"{mn_df['latitude'].max():.4f}"
)

print(
    f"Longitude range: "
    f"{mn_df['longitude'].min():.4f}"
    f" → "
    f"{mn_df['longitude'].max():.4f}"
)


print("\nAll samples:")

print(
    f"Latitude range: "
    f"{df['latitude'].min():.4f}"
    f" → "
    f"{df['latitude'].max():.4f}"
)

print(
    f"Longitude range: "
    f"{df['longitude'].min():.4f}"
    f" → "
    f"{df['longitude'].max():.4f}"
)


# ==========================================
# CREATE SPATIAL GRID
# ==========================================

print("\n==============================")
print("SPATIAL GRID ANALYSIS")
print("==============================")


# Divide latitude and longitude
# into 4 geographic sections each

df["lat_block"] = pd.qcut(
    df["latitude"],
    q=4,
    labels=False,
    duplicates="drop"
)

df["lon_block"] = pd.qcut(
    df["longitude"],
    q=4,
    labels=False,
    duplicates="drop"
)


# Combine into one spatial block ID

df["spatial_block"] = (
    df["lat_block"].astype(str)
    + "_"
    + df["lon_block"].astype(str)
)


# ==========================================
# COUNT SAMPLES PER BLOCK
# ==========================================

block_summary = (
    df
    .groupby(
        "spatial_block"
    )
    .agg(
        total_samples=(
            "label",
            "count"
        ),

        manganese_points=(
            "label",
            "sum"
        )
    )
)


block_summary[
    "background_points"
] = (
    block_summary[
        "total_samples"
    ]
    -
    block_summary[
        "manganese_points"
    ]
)


block_summary = (
    block_summary
    .sort_index()
)


print(
    "\nSamples per spatial block:\n"
)

print(
    block_summary
)


# ==========================================
# SAVE RESULTS
# ==========================================

block_summary.to_csv(
    "outputs/spatial_block_distribution.csv"
)


print(
    "\nSpatial block distribution "
    "saved to:"
)

print(
    "outputs/spatial_block_distribution.csv"
)


print(
    "\nSpatial distribution analysis "
    "completed successfully!"
)