from __future__ import annotations

import math
from typing import List, Optional
from fastapi import APIRouter, Query
from pydantic import BaseModel

from ml.freshwater_dispersion_model import compute_flow_field

router = APIRouter()


# Base melt/calving source locations (legacy support)
PLUME_SOURCES = [
    {"id": "plume-a76c", "lat": -68.22, "lon": -51.85, "name": "A76C Tabular Discharge", "base_melt_m3s": 1420.0},
    {"id": "plume-a81", "lat": -68.55, "lon": -52.05, "name": "A81 Melt Front", "base_melt_m3s": 890.0},
    {"id": "plume-a83", "lat": -68.08, "lon": -52.70, "name": "A83 Grounding-Line Plume", "base_melt_m3s": 1950.0},
    {"id": "plume-larsen-c", "lat": -67.45, "lon": -60.50, "name": "Larsen-C Barrier Melt", "base_melt_m3s": 2300.0},
    {"id": "plume-ronne", "lat": -74.80, "lon": -54.20, "name": "Ronne Shelf Basal Upwelling", "base_melt_m3s": 3100.0},
]


def generate_plume_frame(day: int):
    day_clamp = max(1, min(7, day))
    plumes = []
    flow_vectors = []

    for src in PLUME_SOURCES:
        drift_lat = src["lat"] + (day_clamp - 1) * 0.05
        drift_lon = src["lon"] + (day_clamp - 1) * 0.18
        expansion_factor = 1.0 + (day_clamp - 1) * 0.15
        radius_nm = 8.0 * expansion_factor
        salinity_anomaly_psu = - (1.2 + (day_clamp * 0.18))
        intensity = min(1.0, 0.45 + (day_clamp * 0.08))

        plumes.append({
            "id": f"{src['id']}-d{day_clamp}",
            "sourceName": src["name"],
            "lat": round(drift_lat, 4),
            "lon": round(drift_lon, 4),
            "radiusNm": round(radius_nm, 2),
            "intensity": round(intensity, 2),
            "salinityAnomalyPsu": round(salinity_anomaly_psu, 2),
            "meltRateM3s": round(src["base_melt_m3s"] * expansion_factor, 1),
            "temperatureAnomalyC": -0.85,
        })

        offsets = [
            (-0.15, -0.25, 0.45, 68),
            (0.0, 0.0, 0.55, 75),
            (0.18, 0.22, 0.50, 82),
            (-0.08, 0.32, 0.40, 90),
        ]
        for idx, (dlat, dlon, speed_knots, heading_deg) in enumerate(offsets):
            start_lat = drift_lat + dlat
            start_lon = drift_lon + dlon
            rad = math.radians(heading_deg)
            end_lat = start_lat + math.cos(rad) * 0.08
            end_lon = start_lon + math.sin(rad) * 0.18
            flow_vectors.append({
                "id": f"flow-{src['id']}-{idx}-d{day_clamp}",
                "start": [round(start_lon, 4), round(start_lat, 4)],
                "end": [round(end_lon, 4), round(end_lat, 4)],
                "speedKnots": speed_knots,
                "headingDeg": heading_deg,
            })

    return {
        "status": "ok",
        "day": day_clamp,
        "timestamp": f"2026-08-{28 + day_clamp:02d}T00:00:00Z",
        "plumes": plumes,
        "flowVectors": flow_vectors,
    }


@router.get("/flow-field")
def get_flow_field(day: int = Query(default=1, ge=1, le=7)):
    """Full-domain 2D current-vector and freshwater concentration advection field."""
    return compute_flow_field(day)


@router.get("/dispersion-plume")
def get_dispersion_plume(day: int = Query(default=1, ge=1, le=7)):
    """Legacy dispersion plume endpoint."""
    return generate_plume_frame(day)
