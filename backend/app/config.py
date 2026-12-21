from pathlib import Path
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        extra="ignore",
    )
    database_url: str = "sqlite:///./demo.db"
    auth_mode: str = "jwt"
    admin_api_token: SecretStr = SecretStr("")

    jwt_jwks_url: str = ""
    jwt_issuer: str = ""
    jwt_audience: str = ""

    groq_api_key: SecretStr = SecretStr("")
    groq_model: str = "openai/gpt-oss-120b"

    allowed_origins: str = "http://localhost:5173"
    allowed_tables: str = "orders,customers"

    @property
    def origins(self) -> list[str]:
        return [
            s.strip()
            for s in self.allowed_origins.split(",")
            if s.strip()
        ]

    @property
    def tables(self) -> list[str]:
        return [
            s.strip()
            for s in self.allowed_tables.split(",")
            if s.strip()
        ]

