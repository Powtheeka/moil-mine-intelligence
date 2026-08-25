import random
import pandas as pd
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parent.parent))

from config import *

rows = []

for i in range(4000):

    rainfall = random.choice(["LOW", "MEDIUM", "HIGH"])

    downtime = random.randint(0, 8)

    availability = random.randint(50, 100)

    blasting_delay = random.randint(0, 4)

    predicted = (
        TARGET_PRODUCTION
        - RAINFALL_IMPACT[rainfall]
        - downtime * DOWNTIME_PENALTY
        - blasting_delay * BLASTING_DELAY_PENALTY
        + (availability - 50) * 12
    )

    predicted = max(5000, min(predicted, 10000))

    reduce = random.randint(0,1)
    redeploy = random.randint(0,1)
    blast = random.randint(0,1)
    schedule = random.randint(0,1)

    improvement = 0

    if reduce:
        improvement += ACTION_EFFECTS["reduce_downtime"]

    if redeploy:
        improvement += ACTION_EFFECTS["redeploy_equipment"]

    if blast:
        improvement += ACTION_EFFECTS["optimize_blasting"]

    if schedule:
        improvement += ACTION_EFFECTS["adjust_schedule"]

    resulting = min(predicted + improvement, TARGET_PRODUCTION)

    rows.append({
        "production_target": TARGET_PRODUCTION,
        "predicted_production": predicted,
        "rainfall_level": rainfall,
        "equipment_downtime": downtime,
        "equipment_availability": availability,
        "blasting_delay": blasting_delay,
        "action_reduce_downtime": reduce,
        "action_redeploy_equipment": redeploy,
        "action_optimize_blasting": blast,
        "action_adjust_schedule": schedule,
        "resulting_production": resulting,
        "shortfall_reduction": resulting - predicted
    })

df = pd.DataFrame(rows)

df.to_csv("data/operational_scenarios.csv", index=False)

print("Dataset created successfully!")
