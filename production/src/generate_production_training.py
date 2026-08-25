import pandas as pd
import numpy as np
from pathlib import Path


# ============================================================
# 1. FILE PATHS
# ============================================================

BASE_DIR = Path(__file__).resolve().parents[1]

IBM_FILE = (
    BASE_DIR
    / "data"
    / "processed"
    / "ibm_manganese_monthly.csv"
)

OUTPUT_FILE = (
    BASE_DIR
    / "data"
    / "raw"
    / "historical_context.csv"
)


# ============================================================
# 2. RANDOM NUMBER GENERATOR
# ============================================================

rng = np.random.default_rng(42)


# ============================================================
# 3. SYNTHETIC MOIL MINE REFERENCES
#
# No separate mine CSV is required.
# These are synthetic mine identifiers used only to create
# mine-level training scenarios.
# ============================================================

mines = pd.DataFrame([
    {
        "mine_name": "MP_MINE_01",
        "state": "Madhya Pradesh",
        "district": "Balaghat"
    },
    {
        "mine_name": "MP_MINE_02",
        "state": "Madhya Pradesh",
        "district": "Balaghat"
    },
    {
        "mine_name": "MP_MINE_03",
        "state": "Madhya Pradesh",
        "district": "Balaghat"
    },
    {
        "mine_name": "MP_MINE_04",
        "state": "Madhya Pradesh",
        "district": "Balaghat"
    },
    {
        "mine_name": "MP_MINE_05",
        "state": "Madhya Pradesh",
        "district": "Balaghat"
    },
    {
        "mine_name": "MH_MINE_01",
        "state": "Maharashtra",
        "district": "Nagpur"
    },
    {
        "mine_name": "MH_MINE_02",
        "state": "Maharashtra",
        "district": "Nagpur"
    },
    {
        "mine_name": "MH_MINE_03",
        "state": "Maharashtra",
        "district": "Bhandara"
    },
    {
        "mine_name": "MH_MINE_04",
        "state": "Maharashtra",
        "district": "Bhandara"
    },
    {
        "mine_name": "MH_MINE_05",
        "state": "Maharashtra",
        "district": "Nagpur"
    },
])


# ============================================================
# 4. SCENARIOS
# ============================================================

scenarios = [
    "NORMAL",
    "LOW_EQUIPMENT_AVAILABILITY",
    "MODERATE_DOWNTIME",
    "HIGH_DOWNTIME",
    "MINOR_BLASTING_DELAY",
    "MODERATE_BLASTING_DELAY",
    "MAJOR_BLASTING_DELAY",
    "LIGHT_RAIN_DISRUPTION",
    "MODERATE_RAIN_DISRUPTION",
    "HEAVY_RAIN_DISRUPTION",
    "RAIN_PLUS_DOWNTIME",
    "RAIN_PLUS_BLASTING",
    "DOWNTIME_PLUS_BLASTING",
    "LOW_AVAILABILITY_PLUS_RAIN",
    "LOW_AVAILABILITY_PLUS_BLASTING",
    "HIGH_DOWNTIME_PLUS_RAIN",
    "HIGH_DOWNTIME_PLUS_BLASTING",
    "HEAVY_RAIN_PLUS_BLASTING",
    "HEAVY_RAIN_PLUS_DOWNTIME",
    "COMBINED_DISRUPTION",
    "OPTIMIZED_OPERATION",
    "HIGH_AVAILABILITY",
    "LOW_DOWNTIME",
    "FAST_RECOVERY",
    "PLANNED_MAINTENANCE",
]


# ============================================================
# 5. PRODUCTION IMPACT BY SCENARIO
# ============================================================

