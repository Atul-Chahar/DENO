"""Test isolation: no real database file, no auth provider, no network by default."""

import os
import tempfile
from pathlib import Path

import pytest

# Must run before any deno_* import: settings are read at import time.
_TMP = Path(tempfile.mkdtemp(prefix="deno-tests-"))
os.environ["ENVIRONMENT"] = "test"
os.environ["SUPABASE_URL"] = ""
os.environ["LOG_JSON"] = "false"
# A dummy NIM key: tests create validation runs, which a server without a key refuses (docs/27). Never called.
os.environ["NVIDIA_NIM_API_KEY"] = "test-not-a-real-key"


def pytest_collection_modifyitems(config: pytest.Config, items: list[pytest.Item]) -> None:
    live_dir = Path(__file__).parent / "live"
    for item in items:
        if live_dir in Path(str(item.fspath)).parents:
            item.add_marker(pytest.mark.live)
