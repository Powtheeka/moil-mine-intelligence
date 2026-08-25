import os
import random
import numpy as np
import pandas as pd
import torch
import torch.nn as nn

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score
)


# ===================================
# 1. SETTINGS
# ===================================

SEED = 42

HIDDEN_DIM = 64
LEARNING_RATE = 0.01
WEIGHT_DECAY = 1e-4

MAX_EPOCHS = 500
PATIENCE = 50


# ===================================
# 2. SET RANDOM SEED
# ===================================

def set_seed(seed):

    random.seed(seed)
    np.random.seed(seed)

    torch.manual_seed(seed)

    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


set_seed(SEED)


# ===================================
# 3. FILE PATHS
# ===================================

GRAPH_PATH = "outputs/dataset1_graph.pt"

METADATA_PATH = "outputs/dataset1_metadata.csv"

MODEL_PATH = "outputs/best_gnn_model.pt"

RESULTS_PATH = "outputs/gnn_test_results.csv"


# ===================================
# 4. DEVICE
# ===================================

device = torch.device(
    "cuda" if torch.cuda.is_available()
    else "cpu"
)

print("Using device:", device)


# ===================================
# 5. LOAD GRAPH
# ===================================

print("\nLoading graph...")

graph = torch.load(
    GRAPH_PATH,
    weights_only=False
)

X = graph["x"].clone()

edge_index = graph["edge_index"]

y = graph["y"].clone()

sample_ids = graph["sample_ids"]

print("Nodes:", X.shape[0])

print(
    "Input feature dimension:",
    X.shape[1]
)


# ===================================
# 6. CREATE TRAIN / VAL / TEST SPLIT
# ===================================

num_nodes = X.shape[0]

all_indices = np.arange(num_nodes)


# First:
# 70% training
# 30% temporary

train_indices, temp_indices = train_test_split(
    all_indices,
    test_size=0.30,
    random_state=SEED
)


# Split remaining 30% equally:
# 15% validation
# 15% testing

val_indices, test_indices = train_test_split(
    temp_indices,
    test_size=0.50,
    random_state=SEED
)


train_indices = np.array(train_indices)

val_indices = np.array(val_indices)

test_indices = np.array(test_indices)


print("\nDataset split:")

print("Training nodes:", len(train_indices))

print("Validation nodes:", len(val_indices))

print("Test nodes:", len(test_indices))


# ===================================
# 7. SCALE COORDINATES
# ===================================

# In dataset1_features.csv,
# latitude and longitude are the
# first two actual features.

coordinate_indices = [0, 1]

scaler = StandardScaler()


# Fit ONLY on training coordinates

train_coordinates = (
    X[
        train_indices
    ][:, coordinate_indices]
    .cpu()
    .numpy()
)


scaler.fit(
    train_coordinates
)


# Transform all coordinates
# using training-fitted scaler

all_coordinates = (
    X[:, coordinate_indices]
    .cpu()
    .numpy()
)


scaled_coordinates = scaler.transform(
    all_coordinates
)


X[:, coordinate_indices] = torch.tensor(
    scaled_coordinates,
    dtype=torch.float
)


print(
    "\nCoordinates scaled using training data only."
)


# ===================================
# 8. SCALE TARGET
# ===================================

target_scaler = StandardScaler()


train_targets = (
    y[train_indices]
    .cpu()
    .numpy()
)


target_scaler.fit(
    train_targets
)


scaled_targets = target_scaler.transform(
    y.cpu().numpy()
)


y_scaled = torch.tensor(
    scaled_targets,
    dtype=torch.float
)


print(
    "Target scaled using training data only."
)


# ===================================
# 9. BUILD NORMALIZED ADJACENCY
# ===================================

print("\nBuilding normalized adjacency matrix...")


# Add reverse edges so the graph
# becomes undirected.

reverse_edges = torch.stack(
    [
        edge_index[1],
        edge_index[0]
    ]
)


all_edges = torch.cat(
    [
        edge_index,
        reverse_edges
    ],
    dim=1
)


# Add self-loops

self_loops = torch.arange(
    num_nodes,
    dtype=torch.long
)


self_loops = torch.stack(
    [
        self_loops,
        self_loops
    ]
)


all_edges = torch.cat(
    [
        all_edges,
        self_loops
    ],
    dim=1
)


# Build dense adjacency matrix

adjacency = torch.zeros(
    (
        num_nodes,
        num_nodes
    ),
    dtype=torch.float
)


adjacency[
    all_edges[0],
    all_edges[1]
] = 1.0


# Calculate degree

degree = adjacency.sum(
    dim=1
)


# D^(-1/2)

degree_inv_sqrt = torch.pow(
    degree,
    -0.5
)


# Safety check

degree_inv_sqrt[
    torch.isinf(degree_inv_sqrt)
] = 0.0


# Normalized adjacency:
#
# D^(-1/2) A D^(-1/2)

normalized_adjacency = (
    degree_inv_sqrt.unsqueeze(1)
    *
    adjacency
    *
    degree_inv_sqrt.unsqueeze(0)
)


print(
    "Normalized adjacency created."
)


# ===================================
# 10. DEFINE GCN LAYER
# ===================================

class GCNLayer(nn.Module):

    def __init__(
        self,
        input_dim,
        output_dim
    ):

        super().__init__()

        self.linear = nn.Linear(
            input_dim,
            output_dim
        )


    def forward(
        self,
        x,
        adjacency
    ):

        x = torch.matmul(
            adjacency,
            x
        )

        x = self.linear(x)

        return x


