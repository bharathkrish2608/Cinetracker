from datetime import date, timedelta

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalogue.models import Movie, TVShow
from apps.library.models import LibraryEntry, WatchHistory

pytestmark = pytest.mark.django_db
PASSWORD = "Eclipse!Cedar9307"


def create_user(username, email):
    return User.objects.create_user(username=username, email=email, password=PASSWORD)


def authenticated_client(user):
    client = APIClient(enforce_csrf_checks=True)
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    login = client.post(
        "/api/v1/auth/login/",
        {"identifier": user.username, "password": PASSWORD},
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert login.status_code == 200
    return client


def create_movie(tmdb_id=101, title="The Lantern"):
    return Movie.objects.create(
        tmdb_id=tmdb_id,
        title=title,
        original_title=title,
        release_date=date(2024, 3, 10),
        runtime=112,
        poster_path="/lantern.jpg",
        vote_average=7.8,
    )


def create_tv(tmdb_id=202, name="Northbound"):
    return TVShow.objects.create(
        tmdb_id=tmdb_id,
        name=name,
        original_name=name,
        first_air_date=date(2023, 9, 18),
        number_of_seasons=3,
        number_of_episodes=24,
        status="Ended",
        poster_path="/northbound.jpg",
        vote_average=8.2,
    )


def csrf_post(client, path, payload):
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    return client.post(path, payload, format="json", HTTP_X_CSRFTOKEN=csrf)


def csrf_patch(client, path, payload):
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    return client.patch(path, payload, format="json", HTTP_X_CSRFTOKEN=csrf)


def csrf_delete(client, path):
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    return client.delete(path, HTTP_X_CSRFTOKEN=csrf)


def test_add_movie_and_tv_library_entries():
    user = create_user("library_user", "library@example.test")
    movie = create_movie()
    show = create_tv()
    client = authenticated_client(user)

    movie_response = csrf_post(
        client,
        "/api/v1/library/",
        {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "status": "WANT_TO_WATCH"},
    )
    tv_response = csrf_post(
        client,
        "/api/v1/library/",
        {"media_type": "TV", "tmdb_id": show.tmdb_id, "status": "WATCHING"},
    )

    assert movie_response.status_code == 201
    assert tv_response.status_code == 201
    assert movie_response.data["data"]["entry"]["title"] == "The Lantern"
    assert tv_response.data["data"]["entry"]["title"] == "Northbound"
    assert LibraryEntry.objects.filter(user=user).count() == 2


def test_duplicate_library_entry_is_rejected():
    user = create_user("duplicate_user", "duplicate@example.test")
    movie = create_movie()
    client = authenticated_client(user)

    first = csrf_post(client, "/api/v1/library/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "status": "WATCHED"})
    second = csrf_post(client, "/api/v1/library/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "status": "WATCHING"})

    assert first.status_code == 201
    assert second.status_code == 400
    assert "already in your library" in str(second.data["error"]["details"])
    assert LibraryEntry.objects.filter(user=user, movie=movie).count() == 1


def test_library_status_update_and_filters():
    user = create_user("status_user", "status@example.test")
    movie = create_movie()
    show = create_tv()
    client = authenticated_client(user)
    movie_entry = csrf_post(client, "/api/v1/library/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "status": "WATCHING"}).data["data"]["entry"]
    csrf_post(client, "/api/v1/library/", {"media_type": "TV", "tmdb_id": show.tmdb_id, "status": "ON_HOLD"})

    update = csrf_patch(client, f"/api/v1/library/{movie_entry['id']}/", {"status": "WATCHED"})
    filtered = client.get("/api/v1/library/?media_type=MOVIE&status=WATCHED&search=Lantern&sort=title")

    assert update.status_code == 200
    assert update.data["data"]["entry"]["status"] == "WATCHED"
    assert filtered.status_code == 200
    assert filtered.data["data"]["count"] == 1


def test_library_remove_and_database_constraints():
    user = create_user("remove_user", "remove@example.test")
    movie = create_movie()
    client = authenticated_client(user)
    entry = csrf_post(client, "/api/v1/library/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "status": "WATCHING"}).data["data"]["entry"]

    removed = csrf_delete(client, f"/api/v1/library/{entry['id']}/")

    assert removed.status_code == 200
    assert removed.data["data"]["removed"] is True
    assert not LibraryEntry.objects.filter(id=entry["id"]).exists()


def test_library_isolated_by_user_and_cannot_delete_another_user_entry():
    owner = create_user("owner_user", "owner@example.test")
    stranger = create_user("stranger_user", "stranger@example.test")
    movie = create_movie()
    owner_client = authenticated_client(owner)
    stranger_client = authenticated_client(stranger)

    entry = csrf_post(owner_client, "/api/v1/library/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "status": "WATCHING"}).data["data"]["entry"]

    stranger_list = stranger_client.get("/api/v1/library/")
    stranger_detail = stranger_client.get(f"/api/v1/library/{entry['id']}/")
    stranger_patch = csrf_patch(stranger_client, f"/api/v1/library/{entry['id']}/", {"status": "WATCHED"})
    stranger_delete = csrf_delete(stranger_client, f"/api/v1/library/{entry['id']}/")

    assert stranger_list.data["data"]["count"] == 0
    assert stranger_detail.status_code == 404
    assert stranger_patch.status_code == 404
    assert stranger_delete.status_code == 404
    assert LibraryEntry.objects.get(id=entry["id"], user=owner).status == "WATCHING"


def test_unauthenticated_library_and_history_requests_are_rejected():
    client = APIClient()

    library = client.get("/api/v1/library/")
    history = client.get("/api/v1/library/history/")

    assert library.status_code in (401, 403)
    assert history.status_code in (401, 403)


def test_history_supports_rewatches_and_updates_existing_library_status():
    user = create_user("rewatch_user", "rewatch@example.test")
    movie = create_movie()
    client = authenticated_client(user)

    first = csrf_post(client, "/api/v1/library/history/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "watched_date": "2024-01-10", "notes": "First viewing"})
    second = csrf_post(client, "/api/v1/library/history/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "watched_date": "2025-02-11", "notes": "Rewatch"})

    history = WatchHistory.objects.filter(user=user, movie=movie).order_by("-watched_date")
    entry = LibraryEntry.objects.get(user=user, movie=movie)

    assert first.status_code == 201
    assert second.status_code == 201
    assert history.count() == 2
    assert entry.status == "WATCHED"


def test_updating_library_status_does_not_create_history_records():
    user = create_user("no_auto_history", "no-history@example.test")
    movie = create_movie()
    client = authenticated_client(user)

    entry = csrf_post(client, "/api/v1/library/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "status": "WATCHING"}).data["data"]["entry"]
    csrf_patch(client, f"/api/v1/library/{entry['id']}/", {"status": "WATCHED"})

    assert WatchHistory.objects.filter(user=user, movie=movie).count() == 0


def test_edit_and_delete_watch_history_does_not_remove_library_entry():
    user = create_user("history_edit", "history-edit@example.test")
    movie = create_movie()
    client = authenticated_client(user)

    created = csrf_post(client, "/api/v1/library/history/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "watched_date": "2024-06-10", "notes": "Original"}).data["data"]["entry"]
    updated = csrf_patch(client, f"/api/v1/library/history/{created['id']}/", {"watched_date": "2024-06-12", "notes": "Edited"})
    removed = csrf_delete(client, f"/api/v1/library/history/{created['id']}/")

    assert updated.status_code == 200
    assert updated.data["data"]["entry"]["notes"] == "Edited"
    assert removed.status_code == 200
    assert not WatchHistory.objects.filter(id=created["id"]).exists()
    assert LibraryEntry.objects.filter(user=user, movie=movie, status="WATCHED").exists()


def test_history_isolated_by_user():
    owner = create_user("history_owner", "history-owner@example.test")
    stranger = create_user("history_stranger", "history-stranger@example.test")
    movie = create_movie()
    owner_client = authenticated_client(owner)
    stranger_client = authenticated_client(stranger)

    created = csrf_post(owner_client, "/api/v1/library/history/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "watched_date": "2024-08-08", "notes": "Private"}).data["data"]["entry"]

    stranger_list = stranger_client.get("/api/v1/library/history/")
    stranger_patch = csrf_patch(stranger_client, f"/api/v1/library/history/{created['id']}/", {"notes": "Changed"})
    stranger_delete = csrf_delete(stranger_client, f"/api/v1/library/history/{created['id']}/")

    assert stranger_list.data["data"]["count"] == 0
    assert stranger_patch.status_code == 404
    assert stranger_delete.status_code == 404


def test_invalid_media_reference_and_future_watched_date_are_rejected():
    user = create_user("invalid_history", "invalid-history@example.test")
    client = authenticated_client(user)

    missing_movie = csrf_post(client, "/api/v1/library/", {"media_type": "MOVIE", "tmdb_id": 999999, "status": "WATCHED"})
    future = csrf_post(client, "/api/v1/library/history/", {"media_type": "MOVIE", "tmdb_id": 999999, "watched_date": (date.today() + timedelta(days=1)).isoformat()})

    assert missing_movie.status_code == 400
    assert future.status_code == 400
