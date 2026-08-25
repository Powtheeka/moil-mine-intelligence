import os
import pandas as pd
import matplotlib.pyplot as plt
import folium
from folium.plugins import HeatMap


# ==========================================
# PATHS
# ==========================================

INPUT_FILE = (
    "outputs/prospectivity_predictions.csv"
)

PNG_OUTPUT = (
    "outputs/prospectivity_heatmap.png"
)

HTML_OUTPUT = (
    "outputs/prospectivity_map.html"
)


# ==========================================
# LOAD DATA
# ==========================================

print("Loading prospectivity predictions...")

df = pd.read_csv(INPUT_FILE)

print(
    f"Total prediction locations: {len(df)}"
)


# ==========================================
# CREATE OUTPUT DIRECTORY
# ==========================================

os.makedirs(
    "outputs",
    exist_ok=True
)


# ==========================================
# STATIC PROSPECTIVITY MAP
# ==========================================

print(
    "\nCreating improved static prospectivity map..."
)


plt.figure(
    figsize=(12, 9)
)


scatter = plt.scatter(

    df["longitude"],

    df["latitude"],

    c=df["prospectivity_score"],

    cmap="RdYlGn_r",

    s=45,

    alpha=0.85,

    edgecolors="white",

    linewidths=0.3

)


colorbar = plt.colorbar(
    scatter,
    shrink=0.85
)

colorbar.set_label(
    "Manganese Prospectivity Score",
    fontsize=12
)


# Highlight high-potential locations

high_df = df[
    df["prospectivity_class"] == "High"
]


plt.scatter(

    high_df["longitude"],

    high_df["latitude"],

    s=70,

    facecolors="none",

    edgecolors="black",

    linewidths=0.7,

    label="High Prospectivity Zone"

)


plt.xlabel(
    "Longitude",
    fontsize=12
)

plt.ylabel(
    "Latitude",
    fontsize=12
)


plt.title(
    "Manganese Prospectivity Map",
    fontsize=18,
    fontweight="bold"
)


plt.suptitle(
    "CatBoost-based prediction using terrain and environmental features",
    fontsize=10,
    y=0.93
)


plt.grid(
    True,
    alpha=0.25,
    linestyle="--"
)


plt.legend(
    loc="upper left"
)


plt.tight_layout()


plt.savefig(

    PNG_OUTPUT,

    dpi=300,

    bbox_inches="tight"

)


plt.close()


print(
    f"Static map saved to:\n{PNG_OUTPUT}"
)


# ==========================================
# INTERACTIVE MAP
# ==========================================

print(
    "\nCreating improved interactive prospectivity map..."
)


# Center of study area

center_lat = df["latitude"].mean()

center_lon = df["longitude"].mean()


prospectivity_map = folium.Map(

    location=[
        center_lat,
        center_lon
    ],

    zoom_start=10,

    tiles=None
)


folium.TileLayer(

    tiles="CartoDB positron",

    name="🗺️ Base Map",

    control=True

).add_to(
    prospectivity_map
)


# ==========================================
# ADD HEATMAP LAYER
# ==========================================

heat_data = [

    [

        row["latitude"],

        row["longitude"],

        row["prospectivity_score"]

    ]

    for _, row in df.iterrows()

]


heat_layer = folium.FeatureGroup(
    name="Prospectivity Heatmap"
)


HeatMap(

    heat_data,

    radius=18,

    blur=15,

    min_opacity=0.3

).add_to(
    heat_layer
)


heat_layer.add_to(
    prospectivity_map
)


# ==========================================
# CREATE CLASSIFICATION LAYERS
# ==========================================

low_layer = folium.FeatureGroup(
    name="Low Prospectivity"
)

medium_layer = folium.FeatureGroup(
    name="Medium Prospectivity"
)

high_layer = folium.FeatureGroup(
    name="High Prospectivity"
)


# ==========================================
# COLOUR CONFIGURATION
# ==========================================

class_colors = {

    "Low": "green",

    "Medium": "orange",

    "High": "red"

}


class_layers = {

    "Low": low_layer,

    "Medium": medium_layer,

    "High": high_layer

}


# ==========================================
# ADD ALL PREDICTION POINTS
# ==========================================

for _, row in df.iterrows():

    classification = row[
        "prospectivity_class"
    ]

    score = row[
        "prospectivity_score"
    ]

    color = class_colors[
        classification
    ]

    layer = class_layers[
        classification
    ]


    # Marker size based on classification

    if classification == "High":

        radius = 6

    elif classification == "Medium":

        radius = 5

    else:

        radius = 4


    # Classification badge

    if classification == "High":

        badge = (
            "<span style='color:#d62728;"
            "font-weight:bold;'>"
            "HIGH PROSPECTIVITY"
            "</span>"
        )

    elif classification == "Medium":

        badge = (
            "<span style='color:#ff7f0e;"
            "font-weight:bold;'>"
            "MEDIUM PROSPECTIVITY"
            "</span>"
        )

    else:

        badge = (
            "<span style='color:#2ca02c;"
            "font-weight:bold;'>"
            "LOW PROSPECTIVITY"
            "</span>"
        )


    popup_html = f"""

    <div style="
        font-family: Arial;
        width: 220px;
    ">

        <h4>
            Manganese Prospectivity
        </h4>

        <hr>

        <b>Grid ID:</b>
        {row['grid_id']}
        <br><br>

        <b>Latitude:</b>
        {row['latitude']:.5f}
        <br>

        <b>Longitude:</b>
        {row['longitude']:.5f}
        <br><br>

        <b>Prospectivity Score:</b>
        {score * 100:.2f}%
        <br><br>

        <b>Classification:</b>
        {badge}

    </div>

    """


    folium.CircleMarker(

        location=[

            row["latitude"],

            row["longitude"]

        ],

        radius=radius,

        color=color,

        weight=1,

        fill=True,

        fill_color=color,

        fill_opacity=0.85,

        popup=folium.Popup(

            popup_html,

            max_width=300

        ),

        tooltip=(
            f"{classification} | "
            f"Score: {score * 100:.1f}%"
        )

    ).add_to(
        layer
    )