# ===================================
# 11. DEFINE GCN MODEL
# ===================================

class GCN(nn.Module):

    def __init__(
        self,
        input_dim,
        hidden_dim
    ):

        super().__init__()

        self.gcn1 = GCNLayer(
            input_dim,
            hidden_dim
        )

        self.gcn2 = GCNLayer(
            hidden_dim,
            1
        )

        self.relu = nn.ReLU()

        self.dropout = nn.Dropout(
            p=0.2
        )


    def forward(
        self,
        x,
        adjacency
    ):

        x = self.gcn1(
            x,
            adjacency
        )

        x = self.relu(x)

        x = self.dropout(x)

        x = self.gcn2(
            x,
            adjacency
        )

        return x


# ===================================
# 12. MOVE DATA TO DEVICE
# ===================================

X = X.to(device)

y_scaled = y_scaled.to(device)

normalized_adjacency = (
    normalized_adjacency
    .to(device)
)


train_indices_tensor = torch.tensor(
    train_indices,
    dtype=torch.long
).to(device)


val_indices_tensor = torch.tensor(
    val_indices,
    dtype=torch.long
).to(device)


test_indices_tensor = torch.tensor(
    test_indices,
    dtype=torch.long
).to(device)


# ===================================
# 13. CREATE MODEL
# ===================================

model = GCN(
    input_dim=X.shape[1],
    hidden_dim=HIDDEN_DIM
).to(device)


criterion = nn.MSELoss()


optimizer = torch.optim.Adam(
    model.parameters(),
    lr=LEARNING_RATE,
    weight_decay=WEIGHT_DECAY
)


# ===================================
# 14. TRAINING
# ===================================

print("\nStarting GNN training...\n")


best_val_loss = float("inf")

best_epoch = 0

patience_counter = 0


for epoch in range(1, MAX_EPOCHS + 1):


    # -------------------------------
    # Training
    # -------------------------------

    model.train()


    predictions = model(
        X,
        normalized_adjacency
    )


    train_loss = criterion(
        predictions[train_indices_tensor],
        y_scaled[train_indices_tensor]
    )


    optimizer.zero_grad()

    train_loss.backward()

    optimizer.step()


    # -------------------------------
    # Validation
    # -------------------------------

    model.eval()


    with torch.no_grad():

        predictions = model(
            X,
            normalized_adjacency
        )


        val_loss = criterion(
            predictions[val_indices_tensor],
            y_scaled[val_indices_tensor]
        )


    # -------------------------------
    # Save best model
    # -------------------------------

    if val_loss.item() < best_val_loss:

        best_val_loss = val_loss.item()

        best_epoch = epoch

        patience_counter = 0


        torch.save(
            model.state_dict(),
            MODEL_PATH
        )


    else:

        patience_counter += 1


    # -------------------------------
    # Print progress
    # -------------------------------

    if epoch == 1 or epoch % 25 == 0:

        print(
            f"Epoch {epoch:03d} | "
            f"Train Loss: {train_loss.item():.4f} | "
            f"Validation Loss: {val_loss.item():.4f}"
        )


    # -------------------------------
    # Early stopping
    # -------------------------------

    if patience_counter >= PATIENCE:

        print(
            "\nEarly stopping triggered."
        )

        break


# ===================================
# 15. LOAD BEST MODEL
# ===================================

print(
    f"\nBest model from epoch: "
    f"{best_epoch}"
)


model.load_state_dict(
    torch.load(
        MODEL_PATH,
        weights_only=True
    )
)


model.eval()


# ===================================
# 16. TEST EVALUATION
# ===================================

with torch.no_grad():

    predictions_scaled = model(
        X,
        normalized_adjacency
    )


test_predictions_scaled = (
    predictions_scaled[
        test_indices_tensor
    ]
    .cpu()
    .numpy()
)


test_actual_scaled = (
    y_scaled[
        test_indices_tensor
    ]
    .cpu()
    .numpy()
)


# Convert predictions back to
# original MnO percentage scale

test_predictions = (
    target_scaler.inverse_transform(
        test_predictions_scaled
    )
)


test_actual = (
    target_scaler.inverse_transform(
        test_actual_scaled
    )
)


# ===================================
# 17. CALCULATE METRICS
# ===================================

mae = mean_absolute_error(
    test_actual,
    test_predictions
)


rmse = np.sqrt(
    mean_squared_error(
        test_actual,
        test_predictions
    )
)


r2 = r2_score(
    test_actual,
    test_predictions
)


print("\n==============================")

print("FINAL TEST RESULTS")

print("==============================")

print(
    f"MAE  : {mae:.4f}"
)

print(
    f"RMSE : {rmse:.4f}"
)

print(
    f"R²   : {r2:.4f}"
)


# ===================================
# 18. SAVE TEST RESULTS
# ===================================

results = pd.DataFrame(
    {
        "sample_id": [
            sample_ids[i]
            for i in test_indices
        ],

        "actual_mno_percent":
            test_actual.flatten(),

        "predicted_mno_percent":
            test_predictions.flatten()
    }
)


results.to_csv(
    RESULTS_PATH,
    index=False
)


print(
    "\nTest predictions saved to:"
)

print(
    RESULTS_PATH
)


print(
    "\nGNN training completed successfully!"
)