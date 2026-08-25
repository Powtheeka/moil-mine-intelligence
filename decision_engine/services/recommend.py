import itertools
from services.simulator import predict_production

ACTION_NAMES = [
    "reduce_downtime",
    "redeploy_equipment",
    "optimize_blasting",
    "adjust_schedule"
]

def recommend_best_action(
    rainfall_level,
    downtime,
    availability,
    blasting_delay
):

    baseline = predict_production(
        rainfall_level=rainfall_level,
        downtime=downtime,
        availability=availability,
        blasting_delay=blasting_delay
    )

    best = None

    for combination in itertools.product([False, True], repeat=4):

        actions = dict(zip(ACTION_NAMES, combination))

        production = predict_production(
            rainfall_level=rainfall_level,
            downtime=downtime,
            availability=availability,
            blasting_delay=blasting_delay,
            **actions
        )

        if best is None or production > best["production"]:
            best = {
                "actions": actions,
                "production": production
            }

    improvement = best["production"] - baseline

    reasons = []

    if rainfall_level == "HIGH":
        reasons.append("Heavy rainfall is reducing operational efficiency.")

    if downtime >= 5:
        reasons.append("Equipment downtime exceeds the safe threshold.")

    if availability < 60:
        reasons.append("Equipment availability is critically low.")

    if blasting_delay >= 2:
        reasons.append("Blasting delay is affecting ore extraction.")

    if baseline >= 9000:
        risk = "LOW"
    elif baseline >= 8000:
        risk = "MEDIUM"
    else:
        risk = "HIGH"

    return {
        "baseline": baseline,
        "production": best["production"],
        "improvement": improvement,
        "risk": risk,
        "actions": best["actions"],
        "reasons": reasons
    }