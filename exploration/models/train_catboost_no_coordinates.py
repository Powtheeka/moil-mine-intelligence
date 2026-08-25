import os
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    roc_auc_score,
    average_precision_score
)

from catboost import CatBoostClassifier


# ==========================================
# PATHS
# ==========================================

INPUT_FILE = "outputs/prospectivity_dataset.csv"

MODEL_OUTPUT = (
    "models/prospectivity_catboost_no_coordinates.cbm"
)

RESULTS_OUTPUT = (
    "outputs/catboost_no_coordinates_test_results.csv"
)


# ==========================================
# LOAD DATA
# ==========================================

print("Loading prospectivity dataset...")

df = pd.read_csv(INPUT_FILE)

print(
    f"Total samples: {len(df)}"
)


# ==========================================
# DEFINE FEATURES AND TARGET
# ==========================================

# Coordinates intentionally excluded
# to test terrain + environmental
# predictive capability

feature_columns = [

    "elevation_m",

    "slope_degrees",

    "aspect_degrees",

    "terrain_ruggedness",

    "avg_precipitation_mm_day",

    "avg_temperature_c"
]


X = df[
    feature_columns
]

y = df[
    "label"
]

sample_ids = df[
    "sample_id"
]


print("\nFeatures used:")

for feature in feature_columns:

    print(" -", feature)


print("\nClass distribution:")

print(
    y.value_counts()
)


# ==========================================
# TRAIN / TEST SPLIT
# ==========================================

X_train, X_test, y_train, y_test, ids_train, ids_test = (
    train_test_split(

        X,
        y,
        sample_ids,

        test_size=0.20,

        random_state=42,

        stratify=y
    )
)


print("\n==============================")
print("DATA SPLIT")
print("==============================")

print(
    f"Training samples: {len(X_train)}"
)

print(
    f"Test samples: {len(X_test)}"
)


# ==========================================
# CLASS WEIGHTS
# ==========================================

negative_count = (
    y_train == 0
).sum()

positive_count = (
    y_train == 1
).sum()

positive_weight = (
    negative_count
    /
    positive_count
)


print(
    f"\nPositive class weight: "
    f"{positive_weight:.2f}"
)


# ==========================================
# CREATE MODEL
# ==========================================

print(
    "\nTraining CatBoost model "
    "without coordinates..."
)


model = CatBoostClassifier(

    iterations=500,

    depth=6,

    learning_rate=0.05,

    loss_function="Logloss",

    eval_metric="AUC",

    class_weights={
        0: 1,
        1: positive_weight
    },

    random_seed=42,

    verbose=50,

    early_stopping_rounds=50
)


# ==========================================
# TRAIN MODEL
# ==========================================

model.fit(

    X_train,
    y_train,

    eval_set=(
        X_test,
        y_test
    ),

    verbose=50
)


# ==========================================
# PREDICTIONS
# ==========================================

y_pred = model.predict(
    X_test
).astype(int).flatten()


y_prob = model.predict_proba(
    X_test
)[:, 1]


# ==========================================
# EVALUATION
# ==========================================

print("\n==============================")
print("MODEL EVALUATION")
print("==============================")


print("\nClassification Report:")

print(
    classification_report(

        y_test,

        y_pred,

        digits=4
    )
)


print("\nConfusion Matrix:")

print(
    confusion_matrix(

        y_test,

        y_pred
    )
)


roc_auc = roc_auc_score(

    y_test,

    y_prob
)


average_precision = (
    average_precision_score(

        y_test,

        y_prob
    )
)


print(
    f"\nROC-AUC: "
    f"{roc_auc:.4f}"
)


print(
    f"Average Precision: "
    f"{average_precision:.4f}"
)


# ==========================================
# SAVE TEST RESULTS
# ==========================================

results_df = pd.DataFrame({

    "sample_id":
        ids_test.values,

    "actual_label":
        y_test.values,

    "predicted_label":
        y_pred,

    "prospectivity_score":
        y_prob
})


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

    "feature":
        feature_columns,

    "importance":
        model.get_feature_importance()
})


importance_df = importance_df.sort_values(

    by="importance",

    ascending=False
)


print("\n==============================")
print("FEATURE IMPORTANCE")
print("==============================")


print(
    importance_df.to_string(

        index=False
    )
)


importance_df.to_csv(

    "outputs/catboost_no_coordinates_feature_importance.csv",

    index=False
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
    "\nCatBoost training without "
    "coordinates completed successfully!"
)