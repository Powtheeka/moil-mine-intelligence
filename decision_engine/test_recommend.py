from services.recommend import recommend_best_action

result = recommend_best_action(
    rainfall_level="HIGH",
    downtime=6,
    availability=58,
    blasting_delay=3
)

print("\n===== BEST STRATEGY =====")

print("Predicted Production:", result["production"])

print("\nRecommended Actions:")

for action, enabled in result["actions"].items():
    if enabled:
        print("-", action.replace("_", " ").title())