production_factors = {

    "NORMAL": (0.97, 1.03),

    "LOW_EQUIPMENT_AVAILABILITY": (0.78, 0.88),
    "MODERATE_DOWNTIME": (0.86, 0.94),
    "HIGH_DOWNTIME": (0.70, 0.84),

    "MINOR_BLASTING_DELAY": (0.92, 0.98),
    "MODERATE_BLASTING_DELAY": (0.86, 0.95),
    "MAJOR_BLASTING_DELAY": (0.78, 0.90),

    "LIGHT_RAIN_DISRUPTION": (0.90, 0.97),
    "MODERATE_RAIN_DISRUPTION": (0.82, 0.93),
    "HEAVY_RAIN_DISRUPTION": (0.68, 0.83),

    "RAIN_PLUS_DOWNTIME": (0.62, 0.78),
    "RAIN_PLUS_BLASTING": (0.70, 0.84),

    "DOWNTIME_PLUS_BLASTING": (0.65, 0.80),

    "LOW_AVAILABILITY_PLUS_RAIN": (0.58, 0.75),
    "LOW_AVAILABILITY_PLUS_BLASTING": (0.55, 0.72),

    "HIGH_DOWNTIME_PLUS_RAIN": (0.52, 0.70),
    "HIGH_DOWNTIME_PLUS_BLASTING": (0.50, 0.68),

    "HEAVY_RAIN_PLUS_BLASTING": (0.50, 0.68),
    "HEAVY_RAIN_PLUS_DOWNTIME": (0.45, 0.65),

    "COMBINED_DISRUPTION": (0.40, 0.60),

    "OPTIMIZED_OPERATION": (1.03, 1.10),
    "HIGH_AVAILABILITY": (1.00, 1.07),
    "LOW_DOWNTIME": (1.00, 1.06),
    "FAST_RECOVERY": (0.98, 1.05),
    "PLANNED_MAINTENANCE": (0.90, 0.98),
}


# ============================================================
# 6. EQUIPMENT AVAILABILITY RANGES
# ============================================================

availability_ranges = {

    "NORMAL": (0.92, 0.98),

    "LOW_EQUIPMENT_AVAILABILITY": (0.70, 0.82),
    "MODERATE_DOWNTIME": (0.82, 0.90),
    "HIGH_DOWNTIME": (0.65, 0.78),

    "MINOR_BLASTING_DELAY": (0.90, 0.96),
    "MODERATE_BLASTING_DELAY": (0.86, 0.94),
    "MAJOR_BLASTING_DELAY": (0.80, 0.90),

    "LIGHT_RAIN_DISRUPTION": (0.87, 0.95),
    "MODERATE_RAIN_DISRUPTION": (0.80, 0.91),
    "HEAVY_RAIN_DISRUPTION": (0.68, 0.82),

    "RAIN_PLUS_DOWNTIME": (0.65, 0.78),
    "RAIN_PLUS_BLASTING": (0.75, 0.87),

    "DOWNTIME_PLUS_BLASTING": (0.68, 0.82),

    "LOW_AVAILABILITY_PLUS_RAIN": (0.60, 0.75),
    "LOW_AVAILABILITY_PLUS_BLASTING": (0.58, 0.75),

    "HIGH_DOWNTIME_PLUS_RAIN": (0.55, 0.70),
    "HIGH_DOWNTIME_PLUS_BLASTING": (0.55, 0.70),

    "HEAVY_RAIN_PLUS_BLASTING": (0.58, 0.73),
    "HEAVY_RAIN_PLUS_DOWNTIME": (0.50, 0.68),

    "COMBINED_DISRUPTION": (0.45, 0.65),

    "OPTIMIZED_OPERATION": (0.96, 0.995),
    "HIGH_AVAILABILITY": (0.95, 0.99),
    "LOW_DOWNTIME": (0.94, 0.98),
    "FAST_RECOVERY": (0.91, 0.97),
    "PLANNED_MAINTENANCE": (0.85, 0.93),
}


# ============================================================
# 7. EQUIPMENT DOWNTIME RANGES
# ============================================================