# ==========================================
# ADD CLASSIFICATION LAYERS
# ==========================================

low_layer.add_to(
    prospectivity_map
)

medium_layer.add_to(
    prospectivity_map
)

high_layer.add_to(
    prospectivity_map
)


# ==========================================
# ADD INFORMATION PANEL
# ==========================================

total_locations = len(df)

low_count = len(
    df[
        df["prospectivity_class"] == "Low"
    ]
)

medium_count = len(
    df[
        df["prospectivity_class"] == "Medium"
    ]
)

high_count = len(
    df[
        df["prospectivity_class"] == "High"
    ]
)


info_html = f"""

<div style="
    position: fixed;
    bottom: 40px;
    left: 40px;
    width: 280px;

    background: rgba(20, 30, 45, 0.92);
    color: #f5f7fa;

    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 14px;

    z-index: 9999;

    padding: 20px;

    font-family: Arial, sans-serif;
    font-size: 14px;

    box-shadow: 0 8px 25px rgba(0,0,0,0.35);
">

<h3 style="
    margin-top:0;
    margin-bottom:12px;
    color:#ffffff;
">
🧭 Prospectivity Map
</h3>


<div style="
    border-top:1px solid rgba(255,255,255,0.15);
    margin:10px 0 14px 0;
"></div>


<b style="color:#dce6f1;">
Colour Classification
</b>

<br><br>


<span style="color:#2ecc71;">
●
</span>

<b>Low Prospectivity</b>

<br><br>


<span style="color:#f5a623;">
●
</span>

<b>Medium Prospectivity</b>

<br><br>


<span style="color:#ff3b30;">
●
</span>

<b>High Prospectivity</b>


<div style="
    border-top:1px solid rgba(255,255,255,0.15);
    margin:16px 0;
"></div>


<b style="color:#ffffff;">
Model:
</b>

CatBoost

<br><br>


<b style="color:#ffffff;">
Prediction Locations:
</b>

{total_locations}

<br><br>


<b style="color:#2ecc71;">
Low:
</b>

{low_count}

<br><br>


<b style="color:#f5a623;">
Medium:
</b>

{medium_count}

<br><br>


<b style="color:#ff5a4f;">
High:
</b>

{high_count}


<div style="
    border-top:1px solid rgba(255,255,255,0.15);
    margin:16px 0;
"></div>


<b style="
    color:#ffffff;
">
Features Used:
</b>


<ul style="
    padding-left:18px;
    margin-bottom:0;
    line-height:1.7;
    color:#c8d4e3;
">

<li>Elevation</li>

<li>Slope</li>

<li>Aspect</li>

<li>Terrain Ruggedness</li>

<li>Precipitation</li>

<li>Temperature</li>

</ul>

</div>

"""


prospectivity_map.get_root().html.add_child(

    folium.Element(
        info_html
    )

)


# ==========================================
# ADD LAYER CONTROL
# ==========================================

folium.LayerControl(
    collapsed=False
).add_to(
    prospectivity_map
)

layer_control_style = """
<style>

/* Main layer control */

.leaflet-control-layers {

    background: rgba(20, 30, 45, 0.94) !important;

    color: #f5f7fa !important;

    border: 1px solid rgba(255,255,255,0.15) !important;

    border-radius: 14px !important;

    padding: 10px 14px !important;

    font-family: Arial, sans-serif !important;

    font-size: 14px !important;

    box-shadow: 0 8px 25px rgba(0,0,0,0.35) !important;

}


/* Base layer + overlay containers */

.leaflet-control-layers-base,
.leaflet-control-layers-overlays {

    color: #f5f7fa !important;

}


/* Individual labels */

.leaflet-control-layers label {

    color: #f5f7fa !important;

    display: block !important;

    padding: 5px 6px !important;

    margin: 3px 0 !important;

    border-radius: 6px !important;

}


/* Hover effect */

.leaflet-control-layers label:hover {

    background: rgba(255,255,255,0.10) !important;

}


/* Separator */

.leaflet-control-layers-separator {

    border-top: 1px solid rgba(255,255,255,0.18) !important;

    margin: 8px 0 !important;

}


/* Checkbox and radio alignment */

.leaflet-control-layers-selector {

    margin-right: 6px !important;

    cursor: pointer;

}

</style>
"""

prospectivity_map.get_root().html.add_child(
    folium.Element(layer_control_style)
)


# ==========================================
# FIT MAP TO DATA
# ==========================================

prospectivity_map.fit_bounds(

    [

        [
            df["latitude"].min(),
            df["longitude"].min()
        ],

        [
            df["latitude"].max(),
            df["longitude"].max()
        ]

    ]

)


# ==========================================
# SAVE INTERACTIVE MAP
# ==========================================

prospectivity_map.save(
    HTML_OUTPUT
)


print(
    f"Interactive map saved to:\n{HTML_OUTPUT}"
)


# ==========================================
# SUMMARY
# ==========================================

print(
    "\n=============================="
)

print(
    "VISUALIZATION COMPLETED"
)

print(
    "=============================="
)


print(
    "\nFiles created:"
)

print(
    f" - {PNG_OUTPUT}"
)

print(
    f" - {HTML_OUTPUT}"
)

print(
    "\nProspectivity distribution:"
)

print(
    df[
        "prospectivity_class"
    ].value_counts()
)