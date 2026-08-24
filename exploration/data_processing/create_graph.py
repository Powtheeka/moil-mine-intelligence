import pandas as pd
import torch

from sklearn.neighbors import NearestNeighbors


# -----------------------------------
# 1. FILE PATHS
# -----------------------------------

FEATURES_PATH = "outputs/dataset1_features.csv"
TARGETS_PATH = "outputs/dataset1_targets.csv"
METADATA_PATH = "outputs/dataset1_metadata.csv"

OUTPUT_PATH = "outputs/dataset1_graph.pt"


# -----------------------------------
# 2. SETTINGS
# -----------------------------------

SPATIAL_K = 5
GEOLOGICAL_K = 5


# -----------------------------------
# 3. LOAD DATA
# -----------------------------------

print("Loading data...")

features_df = pd.read_csv(FEATURES_PATH)
targets_df = pd.read_csv(TARGETS_PATH)
metadata_df = pd.read_csv(METADATA_PATH)


# -----------------------------------
# 4. VERIFY ALIGNMENT
# -----------------------------------

if not features_df["sample_id"].equals(
    targets_df["sample_id"]
):
    raise ValueError(
        "Features and targets are not aligned!"
    )


if not features_df["sample_id"].equals(
    metadata_df["sample_id"]
):
    raise ValueError(
        "Features and metadata are not aligned!"
    )


print("All sample IDs are correctly aligned.")


# -----------------------------------
# 5. EXTRACT NODE FEATURES
# -----------------------------------

X = features_df.drop(
    columns=["sample_id"]
).values


X = torch.tensor(
    X,
    dtype=torch.float
)


# -----------------------------------
# 6. EXTRACT TARGET
# -----------------------------------

y = torch.tensor(
    targets_df["mno_percent"].values,
    dtype=torch.float
).view(-1, 1)


# -----------------------------------
# 7. CREATE SPATIAL EDGES
# -----------------------------------

coordinates = metadata_df[
    [
        "latitude",
        "longitude"
    ]
].values


knn = NearestNeighbors(
    n_neighbors=SPATIAL_K + 1,
    metric="euclidean"
)

knn.fit(coordinates)

_, indices = knn.kneighbors(
    coordinates
)


spatial_edges = set()


for source_node in range(len(indices)):

    for target_node in indices[source_node][1:]:

        spatial_edges.add(
            (
                source_node,
                target_node
            )
        )


print(
    "Spatial edges:",
    len(spatial_edges)
)


# -----------------------------------
# 8. CREATE GEOLOGICAL SIMILARITY
# -----------------------------------

geological_columns = [
    "rock_type",
    "geology",
    "host_rock"
]


num_nodes = len(metadata_df)

geological_edges = set()


for source_node in range(num_nodes):


    similarities = []


    for target_node in range(num_nodes):


        # Don't compare node with itself

        if source_node == target_node:

            continue


        similarity_score = 0


        for column in geological_columns:


            source_value = metadata_df.loc[
                source_node,
                column
            ]


            target_value = metadata_df.loc[
                target_node,
                column
            ]


            # Only compare real values

            if (
                pd.notna(source_value)
                and
                pd.notna(target_value)
            ):


                source_value = str(
                    source_value
                ).strip()


                target_value = str(
                    target_value
                ).strip()


                if (
                    source_value != ""
                    and
                    target_value != ""
                    and
                    source_value.lower() != "unknown"
                    and
                    target_value.lower() != "unknown"
                    and
                    source_value == target_value
                ):

                    similarity_score += 1


        # Keep only nodes with at least
        # one matching geological property

        if similarity_score > 0:

            similarities.append(
                (
                    target_node,
                    similarity_score
                )
            )


    # Sort by highest similarity

    similarities.sort(
        key=lambda x: x[1],
        reverse=True
    )


    # Keep only top K similar nodes

    top_neighbors = similarities[
        :GEOLOGICAL_K
    ]


    for target_node, score in top_neighbors:

        geological_edges.add(
            (
                source_node,
                target_node
            )
        )


print(
    "Geological similarity edges:",
    len(geological_edges)
)


# -----------------------------------
# 9. COMBINE EDGES
# -----------------------------------

all_edges = spatial_edges.union(
    geological_edges
)


edges = list(all_edges)


edge_index = torch.tensor(
    edges,
    dtype=torch.long
).t().contiguous()


# -----------------------------------
# 10. SAVE GRAPH
# -----------------------------------

graph_data = {
    "x": X,
    "edge_index": edge_index,
    "y": y,
    "sample_ids": features_df[
        "sample_id"
    ].tolist()
}


torch.save(
    graph_data,
    OUTPUT_PATH
)


# -----------------------------------
# 11. SUMMARY
# -----------------------------------

print(
    "\nSparse hybrid graph construction completed!"
)

print(
    "Number of nodes:",
    X.shape[0]
)

print(
    "Node feature dimension:",
    X.shape[1]
)

print(
    "Spatial edges:",
    len(spatial_edges)
)

print(
    "Geological similarity edges:",
    len(geological_edges)
)

print(
    "Total unique edges:",
    edge_index.shape[1]
)

print(
    "\nGraph saved to:"
)

print(
    OUTPUT_PATH
)