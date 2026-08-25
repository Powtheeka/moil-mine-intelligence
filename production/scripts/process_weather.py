import os
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.dates as mdates

def process_and_visualize():
    # 1. Define paths relative to root directory
    raw_csv_path = 'production/data/raw/weather_daily_3500.csv'
    processed_csv_path = 'production/data/processed/weather_monthly_processed.csv'
    output_graph_path = 'production/outputs/weather_trends_2018_2025.png'

    if not os.path.exists(raw_csv_path):
        print(f"Error: {raw_csv_path} not found. Make sure step 1 is completed!")
        return

    # 2. Read daily dataset
    df_daily = pd.read_csv(raw_csv_path)
    df_daily['date'] = pd.to_datetime(df_daily['date'])
    df_daily['ym'] = df_daily['date'].dt.strftime('%Y-%m')

    # 3. Aggregate Daily Data to Monthly Aggregates
    monthly_records = []
    for (ym, region), group in df_daily.groupby(['ym', 'region']):
        monthly_records.append({
            'date': pd.to_datetime(ym + "-01"),
            'region': region,
            'rainfall_mm': round(group['precipitation_mm'].sum(), 2),
            'avg_temperature_c': round(group['temperature_mean_c'].mean(), 2),
            'max_temperature_c': round(group['temperature_max_c'].mean(), 2),
            'min_temperature_c': round(group['temperature_min_c'].mean(), 2),
            'heavy_rain_days': int(group['heavy_rain_flag'].sum())
        })

    df_monthly = pd.DataFrame(monthly_records)
    df_monthly.sort_values(by=['region', 'date'], inplace=True)

    # 4. Calculate 3-Month Rolling Average for Rainfall
    df_monthly['rainfall_3month_avg'] = (
        df_monthly.groupby('region')['rainfall_mm']
        .transform(lambda x: x.rolling(window=3, min_periods=1).mean().round(2))
    )

    # 5. Save Processed Dataset to production/data/processed/
    os.makedirs('production/data/processed', exist_ok=True)
    df_monthly.to_csv(processed_csv_path, index=False)
    print(f"Processed monthly data saved to: {processed_csv_path}")

    # 6. Generate standard 3-Panel Plot
    df_balaghat = df_monthly[df_monthly['region'] == 'Balaghat'].copy()
    df_bhandara = df_monthly[df_monthly['region'] == 'Bhandara'].copy()

    fig, axes = plt.subplots(3, 1, figsize=(14, 12), sharex=True)

    # Subplot 1: Precipitation & Moving Average
    axes[0].plot(df_balaghat['date'], df_balaghat['rainfall_mm'], label='Balaghat Monthly Rain (mm)', color='#1f77b4', alpha=0.6, linewidth=1.5)
    axes[0].plot(df_balaghat['date'], df_balaghat['rainfall_3month_avg'], label='Balaghat 3-Mo Avg', color='#00008b', linewidth=2, linestyle='--')
    axes[0].plot(df_bhandara['date'], df_bhandara['rainfall_mm'], label='Bhandara Monthly Rain (mm)', color='#ff7f0e', alpha=0.6, linewidth=1.5)
    axes[0].plot(df_bhandara['date'], df_bhandara['rainfall_3month_avg'], label='Bhandara 3-Mo Avg', color='#8b0000', linewidth=2, linestyle=':')
    axes[0].set_title('Monthly Precipitation & 3-Month Rolling Average (2018–2025)', fontsize=12)
    axes[0].set_ylabel('Rainfall (mm)', fontsize=10)
    axes[0].legend(loc='upper right', ncol=2)
    axes[0].grid(True, linestyle=':', alpha=0.6)

    # Subplot 2: Temperatures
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

    axes[2].xaxis.set_major_locator(mdates.YearLocator())
    axes[2].xaxis.set_major_formatter(mdates.DateFormatter('%Y'))
    fig.autofmt_xdate()

    plt.tight_layout()

    # Save to production/outputs/
    os.makedirs('production/outputs', exist_ok=True)
    plt.savefig(output_graph_path, dpi=300)
    print(f"Graph successfully rendered and saved to: {output_graph_path}")

if __name__ == "__main__":
    process_and_visualize()