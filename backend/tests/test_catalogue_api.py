from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.catalogue.models import Genre, Movie, TMDBResponseCache, TVShow

pytestmark = pytest.mark.django_db


class FakeResponse:
    def __init__(self, payload, status_code=200):
        self.payload = payload
        self.status_code = status_code
        self.ok = 200 <= status_code < 300

    def json(self):
        return self.payload


@pytest.fixture(autouse=True)
def configure_tmdb_key(settings):
    settings.TMDB_API_KEY = "catalogue-test-key"


def fake_tmdb(monkeypatch, responses):
    calls = []
    pending = list(responses)

    def fake_get(url, params, timeout, headers):
        calls.append({"url": url, "params": params, "timeout": timeout, "headers": headers})
        response = pending.pop(0)
        if isinstance(response, Exception):
            raise response
        return response

    monkeypatch.setattr("apps.catalogue.services.requests.get", fake_get)
    return calls


def test_movie_list_uses_tmdb_pagination_persists_metadata_and_caches(monkeypatch):
    calls = fake_tmdb(
        monkeypatch,
        [
            FakeResponse(
                {
                    "page": 2,
                    "total_pages": 14,
                    "total_results": 276,
                    "results": [
                        {
                            "id": 601,
                            "title": "The Lantern",
                            "original_title": "La Lanterne",
                            "overview": "A story after dark.",
                            "poster_path": "/lantern.jpg",
                            "backdrop_path": "/night.jpg",
                            "release_date": "2025-03-04",
                            "popularity": 46.25,
                            "vote_average": 7.8,
                            "original_language": "fr",
                            "genre_ids": [18],
                        }
                    ],
                }
            )
        ],
    )
    client = APIClient()

    first = client.get("/api/v1/catalogue/movies/popular/?page=2")
    second = client.get("/api/v1/catalogue/movies/popular/?page=2")

    assert first.status_code == 200
    assert first.data["data"]["page"] == 2
    assert first.data["data"]["total_pages"] == 14
    assert first.data["data"]["results"][0]["poster_url"].endswith("/w500/lantern.jpg")
    assert calls[0]["url"].endswith("/movie/popular")
    assert calls[0]["params"]["api_key"] == "catalogue-test-key"
    assert "catalogue-test-key" not in str(first.data)
    assert calls[0]["timeout"] > 0
    assert len(calls) == 1
    assert Movie.objects.count() == 1
    assert TMDBResponseCache.objects.filter(endpoint="movie/popular").count() == 1


def test_trending_tv_persists_tv_metadata(monkeypatch):
    fake_tmdb(
        monkeypatch,
        [
            FakeResponse(
                {
                    "page": 1,
                    "total_pages": 1,
                    "total_results": 1,
                    "results": [
                        {
                            "id": 902,
                            "name": "Northbound",
                            "original_name": "Au Nord",
                            "first_air_date": "2024-01-11",
                            "original_language": "fr",
                            "number_of_seasons": 2,
                            "number_of_episodes": 16,
                            "status": "Returning Series",
                        }
                    ],
                }
            )
        ],
    )

    response = APIClient().get("/api/v1/catalogue/tv/trending/")
    show = TVShow.objects.get(tmdb_id=902)

    assert response.status_code == 200
    assert response.data["data"]["results"][0]["display_title"] == "Northbound"
    assert show.number_of_seasons == 2
    assert show.number_of_episodes == 16
    assert show.status == "Returning Series"


def test_search_returns_movies_and_tv_but_excludes_people(monkeypatch):
    fake_tmdb(
        monkeypatch,
        [
            FakeResponse(
                {
                    "page": 1,
                    "total_pages": 1,
                    "total_results": 3,
                    "results": [
                        {"id": 21, "media_type": "movie", "title": "North Star"},
                        {"id": 22, "media_type": "tv", "name": "North Shore"},
                        {"id": 23, "media_type": "person", "name": "North Actor"},
                    ],
                }
            )
        ],
    )

    response = APIClient().get("/api/v1/catalogue/search/?query=north&page=1")

    assert response.status_code == 200
    assert [item["media_type"] for item in response.data["data"]["results"]] == ["movie", "tv"]
    assert response.data["data"]["total_results"] == 3


def test_movie_detail_saves_genres_and_refreshes_existing_tmdb_record(monkeypatch):
    calls = fake_tmdb(
        monkeypatch,
        [
            FakeResponse({"id": 77, "title": "First Cut", "genres": [{"id": 18, "name": "Drama"}]}),
            FakeResponse({"id": 77, "title": "Final Cut", "genres": [{"id": 18, "name": "Drama"}]}),
        ],
    )
    client = APIClient()

    first = client.get("/api/v1/catalogue/movies/77/")
    cached_row = TMDBResponseCache.objects.get(endpoint="movie/77")
    cached_row.expires_at = timezone.now() - timedelta(seconds=1)
    cached_row.save(update_fields=["expires_at"])
    second = client.get("/api/v1/catalogue/movies/77/")
    movie = Movie.objects.get(tmdb_id=77)

    assert first.status_code == second.status_code == 200
    assert movie.title == "Final Cut"
    assert movie.genres.get().name == "Drama"
    assert Genre.objects.filter(tmdb_id=18, media_type="movie").count() == 1
    assert len(calls) == 2


