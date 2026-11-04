"""Application settings loaded from .env via pydantic-settings."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


_ENV_PATH = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(_ENV_PATH),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    TELEGRAM_BOT_TOKEN: str = ""
    MQTT_BROKER_HOST: str = "localhost"
    MQTT_BROKER_PORT: int = 1883
    DATABASE_URL: str = "sqlite:///./data/pranala_tani.db"
    OPEN_METEO_BASE: str = "https://api.open-meteo.com/v1/forecast"
    YR_NO_BASE: str = "https://api.met.no/weatherapi/locationforecast/2.0/compact"
    DEFAULT_LAT: float = -6.3050
    DEFAULT_LON: float = 107.3072
    WEATHER_FETCH_TIMEOUT: float = 1.5
    DATA_RETENTION_DAYS: int = 3
    WS_BROADCAST_INTERVAL: float = 1.0


settings = Settings()