downtime_ranges = {

    "NORMAL": (5, 18),

    "LOW_EQUIPMENT_AVAILABILITY": (35, 60),
    "MODERATE_DOWNTIME": (25, 42),
    "HIGH_DOWNTIME": (45, 75),

    "MINOR_BLASTING_DELAY": (8, 20),
    "MODERATE_BLASTING_DELAY": (12, 28),
    "MAJOR_BLASTING_DELAY": (20, 40),

    "LIGHT_RAIN_DISRUPTION": (12, 25),
    "MODERATE_RAIN_DISRUPTION": (20, 40),
    "HEAVY_RAIN_DISRUPTION": (40, 70),

    "RAIN_PLUS_DOWNTIME": (50, 80),
    "RAIN_PLUS_BLASTING": (30, 55),

    "DOWNTIME_PLUS_BLASTING": (45, 70),

    "LOW_AVAILABILITY_PLUS_RAIN": (50, 85),
    "LOW_AVAILABILITY_PLUS_BLASTING": (50, 85),

    "HIGH_DOWNTIME_PLUS_RAIN": (60, 90),
    "HIGH_DOWNTIME_PLUS_BLASTING": (60, 90),

    "HEAVY_RAIN_PLUS_BLASTING": (55, 85),
    "HEAVY_RAIN_PLUS_DOWNTIME": (65, 95),

    "COMBINED_DISRUPTION": (70, 100),

    "OPTIMIZED_OPERATION": (2, 8),
    "HIGH_AVAILABILITY": (3, 10),
    "LOW_DOWNTIME": (3, 10),
    "FAST_RECOVERY": (8, 18),
    "PLANNED_MAINTENANCE": (20, 35),
}


# ============================================================
# 8. BLASTING DELAY RANGES
# ============================================================

blasting_ranges = {

    "NORMAL": (2, 6),

    "LOW_EQUIPMENT_AVAILABILITY": (3, 8),
    "MODERATE_DOWNTIME": (3, 8),
    "HIGH_DOWNTIME": (4, 10),

    "MINOR_BLASTING_DELAY": (8, 15),
    "MODERATE_BLASTING_DELAY": (15, 25),
    "MAJOR_BLASTING_DELAY": (25, 40),

    "LIGHT_RAIN_DISRUPTION": (3, 8),
    "MODERATE_RAIN_DISRUPTION": (4, 10),
    "HEAVY_RAIN_DISRUPTION": (5, 12),

    "RAIN_PLUS_DOWNTIME": (5, 12),
    "RAIN_PLUS_BLASTING": (20, 35),

    "DOWNTIME_PLUS_BLASTING": (20, 35),

    "LOW_AVAILABILITY_PLUS_RAIN": (5, 12),
    "LOW_AVAILABILITY_PLUS_BLASTING": (25, 40),

    "HIGH_DOWNTIME_PLUS_RAIN": (6, 14),
    "HIGH_DOWNTIME_PLUS_BLASTING": (25, 45),

    "HEAVY_RAIN_PLUS_BLASTING": (25, 40),
    "HEAVY_RAIN_PLUS_DOWNTIME": (8, 15),

    "COMBINED_DISRUPTION": (25, 45),

    "OPTIMIZED_OPERATION": (1, 4),
    "HIGH_AVAILABILITY": (2, 5),
    "LOW_DOWNTIME": (2, 6),
    "FAST_RECOVERY": (3, 7),
    "PLANNED_MAINTENANCE": (2, 6),
}


# ============================================================
# 9. WORKING HOURS RANGES
# ============================================================

