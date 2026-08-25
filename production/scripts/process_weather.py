import os
import requests
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

# Coordinates for Balaghat and Bhandara mining regions
LOCATIONS = {
    'Balaghat': {'lat': 21.8128, 'lon': 80.1838},
    'Bhandara': {'lat': 21.1661, 'lon': 79.6499}
}

def fetch_and_plot():
    records = []
    
    # 1. Fetch Daily Data & Aggregate Monthly Metrics
    for region, coords in LOCATIONS.items():
        url = "https://archive-api.open-meteo.com/v1/archive"
        params = {
            "latitude": coords['lat'],
            "longitude": coords['lon'],
            "start_date": "2018-01-01",
            "end_date": "2025-12-31",
            "daily": [
                "precipitation_sum", 
                "temperature_2m_mean", 
                "temperature_2m_max", 
                "temperature_2m_min"
            ],
            "timezone": "Asia/Kolkata"
        }
        
        res = requests.get(url, params=params)
        if res.status_code != 200:
            print(f"Failed to fetch data for {region}")
            continue
            
        data = res.json()['daily']
        df = pd.DataFrame(data)
        df['time'] = pd.to_datetime(df['time'])
        df['date_str'] = df['time'].dt.strftime('%Y-%m')
        df['is_heavy_rain'] = df['precipitation_sum'] >= 35.0
        
        for ym, group in df.groupby('date_str'):
            records.append({
                'date': pd.to_datetime(ym + "-01"),
                'region': region,
                'rainfall_mm': round(group['precipitation_sum'].sum(), 2),
                'avg_temperature_c': round(group['temperature_2m_mean'].mean(), 2),
                'max_temperature_c': round(group['temperature_2m_max'].mean(), 2),
                'min_temperature_c': round(group['temperature_2m_min'].mean(), 2),
                'heavy_rain_days': group['is_heavy_rain'].sum()
            })

    df_all = pd.DataFrame(records)
    df_all.sort_values(by=['region', 'date'], inplace=True)
    
    # Compute 3-Month Rolling Average
    df_all['rainfall_3month_avg'] = (
        df_all.groupby('region')['rainfall_mm']
        .transform(lambda x: x.rolling(window=3, min_periods=1).mean().round(2))
    )

    df_balaghat = df_all[df_all['region'] == 'Balaghat'].copy()
    df_bhandara = df_all[df_all['region'] == 'Bhandara'].copy()

    # 2. Render Visualization
    fig, axes = plt.subplots(3, 1, figsize=(14, 12), sharex=True)

    # Subplot 1: Monthly Precipitation & 3-Month Rolling Average
    axes[0].plot(df_balaghat['date'], df_balaghat['rainfall_mm'], label='Balaghat Monthly Rain (mm)', color='#1f77b4', alpha=0.6, linewidth=1.5)
    axes[0].plot(df_balaghat['date'], df_balaghat['rainfall_3month_avg'], label='Balaghat 3-Mo Avg', color='#00008b', linewidth=2, linestyle='--')
    axes[0].plot(df_bhandara['date'], df_bhandara['rainfall_mm'], label='Bhandara Monthly Rain (mm)', color='#ff7f0e', alpha=0.6, linewidth=1.5)
    axes[0].plot(df_bhandara['date'], df_bhandara['rainfall_3month_avg'], label='Bhandara 3-Mo Avg', color='#8b0000', linewidth=2, linestyle=':')
    axes[0].set_title('Monthly Precipitation & 3-Month Rolling Average (2018–2025)', fontsize=12)
    axes[0].set_ylabel('Rainfall (mm)', fontsize=10)
    axes[0].legend(loc='upper right', ncol=2)
    axes[0].grid(True, linestyle=':', alpha=0.6)

    # Subplot 2: Monthly Average & Maximum Temperatures
    axes[1].plot(df_balaghat['date'], df_balaghat['avg_temperature_c'], label='Balaghat Avg Temp (°C)', color='#2ca02c', linewidth=1.8)
    axes[1].plot(df_balaghat['date'], df_balaghat['max_temperature_c'], label='Balaghat Max Temp (°C)', color='#d62728', linewidth=1.2, linestyle='--')
    axes[1].plot(df_bhandara['date'], df_bhandara['avg_temperature_c'], label='Bhandara Avg Temp (°C)', color='#9467bd', linewidth=1.8)
    axes[1].plot(df_bhandara['date'], df_bhandara['max_temperature_c'], label='Bhandara Max Temp (°C)', color='#8c564b', linewidth=1.2, linestyle='--')
    axes[1].set_title('Monthly Average & Maximum Temperature Profiles (°C)', fontsize=12)
    axes[1].set_ylabel('Temperature (°C)', fontsize=10)
    axes[1].legend(loc='upper right', ncol=2)
    axes[1].grid(True, linestyle=':', alpha=0.6)

    # Subplot 3: Heavy Rain Days Count
    axes[2].bar(df_balaghat['date'] - pd.Timedelta(days=5), df_balaghat['heavy_rain_days'], width=10, label='Balaghat Heavy Rain Days', color='#1f77b4', alpha=0.7)
    axes[2].bar(df_bhandara['date'] + pd.Timedelta(days=5), df_bhandara['heavy_rain_days'], width=10, label='Bhandara Heavy Rain Days', color='#ff7f0e', alpha=0.7)
    axes[2].set_title('Heavy Rain Days Count (>= 35mm/day)', fontsize=12)
    axes[2].set_ylabel('Days / Month', fontsize=10)
    axes[2].set_xlabel('Timeline (2018–2025)', fontsize=11)
    axes[2].legend(loc='upper right')
    axes[2].grid(True, linestyle=':', alpha=0.6)

    # Format Date Axis
    axes[2].xaxis.set_major_locator(mdates.YearLocator())
    axes[2].xaxis.set_major_formatter(mdates.DateFormatter('%Y'))
    fig.autofmt_xdate()

    plt.tight_layout()
    
    # Save image directly to project scripts/outputs
    os.makedirs('production/outputs', exist_ok=True)
    plt.savefig('production/outputs/weather_trends_2018_2025.png', dpi=300)
    plt.show()

if __name__ == "__main__":
    fetch_and_plot()