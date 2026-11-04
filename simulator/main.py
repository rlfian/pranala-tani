"""PRANALA-TANI IoT Telemetry Simulator — generates realistic sensor data for testing."""

import argparse
import json
import math
import os
import random
import signal
import sys

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

import time
from datetime import datetime, timezone

import requests
from colorama import Fore, Style, init as colorama_init

# ── Optional MQTT ────────────────────────────────────────────────────────
try:
    import paho.mqtt.client as mqtt

    MQTT_AVAILABLE = True
except ImportError:
    MQTT_AVAILABLE = False

colorama_init(autoreset=True)

BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")
MQTT_BROKER = os.getenv("MQTT_BROKER_HOST", "localhost")
MQTT_PORT = int(os.getenv("MQTT_BROKER_PORT", "1883"))

_running = True


def _handle_sigint(_sig, _frame):
    global _running
    _running = False
    print(f"\n{Fore.YELLOW}⏹  Simulator dihentikan.{Style.RESET_ALL}")


signal.signal(signal.SIGINT, _handle_sigint)


# ── State holder for random-walk continuity ──────────────────────────────
class SensorState:
    def __init__(self):
        self.temperature = 28.0
        self.humidity = 75.0
        self.pressure = 1010.0
        self.rainfall = 0.5
        self.soil_moisture = 50.0
        self.water_level = 40.0
        self.battery = 95
        self.tick = 0

    def _walk(self, current, low, high, step):
        delta = random.uniform(-step, step)
        return round(max(low, min(high, current + delta)), 2)


# ── Scenario Generators ─────────────────────────────────────────────────

def gen_normal(s: SensorState) -> dict:
    s.temperature = s._walk(s.temperature, 26, 30, 0.3)
    s.humidity = s._walk(s.humidity, 70, 85, 1.0)
    s.pressure = s._walk(s.pressure, 1008, 1013, 0.3)
    s.rainfall = s._walk(s.rainfall, 0, 2, 0.2)
    s.soil_moisture = s._walk(s.soil_moisture, 40, 60, 0.8)
    s.water_level = s._walk(s.water_level, 30, 50, 0.5)
    return _pack(s, "normal")


def gen_hujan_ekstrem(s: SensorState) -> dict:
    progress = min(s.tick / 10, 1.0)  # ramps over 10 intervals
    s.rainfall = round(5 + progress * 30 + random.uniform(-2, 3), 2)
    s.rainfall = max(0, s.rainfall)
    s.water_level = round(s.water_level + random.uniform(3, 8), 2)
    s.water_level = min(s.water_level, 300)
    s.soil_moisture = s._walk(s.soil_moisture, 80, 95, 1.5)
    s.soil_moisture = max(s.soil_moisture, 80)
    s.pressure = s._walk(s.pressure, 1002, 1006, 0.5)
    s.temperature = s._walk(s.temperature, 23, 27, 0.3)
    s.humidity = s._walk(s.humidity, 88, 98, 0.5)
    return _pack(s, "hujan_ekstrem")


def gen_kering(s: SensorState) -> dict:
    s.rainfall = 0.0
    s.temperature = s._walk(s.temperature, 34, 38, 0.4)
    s.temperature = max(s.temperature, 33)
    s.humidity = s._walk(s.humidity, 30, 50, 1.0)
    s.humidity = min(s.humidity, 55)
    s.soil_moisture = s._walk(s.soil_moisture, 15, 25, 0.6)
    s.soil_moisture = min(s.soil_moisture, 30)
    s.pressure = s._walk(s.pressure, 1010, 1016, 0.3)
    s.water_level = s._walk(s.water_level, 5, 20, 0.8)
    s.water_level = max(s.water_level, 3)
    return _pack(s, "kering_berkepanjangan")


def gen_sensor_rusak(s: SensorState) -> dict:
    base = gen_normal(s)
    fields = ["temperature_c", "humidity_pct", "pressure_hpa",
              "rainfall_mm", "soil_moisture_pct", "water_level_cm"]

    # Randomly corrupt 1-3 fields per reading
    targets = random.sample(fields, k=random.randint(1, 3))
    for f in targets:
        fault = random.choice(["none", "spike", "nan"])
        if fault == "none":
            base[f] = None
        elif fault == "spike":
            spikes = {
                "temperature_c": -50.0,
                "humidity_pct": 100.0,
                "pressure_hpa": 800.0,
                "rainfall_mm": 499.0,
                "soil_moisture_pct": 0.0,
                "water_level_cm": 999.0,
            }
            base[f] = spikes.get(f, 0)
        else:
            base[f] = float("nan")

    base["scenario_tag"] = "sensor_rusak"
    return base


def _pack(s: SensorState, tag: str) -> dict:
    s.battery = max(0, s.battery - random.choice([0, 0, 0, 1]))
    return {
        "temperature_c": s.temperature,
        "humidity_pct": s.humidity,
        "pressure_hpa": s.pressure,
        "rainfall_mm": s.rainfall,
        "soil_moisture_pct": s.soil_moisture,
        "water_level_cm": s.water_level,
        "battery_pct": s.battery,
        "scenario_tag": tag,
    }


SCENARIOS = {
    "normal": gen_normal,
    "hujan_ekstrem": gen_hujan_ekstrem,
    "kering_berkepanjangan": gen_kering,
    "sensor_rusak": gen_sensor_rusak,
}


