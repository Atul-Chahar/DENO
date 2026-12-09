"""Typed application settings (pydantic-settings).

Sources, highest priority first: environment variables, secret files in
``DENO_SECRETS_DIR`` (Docker/K8s secrets, one file per setting name), then the
``.env`` file in the working directory. Unknown variables are ignored.

``get_settings()`` validates once per process; in production it fails fast on
anything a real deployment can't run without.
"""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=os.getenv("DENO_ENV_FILE", ".env"),
        env_file_encoding="utf-8",
        secrets_dir=os.getenv("DENO_SECRETS_DIR") or None,
        extra="ignore",
    )

    environment: Literal["development", "test", "staging", "production"] = "development"
    log_level: Literal["debug", "info", "warning", "error"] = "info"
    log_json: bool = Field(default=True, description="JSON logs; set false for human-readable dev output")

    # --- LLM provider (NVIDIA NIM, ADR-008) ---
    nvidia_nim_api_key: SecretStr = SecretStr("")
    # More keys = more throughput: each key has its own 40/min cap, runs are spread across them, and the run
    # line (run_queue_capacity) grows with them. Comma-separated; only keys you're allowed to use.
    nvidia_nim_extra_api_keys: SecretStr = SecretStr("")
    nvidia_nim_base_url: str = "https://integrate.api.nvidia.com/v1"
    llm_model_fast: str = "nvidia/nemotron-3.5-super-vl-120b-a12b"
    llm_model_strong: str = "nvidia/nemotron-3.5-super-vl-120b-a12b"
    llm_model_judge: str = "nvidia/nemotron-3.5-super-vl-120b-a12b"
    llm_model_fallback: str = "nvidia/nemotron-3.5-lightning-30b-a3b"
    llm_requests_per_minute: int = Field(default=36, ge=1, le=40, description="NIM hard cap is 40/min per key")
    # Per call, scaled by role (fast 0.5x, strong 1.5x, judge 1x). Normal calls take 1-12 s; NIM sometimes
    # stalls a request in its queue for a minute (measured: a 54-token reply took 63 s). A short timeout
    # retries once, then falls back to the second model, instead of holding the run.
    llm_timeout_seconds: float = 20.0
    # LangChain `init_chat_model` provider. "openai" = NIM's OpenAI-compatible endpoint (json_schema
    # structured output works there; ChatNVIDIA's guided_json is rejected by NIM since 2026-09).
    llm_provider: str = "openai"
    llm_structured_method: Literal["json_schema", "json_mode", "function_calling"] = "json_schema"
    # Nemotron 3 "thinking" costs ~10x latency (0.8 s vs 7.7 s for a short structured answer) and in batch
    # judging it ran past the length limit. Roles listed here keep it; the rest send enable_thinking=false.
    llm_thinking_roles: Annotated[set[str], NoDecode] = set()
    llm_run_token_budget: int = Field(default=400_000, ge=1000, description="Hard stop per validation run")
    llm_usd_per_mtok_input: float = 0.0  # NIM trial keys are free; set for paid endpoints
    llm_usd_per_mtok_output: float = 0.0
    langfuse_public_key: str = ""
    langfuse_secret_key: SecretStr = SecretStr("")
    langfuse_host: str = "https://cloud.langfuse.com"
    embed_model: str = "nvidia/nemotron-3-embed-1b"
    rerank_model: str = "nvidia/llama-nemotron-rerank-vl-1b-v2"

    # --- Data ---
    database_url: str = Field(default="", description="postgresql+asyncpg://… (Supabase Postgres)")
    valkey_url: str = "redis://127.0.0.1:6379/0"
    # --- Web search (X, LinkedIn posts and Product Hunt discovery use `site:` queries; docs/15) ---
    # exa: Exa's hosted search; needs no key (EXA_API_KEY only raises the rate limit). brave: the Brave
    # Search API (needs a key; the only backend with a real X index). searxng: a self-hosted SearXNG.
    # none: those sources report "web search is not configured" and every other source still runs.
    web_search_provider: Literal["exa", "brave", "searxng", "none"] = "exa"
    searxng_url: str = "http://127.0.0.1:8890"
    brave_search_api_key: SecretStr = SecretStr("")
    exa_api_key: SecretStr = SecretStr("")

    # --- Jobs (docs/15) ---
    # taskiq: Valkey queue + a worker process (local dev). vercel_queue: one Vercel Queues message per
    # graph run, executed by a push subscriber function (production; no worker to keep running).
    task_runner: Literal["taskiq", "vercel_queue"] = "taskiq"
    # A run hands itself off before the function limit (300 s on Vercel Hobby): the delivery ends,
    # the queue redelivers it, and the graph resumes from its Postgres checkpoint.
    run_time_budget_s: int = Field(default=270, ge=30)
    # Fair line for graph runs (deno_core.runqueue): all runs share one NIM key, so only this many execute at
    # once and the rest wait their turn with a visible place in line instead of all slowing down and failing.
    run_queue_capacity: int = Field(default=2, ge=1, le=20)
    run_queue_max_waiting: int = Field(default=60, ge=1, description="beyond this, new runs are refused (503)")
    run_queue_avg_run_s: int = Field(default=240, ge=30, description="for the 'about N min' estimate")
    # Vercel Cron sends "Authorization: Bearer $CRON_SECRET" to /internal/cron/*. Empty = 404.
    cron_secret: SecretStr = SecretStr("")

    # --- Sources (Phase 5) ---
    # Hosts whose robots.txt disallows bots but the operator has decided (after legal review)
    # to fetch anyway, e.g. "www.linkedin.com,cdn.syndication.twimg.com". Empty = obey robots.txt.
    sources_robots_opt_in: Annotated[set[str], NoDecode] = set()
    sources_user_agent: str = ""
    # Optional: raises GitHub's limit for reading repos linked in ideas (60/h per IP without it).
    github_token: SecretStr = SecretStr("")
    takedown_rate_limit_per_hour: int = 5

    # --- Auth (Supabase, ADR-003) ---
    supabase_url: str = ""
    supabase_jwt_audience: str = "authenticated"
    supabase_legacy_jwt_secret: SecretStr = SecretStr("")
    # Server-side only (account deletion through the Auth admin API). Never in web/.
    supabase_secret_key: SecretStr = SecretStr("")

    # --- Studio (docs/18): media providers, storage, limits ---
    # Stock video/photos and CC0 sounds for the founder's AI. Empty key = that provider is off.
    pexels_api_key: SecretStr = SecretStr("")
    pixabay_api_key: SecretStr = SecretStr("")
    freesound_api_key: SecretStr = SecretStr("")
    # Private Supabase Storage bucket for review copies, posters, contact sheets (created by migration 0006).
    studio_bucket: str = "studio"
    studio_upload_max_bytes: int = Field(default=50 * 1024 * 1024, ge=1024, description="Supabase free plan: 50 MB")
    # Saved studio versions per month by plan (free/pro); internal is unlimited.
    studio_versions_per_month_free: int = 30
    studio_versions_per_month_pro: int = 1000
    # MCP per-founder rate limits (per minute) by tool group, and media searches per hour.
    mcp_reads_per_minute: int = 120
    mcp_writes_per_minute: int = 30
    media_searches_per_hour: int = 60

    # --- Billing (Stripe, ADR-012). Billing endpoints return 503 until these are set. ---
    stripe_secret_key: SecretStr = SecretStr("")
    stripe_webhook_secret: SecretStr = SecretStr("")
    stripe_price_pro: str = ""  # price_… for the Pro monthly subscription
    # --- Payments (Razorpay, decided 2026-11-16; docs/10). Checkout returns 503 until the key pair is set. ---
    razorpay_key_id: str = ""  # rzp_live_… or rzp_test_… (public: the browser's checkout needs it)
    razorpay_key_secret: SecretStr = SecretStr("")
    razorpay_webhook_secret: SecretStr = SecretStr("")  # Dashboard → Webhooks → the secret you set there
    razorpay_plan_monthly: str = ""  # plan_… for Monthly (Dashboard → Subscriptions → Plans); empty = no Monthly
    # Public URL of this API: the MCP server's OAuth resource identifier is "<api_url>/mcp" (docs/16).
    api_url: str = "http://localhost:8000"
    app_url: str = "http://localhost:3000"  # where Stripe sends people back after checkout / portal

    # --- Observability (ADR-013) ---
    sentry_dsn: SecretStr = SecretStr("")
    sentry_traces_sample_rate: float = Field(default=0.05, ge=0, le=1)
    metrics_token: SecretStr = SecretStr("")  # bearer token for GET /metrics; empty = only from localhost
    worker_metrics_port: int = 9000

    # --- HTTP ---
    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    web_origins: Annotated[list[str], NoDecode] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    request_max_bytes: int = 1_048_576
    api_rate_limit_per_minute: int = 60
    scraped_text_retention_days: int = 90

    @field_validator("web_origins", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [o.strip() for o in value.split(",") if o.strip()]
        return value

    @field_validator("sources_robots_opt_in", "llm_thinking_roles", mode="before")
    @classmethod
    def _split_hosts(cls, value: object) -> object:
        if isinstance(value, str):
            return {h.strip().lower() for h in value.split(",") if h.strip()}
        return value

    def nim_keys(self) -> list[str]:
        """The primary NIM key first, then the extra ones; blanks and duplicates dropped."""
        raw = [
            self.nvidia_nim_api_key.get_secret_value(),
            *self.nvidia_nim_extra_api_keys.get_secret_value().split(","),
        ]
        return list(dict.fromkeys(k.strip() for k in raw if k.strip()))

    @property
    def llm_enabled(self) -> bool:
        """Idea validation and content plans call NVIDIA NIM; the video tools never do. Without a key the server
        still starts and those two features answer that they are switched off (docs/27)."""
        return bool(self.nim_keys())

    @property
    def run_queue_slots(self) -> int:
        """Runs that execute at once: ``run_queue_capacity`` per NIM key."""
        return self.run_queue_capacity * max(1, len(self.nim_keys()))

    @model_validator(mode="after")
    def _production_requirements(self) -> Settings:
        if self.environment != "production":
            return self
        missing = [
            name
            for name, ok in {
                "SUPABASE_URL": bool(self.supabase_url),
                "DATABASE_URL": self.database_url.startswith("postgresql"),
                "BRAVE_SEARCH_API_KEY": self.web_search_provider != "brave"
                or bool(self.brave_search_api_key.get_secret_value()),
            }.items()
            if not ok
        ]
        if missing:
            raise ValueError(f"production requires: {', '.join(missing)}")
        return self

    @property
    def web_search_api_key(self) -> str:
        keys = {"brave": self.brave_search_api_key, "exa": self.exa_api_key}
        return keys[self.web_search_provider].get_secret_value() if self.web_search_provider in keys else ""

    @property
    def billing_enabled(self) -> bool:
        return bool(self.stripe_secret_key.get_secret_value() and self.stripe_price_pro)

    @property
    def razorpay_enabled(self) -> bool:
        return bool(self.razorpay_key_id and self.razorpay_key_secret.get_secret_value())

    @property
    def auth_enabled(self) -> bool:
        return bool(self.supabase_url)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
