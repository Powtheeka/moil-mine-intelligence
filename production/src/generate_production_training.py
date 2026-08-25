import pandas as pd
import numpy as np
from pathlib import Path


# ============================================================
# 1. FILE PATHS
# ============================================================

BASE_DIR = Path(__file__).resolve().parents[1]

IBM_FILE = BASE_DIR / "data" / "processed" / "ibm_manganese_monthly.csv"
MINE_FILE = BASE_DIR / "data" / "processed" / "moil_mine_reference.csv"
OUTPUT_FILE = BASE_DIR / "data" / "processed" / "production_training.csv"


# ============================================================
# 2. LOAD REAL DATA
# ============================================================

ibm = pd.read_csv(IBM_FILE)
mines = pd.read_csv(MINE_FILE)

print("IBM rows:", len(ibm))
print("Mine rows:", len(mines))


# ============================================================
# 3. VALIDATE INPUT DATA
# ============================================================

if len(ibm) != 24:
    raise ValueError(
        f"Expected 24 IBM rows, but found {len(ibm)}"
    )

if len(mines) != 10:
    raise ValueError(
        f"Expected 10 mines, but found {len(mines)}"
    )


required_ibm_columns = {
    "year",
    "month",
    "state",
    "mineral",
    "production_tonnes",
}

missing_ibm = required_ibm_columns - set(ibm.columns)

if missing_ibm:
    raise ValueError(
        f"Missing IBM columns: {missing_ibm}"
    )


required_mine_columns = {
    "mine_name",
    "state",
    "district",
}

missing_mine = required_mine_columns - set(mines.columns)

if missing_mine:
    raise ValueError(
        f"Missing mine columns: {missing_mine}"
    )


# ============================================================
# 4. RANDOM NUMBER GENERATOR
# ============================================================

rng = np.random.default_rng(42)


# ============================================================
# 5. SCENARIOS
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
# 6. PRODUCTION IMPACT BY SCENARIO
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
# 7. EQUIPMENT AVAILABILITY RANGES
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
# 8. OPERATIONAL CONDITION GENERATOR
# ============================================================

def generate_operational_conditions(scenario):

    # --------------------------------------------------------
    # Equipment availability
    # --------------------------------------------------------

    availability = rng.uniform(
        *availability_ranges[scenario]
    )

    # --------------------------------------------------------
    # Equipment downtime
    # --------------------------------------------------------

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

    downtime = rng.uniform(
        *downtime_ranges[scenario]
    )

    # --------------------------------------------------------
    # Blasting delay
    # --------------------------------------------------------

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

    blasting_delay = rng.uniform(
        *blasting_ranges[scenario]
    )

    # --------------------------------------------------------
    # Working hours
    # --------------------------------------------------------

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

    working_hours = rng.uniform(
        *working_ranges[scenario]
    )

    return (
        availability,
        downtime,
        blasting_delay,
        working_hours,
    )


# ============================================================
# 9. GENERATE DATA
# ============================================================

rows = []

for _, ibm_row in ibm.iterrows():

    state = ibm_row["state"]

    # Get mines belonging to the IBM state
    state_mines = mines[
        mines["state"] == state
    ]

    if len(state_mines) == 0:
        print(
            f"WARNING: No MOIL mines found for {state}"
        )
        continue

    state_production = float(
        ibm_row["production_tonnes"]
    )

    # Synthetic baseline allocation.
    # This is NOT published mine-level production.
    mine_baseline = (
        state_production / len(state_mines)
    )

    for _, mine in state_mines.iterrows():

        mine_name = mine["mine_name"]
        district = mine["district"]

        for scenario in scenarios:

            (
                availability,
                downtime,
                blasting_delay,
                working_hours,
            ) = generate_operational_conditions(
                scenario
            )

            # Production impact
            factor = rng.uniform(
                *production_factors[scenario]
            )

            # Small random mine variation
            mine_variation = rng.uniform(
                0.95,
                1.05
            )

            # Final synthetic production
            actual_production = (
                mine_baseline
                * factor
                * mine_variation
            )

            # Target is 5% above synthetic baseline
            production_target = (
                mine_baseline * 1.05
            )

            # Production shortfall
            shortfall = (
                production_target
                - actual_production
            )

            shortfall_percent = (
                shortfall
                / production_target
            ) * 100

            # ------------------------------------------------
            # Risk classification
            # ------------------------------------------------

            if shortfall_percent <= 2:
                risk_level = "LOW"

            elif shortfall_percent <= 10:
                risk_level = "MEDIUM"

            else:
                risk_level = "HIGH"

            # ------------------------------------------------
            # Date
            # ------------------------------------------------

            date = (
                f"{int(ibm_row['year'])}-"
                f"{ibm_row['month']}"
            )

            # ------------------------------------------------
            # Add row
            # ------------------------------------------------

            rows.append({
                "date": date,
                "mine_id": mine_name,
                "region": state,
                "district": district,

                "ibm_state_production_tonnes":
                    round(state_production, 2),

                "production_baseline":
                    round(mine_baseline, 2),

                "production_target":
                    round(production_target, 2),

                "equipment_availability":
                    round(availability, 3),

                "equipment_downtime_hours":
                    round(downtime, 2),

                "blasting_delay_hours":
                    round(blasting_delay, 2),

                "working_hours":
                    round(working_hours, 2),

                "scenario":
                    scenario,

                "actual_production":
                    round(actual_production, 2),

                "shortfall":
                    round(shortfall, 2),

                "shortfall_percent":
                    round(shortfall_percent, 2),

                "risk_level":
                    risk_level,

                "data_type":
                    "synthetic",
            })


# ============================================================
# 10. CREATE DATAFRAME
# ============================================================

df = pd.DataFrame(rows)


# ============================================================
# 11. DATASET VALIDATION
# ============================================================

expected_rows = (
    24
    * 10
    * 25
)

print()
print("=" * 60)
print("DATASET CHECK")
print("=" * 60)

print("Expected rows:", expected_rows)
print("Generated rows:", len(df))


if len(df) != 3000:
    raise ValueError(
        f"Expected exactly 3000 rows, "
        f"but generated {len(df)}"
    )


# ------------------------------------------------------------
# Check missing values
# ------------------------------------------------------------

missing_values = df.isnull().sum().sum()

print(
    "Missing values:",
    missing_values
)

if missing_values != 0:
    raise ValueError(
        "Dataset contains missing values."
    )


# ------------------------------------------------------------
# Check mine count
# ------------------------------------------------------------

print()
print("Number of mines:", df["mine_id"].nunique())

print()
print("Mines:")
print(
    df["mine_id"]
    .unique()
)


# ------------------------------------------------------------
# Check scenario count
# ------------------------------------------------------------

print()
print(
    "Number of scenarios:",
    df["scenario"].nunique()
)

print()
print("Scenario counts:")
print(
    df["scenario"]
    .value_counts()
)


# ------------------------------------------------------------
# Check risk levels
# ------------------------------------------------------------

print()
print("Risk levels:")
print(
    df["risk_level"]
    .value_counts()
)


# ============================================================
# 12. SAVE DATASET
# ============================================================

df.to_csv(
    OUTPUT_FILE,
    index=False
)


# ============================================================
# 13. FINAL OUTPUT
# ============================================================

print()
print("=" * 60)
print("SUCCESS")
print("=" * 60)

print(
    "Generated rows:",
    len(df)
)

print(
    "Output file:"
)

print(
    OUTPUT_FILE
)

print()
print("First 5 rows:")

print(
    df.head().to_string(
        index=False
    )
)