from services.simulator import predict_production

result = predict_production(
    rainfall_level="HIGH",
    downtime=6,
    availability=58,
    blasting_delay=3,
    redeploy_equipment=True,
    optimize_blasting=True
)

print("Predicted Production:", result)