# ── Output Formatting ───────────────────────────────────────────────────

def _color_for_scenario(tag: str) -> str:
    return {
        "normal": Fore.GREEN,
        "hujan_ekstrem": Fore.BLUE,
        "kering_berkepanjangan": Fore.RED,
        "sensor_rusak": Fore.MAGENTA,
    }.get(tag, Fore.WHITE)


def _print_reading(payload: dict, status_code: int | None):
    c = _color_for_scenario(payload.get("scenario_tag", ""))
    sc = f"{Fore.GREEN}{status_code}" if status_code == 200 else f"{Fore.RED}{status_code}"
    ts = payload.get("ts", "?")

    print(f"\n{c}{'-' * 60}")
    print(f"{c}[SENSOR]  {payload['device_id']}  |  {ts}")
    print(f"{c}{'-' * 60}{Style.RESET_ALL}")

    fields = [
        ("🌡  Temp", "temperature_c", "°C"),
        ("💧 Humid", "humidity_pct", "%"),
        ("🌧  Rain", "rainfall_mm", "mm"),
        ("🌱 Soil", "soil_moisture_pct", "%"),
        ("🌊 Water", "water_level_cm", "cm"),
        ("🔘 Press", "pressure_hpa", "hPa"),
        ("🔋 Batt", "battery_pct", "%"),
    ]
    for label, key, unit in fields:
        val = payload.get(key)
        if val is None:
            display = f"{Fore.YELLOW}NULL"
        elif isinstance(val, float) and math.isnan(val):
            display = f"{Fore.RED}NaN"
        else:
            display = f"{val} {unit}"
        print(f"  {label:>12}: {display}{Style.RESET_ALL}")

    print(f"  {'📶 Status':>12}: {sc}{Style.RESET_ALL}")
    print(f"  {'🏷  Scenario':>12}: {payload.get('scenario_tag', '?')}")


# ── Senders ──────────────────────────────────────────────────────────────

def send_http(payload: dict) -> int | None:
    url = f"{BACKEND_URL}/api/v1/telemetry"
    try:
        # NaN is not valid JSON — replace with None before sending
        clean = _sanitize_for_json(payload)
        resp = requests.post(url, json=clean, timeout=5)
        return resp.status_code
    except requests.RequestException as exc:
        print(f"{Fore.RED}  ⚠  HTTP Error: {exc}{Style.RESET_ALL}")
        return None


def _sanitize_for_json(d: dict) -> dict:
    """Replace NaN/inf with None so json.dumps doesn't choke."""
    out = {}
    for k, v in d.items():
        if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
            out[k] = None
        else:
            out[k] = v
    return out


def send_mqtt(client, device_id: str, payload: dict):
    topic = f"pranala/telemetry/{device_id}"
    clean = _sanitize_for_json(payload)
    client.publish(topic, json.dumps(clean, default=str))


# ── Main Loop ────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(
        description="PRANALA-TANI IoT Telemetry Simulator",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument(
        "--scenario", "-s",
        choices=list(SCENARIOS.keys()),
        default="normal",
        help="Simulation scenario (default: normal)",
    )
    parser.add_argument(
        "--interval", "-i",
        type=float,
        default=3.0,
        help="Seconds between readings (default: 3)",
    )
    parser.add_argument(
        "--device-id", "-d",
        default="node-sawah-01",
        help="Device identifier (default: node-sawah-01)",
    )
    parser.add_argument(
        "--mqtt",
        action="store_true",
        help="Also publish via MQTT",
    )
    args = parser.parse_args()

    generator = SCENARIOS[args.scenario]
    state = SensorState()

    mqtt_client = None
    if args.mqtt:
        if not MQTT_AVAILABLE:
            print(f"{Fore.RED}paho-mqtt not installed. Run: pip install paho-mqtt{Style.RESET_ALL}")
            sys.exit(1)
        mqtt_client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
        try:
            mqtt_client.connect(MQTT_BROKER, MQTT_PORT)
            mqtt_client.loop_start()
            print(f"{Fore.CYAN}📡 MQTT connected to {MQTT_BROKER}:{MQTT_PORT}{Style.RESET_ALL}")
        except Exception as exc:
            print(f"{Fore.RED}MQTT connection failed: {exc}{Style.RESET_ALL}")
            mqtt_client = None

    color = _color_for_scenario(args.scenario)
    print(f"\n{color}{'=' * 60}")
    print(f"  PRANALA-TANI Simulator")
    print(f"  Scenario : {args.scenario}")
    print(f"  Device   : {args.device_id}")
    print(f"  Interval : {args.interval}s")
    print(f"  Backend  : {BACKEND_URL}")
    print(f"{'=' * 60}{Style.RESET_ALL}\n")

    while _running:
        reading = generator(state)
        state.tick += 1

        reading["device_id"] = args.device_id
        reading["ts"] = datetime.now(timezone.utc).isoformat()
        reading["source"] = "simulator"

        status = send_http(reading)
        _print_reading(reading, status)

        if mqtt_client:
            send_mqtt(mqtt_client, args.device_id, reading)
            print(f"  {'📤 MQTT':>12}: published")

        time.sleep(args.interval)

    if mqtt_client:
        mqtt_client.loop_stop()
        mqtt_client.disconnect()


if __name__ == "__main__":
    main()
