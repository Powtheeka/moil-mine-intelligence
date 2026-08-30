<div align="center">

# ⛏️ ORECAST-Mn

### *See the ore. Predict the output. Act before the shortfall.*

**AI/ML · Space Technology · Manganese Intelligence · Production Forecasting**



[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](#technology-stack)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](#technology-stack)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](#technology-stack)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)](#technology-stack)
[![Recharts](https://img.shields.io/badge/Recharts-Visualization-FF6384)](#technology-stack)
[![Leaflet](https://img.shields.io/badge/Leaflet-Geospatial-199900?logo=leaflet&logoColor=white)](#technology-stack)
[![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)](#technology-stack)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)](#technology-stack)
[![CatBoost](https://img.shields.io/badge/CatBoost-ML-FFCC00)](#machine-learning)

> **OreCast-Mn** is a prototype decision-support platform designed to connect **manganese resource intelligence, production forecasting, risk detection, and prescriptive operational planning** in one interface. 
>

</div>


## Problem

Traditional mining workflows can face several disconnected decision points:

- Reserve estimation may depend heavily on manual geological interpretation.
- Planned production and actual production can diverge.
- Equipment downtime can reduce achievable output.
- Weather can affect mining continuity.
- Blasting delays can affect production cycles.
- Production shortfalls may become visible only after they have already developed.
- Resource potential and production planning may be analyzed separately.

OreCast-Mn connects these areas so that **resource intelligence can inform production decisions and production outcomes can feed future analysis.**


## Solution

OreCast-Mn brings these signals into one intelligence workflow. The prototype focuses on two connected intelligence problems:

1. **Manganese reserve / prospectivity intelligence**
2. **Production shortfall prediction and operational decision support**

The objective is not to replace mining expertise. The objective is to provide a **data-driven layer that helps mine planners, engineers, and operators identify risks earlier and evaluate better operational decisions.** OreCast-Mn combines:

# Repository Structure

```text
moil-mine-intelligence/
│
├── decision_engine/
│   ├── data/
│   ├── outputs/
│   ├── services/
│   │   ├── actions.py
│   │   ├── generate_dataset.py
│   │   ├── recommend.py
│   │   └── simulator.py
│   ├── api.py
│   └── config.py
│
├── exploration/
│   ├── data/
│   │   ├── raw/
│   │   └── processed/
│   ├── data_processing/
│   ├── models/
│   ├── outputs/
│   └── src/
│
├── production/
│   ├── data/
│   │   ├── raw/
│   │   └── processed/
│   ├── models/
│   ├── outputs/
│   ├── scripts/
│   └── src/
│
├── frontend/
│   ├── public/
│   │   └── data/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── types/
│   ├── package.json
│   ├── vite.config.ts
│   └── vercel.json
│
├── shared/
│   └── schemas/
│
├── requirements.txt
├── package.json
└── README.md
```

# System Architecture

The complete platform follows eight major stages.

![OreCast-Mn Technical Approach](./docs/images/overview.jpeg)

The important part of the architecture is not simply the individual models.

It is the **connection between them**:

```text
MULTI-SOURCE DATA
       ↓
DATA PROCESSING
       ↓
RESOURCE / PROSPECTIVITY INTELLIGENCE
       ↓
PRODUCTION FORECAST
       ↓
SHORTFALL + RISK DETECTION
       ↓
PRESCRIPTIVE ACTION
       ↓
DECISION DASHBOARD
       ↓
ACTUAL OPERATIONAL OUTCOMES
       ↓
FEEDBACK / MODEL IMPROVEMENT
```

# End-to-End Pipeline

## Data Input

The platform is designed around multiple classes of mining information.

### Geospatial and exploration inputs

- Satellite imagery
- Geological survey information
- Geological / sub-surface indicators
- Drilling information
- Terrain / topographic information
- Vegetation indices
- Soil moisture
- Land-surface temperature
- Other spatial environmental features

### Production inputs

- Historical production
- Planned / expected production
- Production forecasts

### Operational inputs

- Equipment availability
- Equipment performance
- Equipment downtime
- Maintenance information
- Blasting records
- Mine schedules

### Environmental inputs

- Historical rainfall
- Current / forecast weather
- Temperature
- Other weather-related operational constraints

## Data Processing

Before modelling, the information is prepared for analysis.

The processing layer includes:

- Data cleaning
- Spatial alignment
- Normalization
- GIS layer integration
- Feature engineering
- Temporal feature preparation
- Operational feature preparation

The objective is to convert heterogeneous inputs into consistent model-ready features.


## Reserve / Prospectivity Intelligence

The prospectivity workflow combines geological and spatial information.

Conceptually:

```text
Geological Features
        +
Geophysical / Spatial Information
        +
Remote-Sensing Layers
        +
Sub-surface Information
        +
Topography
        ↓
Feature Engineering
        ↓
AI / ML Prospectivity Model
        ↓
Prospectivity Score
        ↓
Manganese Prospectivity Map
        ↓
High-Potential Zone Identification
```

The dashboard visualizes these predictions spatially so that the result can be interpreted geographically rather than only as a table of model scores.


## Production Forecasting

Production intelligence combines historical and operational information.

```text
Historical Production
Equipment Availability
Equipment Performance
Weather
Blasting Records
Maintenance
Mine Schedule
        ↓
Production Forecasting Model
        ↓
Expected / Predicted Production
        ↓
Shortfall Calculation
        ↓
Risk Assessment
```

The platform compares production trajectories against expected or target values and surfaces the magnitude of the potential gap.


## Data Inputs and Outputs

| Input | Processing | Output |
|---|---|---|
| Satellite / remote-sensing data | Spatial alignment + feature engineering | Spatial features |
| Geological data | Cleaning + geological feature extraction | Geological features |
| Terrain data | Spatial processing | Topographic features |
| Historical production | Temporal processing | Production history |
| Equipment data | Operational aggregation | Equipment indicators |
| Weather data | Temporal aggregation | Weather indicators |
| Blasting records | Operational processing | Blasting indicators |
| Maintenance logs | Event processing | Maintenance indicators |

### Main platform outputs

| Intelligence Area | Output |
|---|---|
| Prospectivity | Manganese prospectivity map |
| Resource assessment | High-potential exploration zones |
| Production | Future production forecast |
| Shortfall | Predicted production gap |
| Risk | Operational risk indicators |
| Optimization | Recommended corrective actions |
| Decision support | Interactive dashboard |
| Feedback | Captured operational outcomes |

# Platform Modules

The frontend currently organizes the intelligence workflow into focused modules.

| Route | Module | Purpose |
|---|---|---|
| `/command-center` | Command Center | High-level operational intelligence |
| `/reserve` | Reserve Intelligence | Manganese prospectivity and spatial analysis |
| `/production` | Production Intelligence | Historical vs predicted production analysis |
| `/risk-weather` | Risk & Weather | Weather trends and operational risk context |
| `/operations` | Operations | Operational scenario comparison |
| `/ai-action` | AI Action Center | Prescriptive action analysis |
| `/simulator` | What-If Simulator | Interactive scenario evaluation |
| `/models` | Model Intelligence | Model metrics and feature importance |

## Command Center

The command center provides the operational overview.

Interactive elements include:

- Region/context switching
- Production trend visualization
- Risk indicators
- Operational telemetry
- Key performance indicators
- Navigation to deeper intelligence modules

## Reserve Intelligence

The reserve interface focuses on the spatial side of the platform.

Interactive capabilities include:

- Interactive map
- Prospectivity heatmap
- Geographic exploration
- Prospectivity zones
- Sample distribution
- Geological strata exploration
- Layer controls

The map is intended to answer:

> **Where should exploration attention be concentrated?**

## Production Intelligence

Production Intelligence focuses on the production trajectory.

The interface provides:

- Actual production
- AI-predicted production
- Target / expected production
- Historical time windows
- Future shortfall forecasting
- Period navigation
- Region switching
- Dynamic KPIs

The primary question is:

> **Are we on track to meet production expectations?**

## Risk & Weather

This module connects environmental conditions with production context.

Visualizations include:

- Monthly rainfall trend
- Daily average rainfall
- Rolling rainfall trend
- Temperature range
- Seasonal patterns
- Regional weather comparison

The purpose is to provide operational context around environmental constraints.

## Operations

Operations provides scenario-based decision support.

Scenarios include:

- Normal
- Rain Disruption
- Equipment Issues
- Blasting Delays
- Combined
- Optimized

The module compares:

- Predicted production
- Predicted shortfall
- Shortfall percentage

The prototype uses region-specific scenario data for:

- All
- Balaghat
- Bhandara

This allows the user to compare the operational effect of different constraints and an optimized scenario.

## AI Action Center

The AI Action Center converts analytical results into recommended actions.

It focuses on:

- Baseline vs optimized outcomes
- Action prioritization
- Production recovery
- Shortfall reduction
- Operational recommendations

The intention is to move beyond:

> **"There is a problem."**

toward:

> **"This is the operational action that can reduce the problem."**

## What-If Simulator

The simulator provides an interactive way to test operational scenarios.

Users can modify scenario parameters and compare:

- Baseline
- User-defined scenario
- AI / optimized scenario

This is particularly useful for demonstrating the decision-support concept during evaluation.

## Model Intelligence

The model view exposes model-related information rather than hiding the entire ML layer.

It includes areas for:

- Feature importance
- Model metrics
- Spatial validation information
- Model comparison / registry information

This supports greater transparency into how the intelligence layer is constructed.

# Visualizations

The platform deliberately uses different visualization types for different questions.

## Prospectivity Heatmap

A geographic prediction is better understood spatially than as a simple numerical list.

**Shows:**

- Prospectivity intensity
- High / medium / low zones
- Spatial distribution
- Geological sample context


## Production Trend

The operator needs to see the relationship between actual, predicted, and target production over time.

**Shows:**

- Actual production
- Predicted production
- Target / expected production
- Production trajectory

## Future Shortfall Forecast

A forecast gap is more actionable when the user can see where the expected production trajectory begins to diverge.

**Shows:**

- Future production expectation
- Shortfall magnitude
- Forecast horizon
- Risk context

## Rainfall Trend

Rainfall can create operational constraints and therefore needs temporal context.

**Shows:**

- Rainfall trend
- Daily average values
- Rolling trend

## Temperature Range

Temperature variation provides environmental context for operational planning.

**Shows:**

- Minimum temperature
- Mean temperature
- Maximum temperature

## Operational Scenario Comparison

Different operational disruptions affect production differently.

The scenario chart makes those differences directly comparable.


# Technology Stack

## Frontend

| Technology | Role |
|---|---|
| **React** | Component-based UI |
| **TypeScript** | Type-safe application development |
| **Vite** | Development server and production build |
| **Tailwind CSS** | Utility-based styling |
| **Recharts** | Charts and analytical visualizations |
| **Leaflet** | Interactive geospatial maps |
| **Lucide React** | Interface icons |
| **CSS animations / transitions** | Mining-themed visual effects and motion |
| **HTML5 Canvas** | Custom spatial / visual effects where required |

## Backend / Intelligence Layer

| Technology | Role |
|---|---|
| **Python** | Data and ML processing |
| **FastAPI** | API layer for decision / prediction services |
| **Pandas** | Data preparation and analysis |
| **CatBoost** | Machine-learning models used in the project |
| **Scikit-learn ecosystem** | Data preparation / evaluation workflows |
| **CSV / JSON datasets** | Prototype data interchange |

# Running the Project

## Frontend

Move into the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Vite will provide the local development URL, normally similar to:

```text
http://localhost:5173
```

Build the frontend:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

---

# Frontend Deployment

The frontend is a Vite application.

For Vercel deployment, the important project settings are:

| Vercel Setting | Value |
|---|---|
| Framework / Preset | Vite |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

The `frontend/vercel.json` file is also part of the frontend deployment configuration.

> **Important:** the repository contains multiple Python services and ML pipelines. The Vercel deployment described above is for the **frontend application**. Python services should be deployed through an appropriate Python-capable runtime when live API execution is required.

---

# Prototype Scope

The current implementation is a **working prototype**.

The repository contains prepared datasets and generated outputs that allow the frontend to demonstrate the complete intelligence workflow without requiring every external operational system to be connected during the prototype phase.

A production deployment is intended to support direct operational inputs from authorized mine personnel.

Potential users include:

### Site Engineer

Could provide or validate:

- Equipment availability
- Equipment condition
- Maintenance status
- Blasting schedule
- Mine schedule
- Geological / operational observations

### Mine Operator / Planner

Could provide or validate:

- Actual production
- Planned production
- Operational delays
- Equipment utilization
- Weather-related constraints
- Shift-level operational outcomes

These inputs would feed the forecasting, risk, and decision layers.

### Prototype status

The current prototype demonstrates this decision workflow primarily through **preloaded datasets and the interactive What-If Simulator** rather than a complete production-grade operator data-entry system. That distinction is intentional:

> **The prototype validates the intelligence and decision workflow first; direct mine-system integration is part of the next deployment stage.**

# Future Scope

The project architecture is designed to evolve from a prototype into a broader mineral intelligence platform.

![OreCast-Mn Future Scope](./docs/images/future_scope.png)

# Impact

![OreCast-Mn Impact](./docs/images/impact.png)


# Why OreCast-Mn Is Different

The core differentiator is **integration**. Many analytical workflows answer one question:

> Where is the resource? or How much will we produce? or What went wrong?

OreCast-Mn connects the questions: 

> Where is the resource? What can we produce? What could reduce production? What action can reduce the risk? What happened after the decision? How can the model improve?

This creates a foundation for **proactive mining intelligence rather than isolated prediction.**

# Limitations

The current implementation should be understood as a prototype rather than a production mine-control system.

### Current prototype limitations

- External mine-management systems are not fully integrated.
- Live equipment telemetry is not the primary data source.
- Direct operator data-entry workflows are not fully implemented.
- Some prototype demonstrations use prepared datasets and scenarios.
- Production-grade authentication and authorization require further implementation.
- Production deployment requires appropriate backend/API hosting in addition to frontend hosting.
- Model performance depends on the quality, representativeness, and coverage of training data.

These limitations do not change the intended architecture. They define the boundary between the current proof-of-concept and a production deployment.

# Team

**Team HexaNova**

**Smart India Hackathon 2026**

**Problem Statement ID:** 26009

**Problem Statement:** Using AI/ML and Space Technology to Identify Manganese Reserves and Overcome Production Shortfalls.

**Theme:** Space Technology

**PS Category:** Software

**Organization:** Ministry of Steel

## License

This project is licensed under the Apache License 2.0.

---

<div align="center">

### *See the ore. Predict the output. Act before the shortfall.*

*Developed for Smart India Hackathon 2026 · Space Technology · Ministry of Steel*

</div>