working_ranges = {

    "NORMAL": (230, 250),

    "LOW_EQUIPMENT_AVAILABILITY": (205, 240),
    "MODERATE_DOWNTIME": (205, 240),
    "HIGH_DOWNTIME": (195, 230),

    "MINOR_BLASTING_DELAY": (220, 245),
    "MODERATE_BLASTING_DELAY": (205, 235),
    "MAJOR_BLASTING_DELAY": (195, 225),

    "LIGHT_RAIN_DISRUPTION": (220, 240),
    "MODERATE_RAIN_DISRUPTION": (205, 230),
    "HEAVY_RAIN_DISRUPTION": (185, 215),

    "RAIN_PLUS_DOWNTIME": (190, 220),
    "RAIN_PLUS_BLASTING": (190, 220),

    "DOWNTIME_PLUS_BLASTING": (185, 215),

    "LOW_AVAILABILITY_PLUS_RAIN": (175, 205),
    "LOW_AVAILABILITY_PLUS_BLASTING": (175, 205),

    "HIGH_DOWNTIME_PLUS_RAIN": (170, 200),
    "HIGH_DOWNTIME_PLUS_BLASTING": (170, 200),

    "HEAVY_RAIN_PLUS_BLASTING": (170, 200),
    "HEAVY_RAIN_PLUS_DOWNTIME": (165, 195),

    "COMBINED_DISRUPTION": (160, 190),

    "OPTIMIZED_OPERATION": (245, 265),
    "HIGH_AVAILABILITY": (240, 260),
    "LOW_DOWNTIME": (240, 260),
    "FAST_RECOVERY": (235, 255),
    "PLANNED_MAINTENANCE": (220, 240),
}


# ============================================================
# 10. GENERATE OPERATIONAL CONDITIONS
# ============================================================

def generate_operational_conditions(scenario):

    availability = rng.uniform(
        *availability_ranges[scenario]
    )

    downtime = rng.uniform(
        *downtime_ranges[scenario]
    )

    blasting_delay = rng.uniform(
        *blasting_ranges[scenario]
    )

    working_hours = rng.uniform(
        *working_ranges[scenario]
    )

    return (
        availability,
        downtime,
        blasting_delay,
        working_hours
    )


# ============================================================
# 11. LOAD IBM DATA
# ============================================================

print()
print("=" * 70)
print("LOADING IBM DATA")
print("=" * 70)

if not IBM_FILE.exists():
    raise FileNotFoundError(
        f"IBM dataset not found:\n{IBM_FILE}"
    )

ibm = pd.read_csv(IBM_FILE)

print("IBM rows:", len(ibm))


# ============================================================
# 12. VALIDATE IBM DATA
# ============================================================

required_ibm_columns = {
    "year",
    "month",
    "state",
    "mineral",
    "production_tonnes",
}

missing_ibm = (
    required_ibm_columns
    - set(ibm.columns)
)

if missing_ibm:
    raise ValueError(
        f"Missing IBM columns: {missing_ibm}"
    )

if len(ibm) != 24:
    raise ValueError(
        f"Expected 24 IBM rows, found {len(ibm)}"
    )


# ============================================================
# 13. CLEAN IBM DATA
# ============================================================

ibm["year"] = (
    pd.to_numeric(
        ibm["year"],
        errors="raise"
    )
    .astype(int)
)

ibm["production_tonnes"] = (
    pd.to_numeric(
        ibm["production_tonnes"],
        errors="raise"
    )
)

ibm["month_number"] = (
    pd.to_datetime(
        ibm["month"],
        format="%B"
    )
    .dt.month
)


# ============================================================
# 14. CREATE 2018–2025 HISTORICAL BASE
# ============================================================

print()
print("=" * 70)
print("CREATING 2018–2025 BASE HISTORICAL DATA")
print("=" * 70)


historical_years = list(
    range(2018, 2026)
)


# 2025 is the reference year.
# Earlier years are generated synthetically using
# year-level scaling factors.
#
# These are NOT claimed to be official historical
# mine-level production values.

year_factors = {
    2018: 0.88,
    2019: 0.91,
    2020: 0.84,
    2021: 0.90,
    2022: 0.94,
    2023: 0.97,
    2024: 0.99,
    2025: 1.00,
}


base_rows = []


for year in historical_years:

    year_factor = year_factors[year]

    for _, ibm_row in ibm.iterrows():

        reference_production = float(
            ibm_row["production_tonnes"]
        )

        random_variation = rng.uniform(
            0.97,
            1.03
        )

        historical_production = (
            reference_production
            * year_factor
            * random_variation
        )

        base_rows.append({
            "year": year,
            "month": ibm_row["month"],
            "month_number":
                int(ibm_row["month_number"]),
            "state": ibm_row["state"],
            "mineral": ibm_row["mineral"],
            "production_tonnes":
                round(
                    historical_production,
                    3
                ),
        })


