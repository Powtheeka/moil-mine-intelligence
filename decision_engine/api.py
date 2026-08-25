from fastapi import FastAPI
from pydantic import BaseModel

from services.recommend import recommend_best_action

app = FastAPI(title="MOIL Decision Engine")


class Scenario(BaseModel):
    rainfall_level: str
    downtime: int
    availability: int
    blasting_delay: int


@app.get("/")
def home():
    return {"message": "MOIL Decision Engine Running"}


@app.post("/recommend")
def recommend(data: Scenario):
    result = recommend_best_action(
        rainfall_level=data.rainfall_level,
        downtime=data.downtime,
        availability=data.availability,
        blasting_delay=data.blasting_delay
    )

    actions = []

    for action, enabled in result["actions"].items():
        if enabled:
            actions.append(action.replace("_", " ").title())

    return {
        "current_production": result["baseline"],
        "optimized_production": result["production"],
        "shortfall_reduction": result["improvement"],
        "risk_level": result["risk"],
        "recommended_actions": actions,
        "reasons": result["reasons"]
    }