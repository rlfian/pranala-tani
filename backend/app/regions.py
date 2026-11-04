"""PRANALA-TANI Regional Agricultural Nodes across Indonesia.

Manages national rice granaries with geographic coordinates, localized baselines,
live weather fusion queries, and multi-region telemetry synthesis.
"""

from typing import Any, Dict, List
from app.fusion import run_fusion
from app.schemas import StatusLevel

REGIONS: List[Dict[str, Any]] = [
    {
        "id": "jabar-karawang",
        "name": "Karawang (Pantura)",
        "province": "Jawa Barat",
        "island": "Jawa",
        "lat": -6.3050,
        "lon": 107.3072,
        "area_ha": 97000,
        "main_crop": "Padi Ciherang / Inpari 32",
        "tanggul_capacity_cm": 160,
        "x": 30,  # % on SVG map
        "y": 62,
    },
    {
        "id": "jabar-indramayu",
        "name": "Indramayu (Tarum Timur)",
        "province": "Jawa Barat",
        "island": "Jawa",
        "lat": -6.5599,
        "lon": 108.3249,
        "area_ha": 115000,
        "main_crop": "Padi Mekongga",
        "tanggul_capacity_cm": 170,
        "x": 34,
        "y": 63,
    },
    {
        "id": "jateng-klaten",
        "name": "Klaten (Solo Raya)",
        "province": "Jawa Tengah",
        "island": "Jawa",
        "lat": -7.7056,
        "lon": 110.6015,
        "area_ha": 42000,
        "main_crop": "Padi Rojolele Srinuk",
        "tanggul_capacity_cm": 150,
        "x": 39,
        "y": 68,
    },
    {
        "id": "jatim-ngawi",
        "name": "Ngawi (DAS Solo)",
        "province": "Jawa Timur",
        "island": "Jawa",
        "lat": -7.4039,
        "lon": 111.4455,
        "area_ha": 55000,
        "main_crop": "Padi Inpari 42",
        "tanggul_capacity_cm": 180,
        "x": 43,
        "y": 67,
    },
    {
        "id": "bali-tabanan",
        "name": "Tabanan (Subang Subak)",
        "province": "Bali",
        "island": "Bali & Nusa Tenggara",
        "lat": -8.5411,
        "lon": 115.1246,
        "area_ha": 22000,
        "main_crop": "Padi Beras Merah Jatiluwih",
        "tanggul_capacity_cm": 140,
        "x": 52,
        "y": 72,
    },
    {
        "id": "sulsel-sidrap",
        "name": "Sidrap (Sidenreng Rappang)",
        "province": "Sulawesi Selatan",
        "island": "Sulawesi",
        "lat": -3.9272,
        "lon": 119.7997,
        "area_ha": 48000,
        "main_crop": "Padi Ciliwung / Sintanur",
        "tanggul_capacity_cm": 165,
        "x": 62,
        "y": 52,
    },
    {
        "id": "sumut-deliserdang",
        "name": "Deli Serdang",
        "province": "Sumatera Utara",
        "island": "Sumatera",
        "lat": 3.5852,
        "lon": 98.6756,
        "area_ha": 62000,
        "main_crop": "Padi Ciherang",
        "tanggul_capacity_cm": 155,
        "x": 12,
        "y": 25,
    },
    {
        "id": "kalsel-baritokuala",
        "name": "Barito Kuala (Pasang Surut)",
        "province": "Kalimantan Selatan",
        "island": "Kalimantan",
        "lat": -3.3194,
        "lon": 114.5908,
        "area_ha": 58000,
        "main_crop": "Padi Siam Unus Lokal",
        "tanggul_capacity_cm": 175,
        "x": 50,
        "y": 48,
    },
    {
        "id": "papua-merauke",
        "name": "Merauke (Food Estate)",
        "province": "Papua Selatan",
        "island": "Papua",
        "lat": -8.4991,
        "lon": 140.4011,
        "area_ha": 120000,
        "main_crop": "Padi Inpara Rawa",
        "tanggul_capacity_cm": 200,
        "x": 93,
        "y": 74,
    },
]


def get_all_regions() -> List[Dict[str, Any]]:
    return REGIONS


def get_region_by_id(region_id: str) -> Dict[str, Any] | None:
    for r in REGIONS:
        if r["id"] == region_id:
            return r
    return None