base_ibm = pd.DataFrame(
    base_rows
)


print(
    "Base rows:",
    len(base_ibm)
)

print(
    "Years:",
    sorted(
        base_ibm["year"].unique()
    )
)

print(
    "States:",
    sorted(
        base_ibm["state"].unique()
    )
)


# ============================================================
# 15. GENERATE CANDIDATE DATASET
# ============================================================

print()
print("=" * 70)
print("GENERATING CANDIDATE DATASET")
print("=" * 70)


candidate_rows = []


for _, ibm_row in base_ibm.iterrows():

    state = ibm_row["state"]

    state_mines = mines[
        mines["state"] == state
    ]

    if len(state_mines) == 0:
        raise ValueError(
            f"No synthetic mines found for state: {state}"
        )

    state_production = float(
        ibm_row["production_tonnes"]
    )

    mine_baseline = (
        state_production
        / len(state_mines)
    )

    for _, mine in state_mines.iterrows():

        mine_name = mine["mine_name"]
        district = mine["district"]

        for scenario in scenarios:

            (
                availability,
                downtime,
                blasting_delay,
                working_hours
            ) = generate_operational_conditions(
                scenario
            )

            production_factor = rng.uniform(
                *production_factors[scenario]
            )

            mine_variation = rng.uniform(
                0.95,
                1.05
            )

            actual_production = (
                mine_baseline
                * production_factor
                * mine_variation
            )

            production_target = (
                mine_baseline
                * 1.05
            )

            shortfall = (
                production_target
                - actual_production
            )

            shortfall_percent = (
                shortfall
                / production_target
            ) * 100

            if shortfall_percent <= 2:

                risk_level = "LOW"

            elif shortfall_percent <= 10:

                risk_level = "MEDIUM"

            else:

                risk_level = "HIGH"

            date_value = pd.Timestamp(
                year=int(ibm_row["year"]),
                month=int(
                    ibm_row["month_number"]
                ),
                day=1
            )

            candidate_rows.append({

                "date": date_value,

                "mine_id": mine_name,

                "region": state,

                "district": district,

                "ibm_state_production_tonnes":
                    round(
                        state_production,
                        2
                    ),

                "production_baseline":
                    round(
                        mine_baseline,
                        2
                    ),

                "production_target":
                    round(
                        production_target,
                        2
                    ),

                "equipment_availability":
                    round(
                        availability,
                        3
                    ),

                "equipment_downtime_hours":
                    round(
                        downtime,
                        2
                    ),

                "blasting_delay_hours":
                    round(
                        blasting_delay,
                        2
                    ),

                "working_hours":
                    round(
                        working_hours,
                        2
                    ),

                "scenario":
                    scenario,

                "actual_production":
                    round(
                        actual_production,
                        2
                    ),

                "shortfall":
                    round(
                        shortfall,
                        2
                    ),

                "shortfall_percent":
                    round(
                        shortfall_percent,
                        2
                    ),

                "risk_level":
                    risk_level,

                "data_type":
                    "synthetic",
            })


candidate_df = pd.DataFrame(
    candidate_rows
)


print(
    "Candidate rows:",
    len(candidate_df)
)


# ============================================================
# 16. VERIFY CANDIDATE DATE COVERAGE
# ============================================================

candidate_dates = pd.to_datetime(
    candidate_df["date"]
)

candidate_combinations = {
    (
        date.year,
        date.month
    )
    for date in candidate_dates
}


expected_combinations = {
    (year, month)
    for year in range(2018, 2026)
    for month in range(1, 13)
}


if candidate_combinations != expected_combinations:

    missing = (
        expected_combinations
        - candidate_combinations
    )

    raise ValueError(
        f"Candidate dataset is missing "
        f"year/month combinations: {missing}"
    )


