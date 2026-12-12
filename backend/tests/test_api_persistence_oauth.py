"""Tests for GitHub OAuth, Share links, Comparison history, and Benchmark API."""

from __future__ import annotations

from urllib.parse import parse_qs, urlparse

import pytest
from httpx import AsyncClient

from app.core.config import settings


@pytest.mark.asyncio
async def test_health_and_catalog_endpoints(api_client: AsyncClient) -> None:
    health = await api_client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    catalog = await api_client.get("/api/algorithms")
    assert catalog.status_code == 200
    body = catalog.json()
    assert len(body["languages"]) == 6
    algo_ids = {a["id"] for a in body["algorithms"]}
    assert {"quicksort", "bubble_sort", "binary_search", "counting_sort", "radix_sort"} <= algo_ids
    for algo in body["algorithms"]:
        assert algo["category"] in {"sorting", "searching"}
        if algo["available"]:
            assert len(algo["sources"]) == 6


@pytest.mark.asyncio
async def test_compare_algorithm_and_language_benchmark(api_client: AsyncClient) -> None:
    # Algorithm benchmark mode (two sorting algorithms on Go)
    resp = await api_client.post(
        "/api/compare",
        json={
            "array_size": 15,
            "distribution": "reversed",
            "seed": 123,
            "algorithms": ["quicksort", "merge_sort"],
            "languages": ["go", "go"],
            "benchmark_mode": "algorithm",
            "benchmark_language": "go",
            "benchmark_sizes": [100, 250],
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert len(data["runs"]) == 2
    assert data["runs"][0]["result"] == data["runs"][1]["result"]
    assert len(data["runs"][0]["code_lines"]) > 0
    assert len(data["benchmarks"]) == 4

    # Language benchmark mode (binary_search across 6 languages, not_found scenario)
    lang_resp = await api_client.post(
        "/api/compare",
        json={
            "array_size": 15,
            "distribution": "sorted",
            "seed": 77,
            "algorithms": ["binary_search"],
            "languages": ["python"],
            "benchmark_mode": "language",
            "benchmark_algorithm": "binary_search",
            "benchmark_sizes": [100, 250],
            "options": {"search_scenario": "not_found"},
        },
    )
    assert lang_resp.status_code == 200, lang_resp.text
    lang_data = lang_resp.json()
    assert lang_data["runs"][0]["result"] == [-1]
    assert len(lang_data["benchmarks"]) == 12  # 6 languages * 2 sizes
    assert {b["language"] for b in lang_data["benchmarks"]} == {
        "python",
        "javascript",
        "go",
        "rust",
        "cpp",
        "java",
    }


@pytest.mark.asyncio
async def test_oauth_share_and_history_persistence(
    api_client: AsyncClient,
    clean_db: None,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "github_client_id", "test-client-id")
    monkeypatch.setattr(settings, "github_client_secret", "test-client-secret")

    # Guest cannot access profile or history
    me_guest = await api_client.get("/api/auth/me")
    assert me_guest.status_code == 401
    hist_guest = await api_client.get("/api/me/comparisons")
    assert hist_guest.status_code == 401

    # Guest can still create and view public shared comparisons
    guest_share = await api_client.post(
        "/api/comparisons",
        json={
            "config": {"algorithms": ["quicksort", "bubble_sort"], "array_size": 10},
            "summary": {"benchmarks": [], "runs": []},
        },
    )
    assert guest_share.status_code == 201
    guest_record = guest_share.json()
    assert len(guest_record["id"]) == 10
    assert guest_record["user_id"] is None

    fetched_guest = await api_client.get(f"/api/comparisons/{guest_record['id']}")
    assert fetched_guest.status_code == 200
    assert fetched_guest.json()["id"] == guest_record["id"]

    # Step 1: OAuth redirect sets CSRF state cookie
    login_resp = await api_client.get("/api/auth/github", follow_redirects=False)
    assert login_resp.status_code == 302
    loc = urlparse(login_resp.headers["location"])
    state_param = parse_qs(loc.query)["state"][0]
    assert settings.oauth_state_cookie_name in api_client.cookies

    # CSRF mismatch rejected
    bad_cb = await api_client.get(
        "/api/auth/github/callback?code=abc&state=wrong-state",
        follow_redirects=False,
    )
    assert bad_cb.status_code == 400

    # Step 2: Successful GitHub OAuth callback issues HttpOnly JWT cookie
    async def fake_exchange(code: str, http_client=None):
        assert code == "valid-code"
        return {
            "id": 998877,
            "login": "octo-tester",
            "name": "Octo Tester",
            "avatar_url": "https://avatars.githubusercontent.com/u/998877",
        }

    monkeypatch.setattr("app.main.exchange_github_code", fake_exchange)
    cb_resp = await api_client.get(
        f"/api/auth/github/callback?code=valid-code&state={state_param}",
        follow_redirects=False,
    )
    assert cb_resp.status_code == 302
    assert settings.session_cookie_name in api_client.cookies

    me_resp = await api_client.get("/api/auth/me")
    assert me_resp.status_code == 200
    assert me_resp.json()["username"] == "octo-tester"

    # Create 12 comparisons -> /api/me/comparisons returns latest 10 in descending order
    created_ids: list[str] = []
    for i in range(12):
        res = await api_client.post(
            "/api/comparisons",
            json={
                "config": {"algorithms": ["quicksort"], "array_size": 10 + i},
                "summary": {"index": i},
            },
        )
        assert res.status_code == 201
        created_ids.append(res.json()["id"])

    history = await api_client.get("/api/me/comparisons")
    assert history.status_code == 200
    items = history.json()["items"]
    assert len(items) == 10
    assert [item["id"] for item in items] == list(reversed(created_ids[-10:]))

    # Logout clears session cookie
    logout_resp = await api_client.post("/api/auth/logout")
    assert logout_resp.status_code == 200
    me_after = await api_client.get("/api/auth/me")
    assert me_after.status_code == 401
