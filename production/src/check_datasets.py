import pandas as pd
import glob
import os

RAW_DIR = "data/raw"

print("=" * 70)
print("DATASET CHECK")
print("=" * 70)

files = glob.glob(os.path.join(RAW_DIR, "*.csv"))

if not files:
    print("ERROR: No CSV files found in data/raw")
    raise SystemExit(1)

for file in files:
    print("\n" + "-" * 70)
    print("FILE:", os.path.basename(file))
    print("-" * 70)

    try:
        df = pd.read_csv(file)

        print("Rows:", len(df))
        print("Columns:", len(df.columns))

        print("\nColumns:")
        for col in df.columns:
            print("  -", col)

        print("\nFirst 3 rows:")
        print(df.head(3).to_string(index=False))

        print("\nMissing values:")
        missing = df.isnull().sum()
        missing = missing[missing > 0]

        if len(missing) == 0:
            print("  None")
        else:
            print(missing.to_string())

    except Exception as e:
        print("ERROR:", e)

print("\n" + "=" * 70)
print("CHECK COMPLETE")
print("=" * 70)