import requests
import pandas as pd
import os

locations = {
    "Balaghat": (21.81, 80.19),
    "Nagpur": (21.15, 79.09)
}

os.makedirs("production/data/raw", exist_ok=True)

for region, (latitude, longitude) in locations.items():

    url = "https://power.larc.nasa.gov/api/temporal/daily/point"

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "start": "20240101",
        "end": "20251231",
        "community": "AG",
        "parameters": "PRECTOTCORR,T2M,T2M_MAX,T2M_MIN",
        "format": "JSON"
    }

    print(f"Downloading weather data for {region}...")

    response = requests.get(url, params=params)
    response.raise_for_status()

    data = response.json()

    # Extract NASA POWER weather parameters
    parameters = data["properties"]["parameter"]

    # Convert each parameter dictionary into a dataframe
    df = pd.DataFrame(parameters)

    # Move the date from index into a column
    df.index.name = "date"
    df.reset_index(inplace=True)

    # Convert date
    df["date"] = pd.to_datetime(df["date"], format="%Y%m%d")

    # Add region
    df["region"] = region

    # Rename columns
    df.rename(columns={
        "PRECTOTCORR": "rainfall_mm",
        "T2M": "avg_temperature_c",
        "T2M_MAX": "max_temperature_c",
        "T2M_MIN": "min_temperature_c"
    }, inplace=True)

    # Save raw data
    file_path = f"production/data/raw/{region.lower()}_weather_daily.csv"

    df.to_csv(file_path, index=False)

    print(f"Saved: {file_path}")
    print(f"Rows: {len(df)}")

print("\nDownload complete!")