def test_tv_detail_maps_metadata_and_uses_tv_genres(monkeypatch):
    fake_tmdb(
        monkeypatch,
        [
            FakeResponse(
                {
                    "id": 88,
                    "name": "The Long Night",
                    "original_name": "La Nuit",
                    "overview": "A television story.",
                    "first_air_date": "2020-05-01",
                    "last_air_date": "2022-10-12",
                    "number_of_seasons": 3,
                    "number_of_episodes": 24,
                    "status": "Ended",
                    "genres": [{"id": 18, "name": "Drama"}],
                }
            )
        ],
    )

    response = APIClient().get("/api/v1/catalogue/tv/88/")
    show = TVShow.objects.get(tmdb_id=88)

    assert response.status_code == 200
    assert response.data["data"]["poster_url"] is None
    assert show.original_name == "La Nuit"
    assert show.last_air_date.isoformat() == "2022-10-12"
    assert show.genres.get().media_type == Genre.MediaType.TV


def test_genres_credits_and_movie_videos(monkeypatch):
    fake_tmdb(
        monkeypatch,
        [
            FakeResponse({"genres": [{"id": 28, "name": "Action"}]}),
            FakeResponse({"genres": [{"id": 10759, "name": "Action & Adventure"}]}),
            FakeResponse({"cast": [{"id": 4, "name": "Actor", "profile_path": "/actor.jpg"}], "crew": []}),
            FakeResponse({"results": [{"key": "abc123", "site": "YouTube", "type": "Trailer"}]}),
        ],
    )
    client = APIClient()

    genres = client.get("/api/v1/catalogue/genres/")
    credits = client.get("/api/v1/catalogue/movies/42/credits/")
    videos = client.get("/api/v1/catalogue/movies/42/videos/")

    assert genres.data["data"]["movies"][0]["name"] == "Action"
    assert genres.data["data"]["tv"][0]["name"] == "Action & Adventure"
    assert credits.data["data"]["cast"][0]["profile_url"].endswith("/w185/actor.jpg")
    assert videos.data["data"]["results"][0]["key"] == "abc123"


@pytest.mark.parametrize(
    "path",
    [
        "/api/v1/catalogue/movies/popular/?page=0",
        "/api/v1/catalogue/movies/popular/?page=501",
        "/api/v1/catalogue/search/?query=x",
        "/api/v1/catalogue/search/?page=0&query=long+enough",
    ],
)
def test_invalid_pagination_and_search_are_rejected_before_provider_request(monkeypatch, path):
    calls = fake_tmdb(monkeypatch, [])

    response = APIClient().get(path)

    assert response.status_code == 400
    assert response.data["error"]["code"] == "VALIDATION_ERROR"
    assert calls == []


def test_invalid_tmdb_id_returns_not_found_without_request(monkeypatch):
    calls = fake_tmdb(monkeypatch, [])

    response = APIClient().get("/api/v1/catalogue/movies/0/")

    assert response.status_code == 404
    assert response.data["error"]["code"] == "NOT_FOUND"
    assert calls == []


def test_tmdb_not_found_maps_to_api_not_found(monkeypatch):
    fake_tmdb(monkeypatch, [FakeResponse({"status_message": "Not found"}, status_code=404)])

    response = APIClient().get("/api/v1/catalogue/tv/404404/")

    assert response.status_code == 404
    assert response.data["error"]["code"] == "NOT_FOUND"


@pytest.mark.parametrize(
    ("status_code", "error_code"),
    [(429, "TMDB_RATE_LIMITED"), (503, "TMDB_UNAVAILABLE")],
)
def test_tmdb_rate_limit_and_server_failure_return_safe_errors(monkeypatch, status_code, error_code):
    fake_tmdb(monkeypatch, [FakeResponse({"status_message": "private provider response"}, status_code)])

    response = APIClient().get("/api/v1/catalogue/movies/popular/")

    assert response.status_code == 503
    assert response.data["error"]["code"] == error_code
    assert "private provider response" not in str(response.data)


def test_tmdb_timeout_is_reported_as_unavailable(monkeypatch):
    fake_tmdb(monkeypatch, [pytest.importorskip("requests").Timeout("test timeout")])

    response = APIClient().get("/api/v1/catalogue/movies/trending/")

    assert response.status_code == 503
    assert response.data["error"]["code"] == "TMDB_UNAVAILABLE"