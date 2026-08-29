from __future__ import annotations

from typing import List, Literal
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class WildlifeColony(BaseModel):
    id: str
    name: str
    species: str
    icon: Literal["penguin", "seal", "petrel"]
    colonyType: str
    population: str
    populationNum: int
    lat: number = float
    lon: number = float
    riskTier: Literal["Low", "Moderate", "High", "Critical"]
    reason: str
    sparkline: List[float]


ANTARCTIC_COLONIES = [
    {
        "id": "col-emperor-snow-hill",
        "name": "Snow Hill Island Colony",
        "species": "Emperor Penguin (Aptenodytes forsteri)",
        "icon": "penguin",
        "colonyType": "Breeding Rookery / Fast-Ice",
        "population": "~4,200 breeding pairs",
        "populationNum": 8400,
        "lat": -64.48,
        "lon": -57.22,
        "riskTier": "High",
        "reason": "Tabular iceberg drift corridor within 14 NM; early fast-ice breakup hazard.",
        "sparkline": [4100, 4150, 4200, 4180, 4250, 4210, 4200],
    },
    {
        "id": "col-adelie-paulet",
        "name": "Paulet Island Rookery",
        "species": "Adélie Penguin (Pygoscelis adeliae)",
        "icon": "penguin",
        "colonyType": "Nesting & Foraging Colony",
        "population": "~105,000 pairs",
        "populationNum": 210000,
        "lat": -63.58,
        "lon": -55.78,
        "riskTier": "Moderate",
        "reason": "High krill feeding density across ship transit zone; speed restriction zone.",
        "sparkline": [102000, 103500, 104000, 105000, 105200, 104800, 105000],
    },
    {
        "id": "col-weddell-erebus-gulf",
        "name": "Erebus and Terror Gulf Haul-Out",
        "species": "Weddell Seal (Leptonychotes weddellii)",
        "icon": "seal",
        "colonyType": "Pupping & Molting Aggregation",
        "population": "~1,850 individuals",
        "populationNum": 1850,
        "lat": -64.05,
        "lon": -58.40,
        "riskTier": "Low",
        "reason": "Sheltered pack-ice pupping platform; minimal vessel wake interference.",
        "sparkline": [1780, 1800, 1820, 1840, 1850, 1850, 1850],
    },
    {
        "id": "col-chinstrap-deception",
        "name": "Baily Head / South Shetland",
        "species": "Chinstrap Penguin (Pygoscelis antarcticus)",
        "icon": "penguin",
        "colonyType": "Major Breeding Colony",
        "population": "~50,000 pairs",
        "populationNum": 100000,
        "lat": -62.96,
        "lon": -60.51,
        "riskTier": "Moderate",
        "reason": "Active foraging corridor along brash ice edge.",
        "sparkline": [51000, 50500, 50200, 49800, 50000, 50100, 50000],
    },
    {
        "id": "col-crabeater-weddell-shelf",
        "name": "Larsen Ice Margin Aggregation",
        "species": "Crabeater Seal (Lobodon carcinophaga)",
        "icon": "seal",
        "colonyType": "Pelagic Pack-Ice Pack",
        "population": "~12,400 individuals",
        "populationNum": 12400,
        "lat": -66.85,
        "lon": -60.10,
        "riskTier": "Critical",
        "reason": "Direct overlap with freshwater plume melt front & fragmented tabular bergs.",
        "sparkline": [13200, 12900, 12600, 12500, 12450, 12400, 12400],
    },
    {
        "id": "col-emperor-halley",
        "name": "Brunt Ice Shelf Colony",
        "species": "Emperor Penguin (Aptenodytes forsteri)",
        "icon": "penguin",
        "colonyType": "Primary Breeding Sanctuary",
        "population": "~7,600 pairs",
        "populationNum": 15200,
        "lat": -75.55,
        "lon": -26.50,
        "riskTier": "High",
        "reason": "Calving rift dynamics at Brunt Ice Shelf margin.",
        "sparkline": [7400, 7450, 7500, 7550, 7600, 7580, 7600],
    },
]


@router.get("/colonies")
def get_wildlife_colonies():
    return {
        "status": "ok",
        "count": len(ANTARCTIC_COLONIES),
        "source": "SCAR / SO-GLOBEC / Antarctic Wildlife Database",
        "colonies": ANTARCTIC_COLONIES,
    }
