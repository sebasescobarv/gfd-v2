from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )

    # ======================
    # App
    # ======================
    PROJECT_NAME: str = Field(default="GFD – Gestión Minera (Backend V1)")
    ENVIRONMENT: str = Field(default="dev")

    # ======================
    # CORS
    # ======================
    CORS_ORIGINS: str = Field(
        default="http://localhost:3000,http://localhost:5173"
    )

    @property
    def CORS_ORIGINS_LIST(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    # ======================
    # Database
    # ======================
    DATABASE_URL: str
    DATABASE_URL_SYNC: str

    # ======================
    # JWT / Security
    # ======================
    JWT_SECRET: str = Field(default="change_me")
    JWT_ALGORITHM: str = Field(default="HS256")
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60)


settings = Settings()