# ============================================================
# 17. SAMPLE EXACTLY 3000 ROWS
#
# 96 year/month combinations.
#
# 3000 / 96 = 31 remainder 24
#
# Therefore:
# - 24 groups receive 32 rows
# - 72 groups receive 31 rows
#
# Every month from Jan 2018 through Dec 2025
# remains represented.
# ============================================================

print()
print("=" * 70)
print("SAMPLING EXACTLY 3000 ROWS")
print("=" * 70)


target_rows = 3000

number_of_groups = 96

base_per_group = (
    target_rows
    // number_of_groups
)

extra_rows = (
    target_rows
    - (
        base_per_group
        * number_of_groups
    )
)


print(
    "Year/month groups:",
    number_of_groups
)

print(
    "Base rows per group:",
    base_per_group
)

print(
    "Extra rows:",
    extra_rows
)


group_keys = sorted(
    candidate_df[
        ["date"]
    ]
    .drop_duplicates()["date"]
    .tolist()
)


sampled_parts = []


for group_index, date_value in enumerate(
    group_keys
):

    group_data = candidate_df[
        candidate_df["date"]
        == date_value
    ]

    sample_size = base_per_group

    if group_index < extra_rows:
        sample_size += 1

    if sample_size > len(group_data):

        raise ValueError(
            f"Not enough candidate rows for "
            f"{date_value.strftime('%Y-%B')}"
        )

    sampled_group = group_data.sample(
        n=sample_size,
        random_state=(
            1000
            + group_index
        )
    )

    sampled_parts.append(
        sampled_group
    )


df = pd.concat(
    sampled_parts,
    ignore_index=True
)


# ============================================================
# 18. SHUFFLE FINAL DATASET
# ============================================================

df = df.sample(
    frac=1,
    random_state=42
).reset_index(
    drop=True
)


# ============================================================
# 19. FORMAT DATE
# ============================================================

df["date"] = pd.to_datetime(
    df["date"]
)

df["date"] = df["date"].dt.strftime(
    "%Y-%B"
)


# ============================================================
# 20. FINAL REQUIRED COLUMN ORDER
# ============================================================

required_columns = [

    "date",

    "mine_id",

    "region",

    "district",

    "ibm_state_production_tonnes",

    "production_baseline",

    "production_target",

    "equipment_availability",

    "equipment_downtime_hours",

    "blasting_delay_hours",

    "working_hours",

    "scenario",

    "actual_production",

    "shortfall",

    "shortfall_percent",

    "risk_level",

    "data_type",
]


df = df[
    required_columns
]


# ============================================================
# 21. FINAL DATASET CHECK
# ============================================================

print()
print("=" * 70)
print("FINAL DATASET CHECK")
print("=" * 70)


print(
    "Final rows:",
    len(df)
)


missing_values = (
    df.isnull()
    .sum()
    .sum()
)


print(
    "Missing values:",
    missing_values
)


if len(df) != 3000:

    raise ValueError(
        f"Expected exactly 3000 rows, "
        f"but generated {len(df)}"
    )


if missing_values != 0:

    raise ValueError(
        "Dataset contains missing values."
    )


# ============================================================
# 22. DATE VALIDATION
# ============================================================

df_dates = pd.to_datetime(
    df["date"],
    format="%Y-%B"
)


minimum_date = df_dates.min()
maximum_date = df_dates.max()


print()
print(
    "Actual date range:",
    minimum_date.strftime("%Y-%B"),
    "to",
    maximum_date.strftime("%Y-%B")
)


if minimum_date != pd.Timestamp(
    "2018-01-01"
):

    raise ValueError(
        "January 2018 is missing."
    )


if maximum_date != pd.Timestamp(
    "2025-12-01"
):

    raise ValueError(
        "December 2025 is missing."
    )


# ============================================================
# 23. YEAR DISTRIBUTION
# ============================================================

year_distribution = (
    df_dates.dt.year
    .value_counts()
    .sort_index()
)


print()
print("Year distribution:")
print(
    year_distribution
)


expected_years = list(
    range(2018, 2026)
)

