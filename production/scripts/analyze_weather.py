import pandas as pd

df = pd.read_csv(
    "production/data/processed/weather_monthly_processed.csv"
)

print("========== DATASET INFO ==========")

print("\nShape:")
print(df.shape)

print("\nColumns:")
print(df.columns.tolist())

print("\nData types:")
print(df.dtypes)

print("\nMissing values:")
print(df.isnull().sum())

print("\nDuplicate rows:")
print(df.duplicated().sum())

print("\n========== STATISTICS ==========")

print(df.describe())

print("\n========== REGIONS ==========")

print(df["region"].value_counts())

print("\n========== SAMPLE DATA ==========")

print(df.head(10))
import matplotlib.pyplot as plt

# Rainfall comparison
for region in df["region"].unique():

    region_data = df[df["region"] == region]

    plt.figure(figsize=(10, 5))

    plt.plot(
        region_data["date"],
        region_data["rainfall_mm"],
        marker="o"
    )

    plt.title(
        f"Monthly Rainfall - {region}"
    )

    plt.xlabel("Month")
    plt.ylabel("Rainfall (mm)")

    plt.xticks(rotation=45)

    plt.tight_layout()

    plt.show()