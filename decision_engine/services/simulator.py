import sys
from pathlib import Path

# Allows importing config.py
sys.path.append(str(Path(__file__).resolve().parent.parent))

from config import *

def predict_production(
    rainfall_level,
    downtime,
    availability,
    blasting_delay,
    reduce_downtime=False,
    redeploy_equipment=False,
    optimize_blasting=False,
    adjust_schedule=False
):

    production = (
        TARGET_PRODUCTION
        - RAINFALL_IMPACT[rainfall_level]
        - downtime * DOWNTIME_PENALTY
        - blasting_delay * BLASTING_DELAY_PENALTY
        + (availability - 50) * 12
    )

    if reduce_downtime:
        production += ACTION_EFFECTS["reduce_downtime"]

    if redeploy_equipment:
        production += ACTION_EFFECTS["redeploy_equipment"]

    if optimize_blasting:
        production += ACTION_EFFECTS["optimize_blasting"]

    if adjust_schedule:
        production += ACTION_EFFECTS["adjust_schedule"]

    production = min(production, TARGET_PRODUCTION)
    production = max(production, 5000)

    return int(production)