actual_years = sorted(
    year_distribution.index.tolist()
)


if actual_years != expected_years:

    raise ValueError(
        "Dataset does not contain every year "
        "from 2018 through 2025."
    )


# ============================================================
# 24. MONTH DISTRIBUTION
# ============================================================

month_distribution = (
    df_dates.dt.month
    .value_counts()
    .sort_index()
)


print()
print("Month distribution:")
print(
    month_distribution
)


expected_months = list(
    range(1, 13)
)

actual_months = sorted(
    month_distribution.index.tolist()
)


if actual_months != expected_months:

    raise ValueError(
        "Dataset does not contain all 12 months."
    )


# ============================================================
# 25. COMPLETE 96 MONTH CHECK
# ============================================================

print()
print(
    "Checking complete month coverage..."
)


actual_combinations = {
    (
        date.year,
        date.month
    )
    for date in df_dates
}


missing_combinations = (
    expected_combinations
    - actual_combinations
)


if missing_combinations:

    raise ValueError(
        "Missing year/month combinations: "
        f"{sorted(missing_combinations)}"
    )


print(
    "All 96 year/month combinations are present."
)


# ============================================================
# 26. STATE DISTRIBUTION
# ============================================================

print()
print("State distribution:")
print(
    df["region"].value_counts()
)


if df["region"].nunique() != 2:

    raise ValueError(
        "Expected exactly 2 states."
    )


# ============================================================
# 27. MINE DISTRIBUTION
# ============================================================

print()
print(
    "Number of mines:",
    df["mine_id"].nunique()
)

print()
print("Mine distribution:")
print(
    df["mine_id"].value_counts()
)


if df["mine_id"].nunique() != 10:

    raise ValueError(
        "Expected exactly 10 synthetic mines."
    )


# ============================================================
# 28. SCENARIO DISTRIBUTION
# ============================================================

print()
print(
    "Number of scenarios:",
    df["scenario"].nunique()
)

print()
print("Scenario distribution:")
print(
    df["scenario"].value_counts()
)


if df["scenario"].nunique() != 25:

    raise ValueError(
        "Expected exactly 25 scenarios."
    )


# ============================================================
# 29. RISK DISTRIBUTION
# ============================================================

print()
print("Risk levels:")
print(
    df["risk_level"].value_counts()
)


# ============================================================
# 30. DATA TYPE CHECK
# ============================================================

print()
print("Data types:")
print(
    df["data_type"].value_counts()
)


if not (
    df["data_type"]
    == "synthetic"
).all():

    raise ValueError(
        "All rows must be marked as synthetic."
    )


# ============================================================
# 31. COLUMN CHECK
# ============================================================

if list(df.columns) != required_columns:

    raise ValueError(
        "Final columns do not match "
        "the required schema."
    )


# ============================================================
# 32. SAVE FINAL DATASET
# ============================================================

OUTPUT_FILE.parent.mkdir(
    parents=True,
    exist_ok=True
)

df.to_csv(
    OUTPUT_FILE,
    index=False
)


# ============================================================
# 33. FINAL SUCCESS
# ============================================================

print()
print("=" * 70)
print("SUCCESS")
print("=" * 70)

print(
    "Generated exactly:",
    len(df),
    "rows"
)

print(
    "Years:",
    minimum_date.year,
    "-",
    maximum_date.year
)

print(
    "Actual date range:",
    minimum_date.strftime("%Y-%B"),
    "to",
    maximum_date.strftime("%Y-%B")
)

print(
    "States:",
    df["region"].nunique()
)

print(
    "Scenarios:",
    df["scenario"].nunique()
)

print(
    "Mines:",
    df["mine_id"].nunique()
)

print()
print("Output file:")
print(
    OUTPUT_FILE
)

print()
print("Final columns:")
print(
    list(df.columns)
)

print()
print("First 5 rows:")
print(
    df.head().to_string(
        index=False
    )
)

print()
print("=" * 70)
print("DATASET GENERATION COMPLETE")
print("=" * 70)