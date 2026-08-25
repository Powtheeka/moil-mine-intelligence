import os
import numpy as np
import pandas as pd

from catboost import CatBoostClassifier

from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    roc_auc_score,
    average_precision_score
)


# ==========================================
# PATHS
# ==========================================

INPUT_FILE = (
    "outputs/prospectivity_dataset.csv"
)

MODEL_OUTPUT = (
    "models/prospectivity_catboost_spatial.cbm"
)

RESULTS_OUTPUT = (
    "outputs/catboost_spatial_test_results.csv"
)


# ==========================================
# LOAD DATASET
# ==========================================

print("Loading prospectivity dataset...")

df = pd.read_csv(
    INPUT_FILE
)

print(
    f"Total samples: {len(df)}"
)


# ==========================================
# FEATURES
# ==========================================

features = [

    "elevation_m",

    "slope_degrees",

    "aspect_degrees",

    "terrain_ruggedness",

    "avg_precipitation_mm_day",

    "avg_temperature_c"

]

target = "label"


print("\nFeatures used:")

for feature in features:

    print(
        f" - {feature}"
    )


# ==========================================
# CREATE SPATIAL REGIONS
# ==========================================

print(
    "\nCreating spatial regions..."
)


# Divide the study area into
# geographic blocks using longitude

longitude_threshold = (
    df["longitude"].median()
)


print(
    f"Longitude threshold: "
    f"{longitude_threshold:.4f}"
)


# West side = training
# East side = testing

train_df = df[
    df["longitude"]
    <= longitude_threshold
].copy()


test_df = df[
    df["longitude"]
    > longitude_threshold
].copy()


print(
    "\n=============================="
)

print(
    "SPATIAL DATA SPLIT"
)

print(
    "=============================="
)


print(
    f"Training samples: "
    f"{len(train_df)}"
)

print(
    f"Test samples: "
    f"{len(test_df)}"
)


print(
    "\nTraining class distribution:"
)

print(
    train_df[target]
    .value_counts()
)


print(
    "\nTest class distribution:"
)

print(
    test_df[target]
    .value_counts()
)


# ==========================================
# PREPARE FEATURES
# ==========================================

X_train = train_df[
    features
]

y_train = train_df[
    target
]


X_test = test_df[
    features
]

y_test = test_df[
    target
]


# ==========================================
# CLASS WEIGHT
# ==========================================

negative_samples = (
    (y_train == 0).sum()
)

positive_samples = (
    (y_train == 1).sum()
)


positive_class_weight = (
    negative_samples
    /
    positive_samples
)


print(
    f"\nPositive class weight: "
    f"{positive_class_weight:.2f}"
)


# ==========================================
# TRAIN CATBOOST MODEL
# ==========================================

print(
    "\nTraining CatBoost "
    "with spatial split..."
)


model = CatBoostClassifier(

    iterations=500,

    learning_rate=0.05,

    depth=6,

    loss_function="Logloss",

    eval_metric="AUC",

    class_weights=[
        1,
        positive_class_weight
    ],

    random_seed=42,

    verbose=50,

    early_stopping_rounds=50

)


model.fit(

    X_train,

    y_train,

    eval_set=(
        X_test,
        y_test
    ),

    use_best_model=True

)


# ==========================================
# PREDICTIONS
# ==========================================

predicted_probabilities = (
    model.predict_proba(
        X_test
    )[:, 1]
)


predicted_labels = (
    predicted_probabilities
    >= 0.5
).astype(int)


# ==========================================
# MODEL EVALUATION
# ==========================================

print(
    "\n=============================="
)

print(
    "SPATIAL MODEL EVALUATION"
)

print(
    "=============================="
)


print(
    "\nClassification Report:"
)

print(
    classification_report(
        y_test,
        predicted_labels,
        digits=4
    )
)


conf_matrix = confusion_matrix(
    y_test,
    predicted_labels
)


print(
    "\nConfusion Matrix:"
)

print(
    conf_matrix
)


roc_auc = roc_auc_score(
    y_test,
    predicted_probabilities
)


average_precision = (
    average_precision_score(
        y_test,
        predicted_probabilities
    )
)


print(
    f"\nSpatial ROC-AUC: "
    f"{roc_auc:.4f}"
)


print(
    f"Spatial Average Precision: "
    f"{average_precision:.4f}"
)


# ==========================================
# SAVE TEST RESULTS
# ==========================================

results_df = test_df[
    [
        "sample_id",
        "latitude",
        "longitude",
        "label"
    ]
].copy()


results_df[
    "predicted_probability"
] = predicted_probabilities


results_df[
    "predicted_label"
] = predicted_labels


os.makedirs(
    "outputs",
    exist_ok=True
)


results_df.to_csv(
    RESULTS_OUTPUT,
    index=False
)


print(
    f"\nTest results saved to:\n"
    f"{RESULTS_OUTPUT}"
)


# ==========================================
# FEATURE IMPORTANCE
# ==========================================

importance_df = pd.DataFrame({

    "feature": features,

    "importance":
        model.get_feature_importance()

})


importance_df = (
    importance_df
    .sort_values(
        by="importance",
        ascending=False
    )
)


print(
    "\n=============================="
)

print(
    "FEATURE IMPORTANCE"
)

print(
    "=============================="
)


print(
    importance_df
    .to_string(
        index=False
    )
)


# ==========================================
# SAVE MODEL
# ==========================================

os.makedirs(
    "models",
    exist_ok=True
)


model.save_model(
    MODEL_OUTPUT
)


print(
    f"\nModel saved to:\n"
    f"{MODEL_OUTPUT}"
)


print(
    "\nSpatial CatBoost "
    "training completed successfully!"
)