"""Application settings."""

from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="REGFORGE_", env_file=".env", extra="ignore")

    environment: str = "development"
    cors_origins: str = "http://localhost:3000"
    database_url: str = "sqlite+aiosqlite:///./regforge.db"
    auto_create_tables: bool = True
    secret_key: str = "dev-secret-change-in-production"
    access_token_minutes: int = 30
    refresh_token_days: int = 14
    gemini_api_key: str | None = None
    ai_timeout_seconds: float = 120.0
    gemini_models: str = "gemini-2.0-flash,gemini-1.5-flash,gemini-1.5-flash-8b"
    github_client_id: str | None = None
    github_client_secret: str | None = None
    github_webhook_secret: str | None = None
    github_oauth_redirect_uri: str | None = None
    frontend_base_url: str = "http://localhost:3000"
    public_base_url: str = "http://localhost:8000"
    monitor_interval_minutes: int = 5
    monitor_enabled: bool = True
    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None
    seed_demo_account: bool = True
    seed_dev_accounts: bool = True
    demo_email: str = "demo@regforge.example"
    demo_password: str = "demo12345"
    dev_admin_email: str = "admin@regforge.example"
    dev_admin_password: str = "admin12345"
    dev_mock_user_email: str = "user@regforge.example"
    dev_mock_user_password: str = "user12345"
    log_level: str = "INFO"
    platform_admin_emails: str = "admin@regforge.example"

    @property
    def stripe_configured(self) -> bool:
        return bool(self.stripe_secret_key)

    @property
    def mock_billing_available(self) -> bool:
        return not self.stripe_configured

    @property
    def demo_enabled(self) -> bool:
        return self.seed_demo_account and not self.is_production

    @property
    def dev_accounts_enabled(self) -> bool:
        return self.seed_dev_accounts and not self.is_production

    @property
    def mock_integrations_enabled(self) -> bool:
        return not self.is_production

    @property
    def require_compliance_auth(self) -> bool:
        return self.is_production

    @property
    def json_logs(self) -> bool:
        return self.is_production

    @property
    def platform_admin_email_list(self) -> list[str]:
        return [e.strip().lower() for e in self.platform_admin_emails.split(",") if e.strip()]

    def is_platform_admin_email(self, email: str) -> bool:
        admins = self.platform_admin_email_list
        if not admins:
            return False
        return email.lower() in admins

    @property
    def github_redirect_uri(self) -> str:
        if self.github_oauth_redirect_uri:
            return self.github_oauth_redirect_uri
        return f"{self.public_base_url}/api/integrations/github/oauth/callback"

    @property
    def github_oauth_configured(self) -> bool:
        return bool(self.github_client_id and self.github_client_secret)

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def gemini_model_list(self) -> list[str]:
        return [m.strip() for m in self.gemini_models.split(",") if m.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment.lower() in {"production", "prod"}

    @property
    def uses_default_secret(self) -> bool:
        return self.secret_key == "dev-secret-change-in-production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
