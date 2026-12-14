from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalogue.models import Genre, Movie, TVShow
from apps.library.models import LibraryEntry, WatchHistory
from apps.reviews.models import TitleReview

pytestmark = pytest.mark.django_db
PASSWORD = "Eclipse!Cedar9307"


def login_client(user):
    client = APIClient(enforce_csrf_checks=True)
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    res = client.post(
        "/api/v1/auth/login/",
        {"identifier": user.username, "password": PASSWORD},
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert res.status_code == 200
    return client


def test_dashboard_requires_authentication():
    client = APIClient()
    response = client.get("/api/v1/dashboard/")
    assert response.status_code == 401


def test_dashboard_empty_state_for_new_user():
    user = User.objects.create_user(
        username="fresh_viewer",
        email="fresh@example.test",
        password=PASSWORD,
    )
    client = login_client(user)
    response = client.get("/api/v1/dashboard/")

    assert response.status_code == 200
    data = response.data["data"]
    assert data["totalMoviesWatched"] == 0
    assert data["totalTvShowsWatched"] == 0
    assert data["totalWatchEntries"] == 0
    assert data["totalWatchMinutes"] == 0
    assert data["averagePersonalRating"] is None
    assert data["currentlyWatchingCount"] == 0
    assert data["wantToWatchCount"] == 0
    assert data["monthlyActivity"] == []
    assert data["topGenres"] == []
    assert data["recentlyWatched"] == []


def test_dashboard_aggregates_without_double_counting_and_isolates_user():
    user = User.objects.create_user(
        username="stats_viewer",
        email="stats@example.test",
        password=PASSWORD,
    )
    other = User.objects.create_user(
        username="other_viewer",
        email="other@example.test",
        password=PASSWORD,
    )

    drama_movie = Genre.objects.create(tmdb_id=18, name="Drama", media_type="movie")
    scifi_movie = Genre.objects.create(tmdb_id=878, name="Science Fiction", media_type="movie")
    drama_tv = Genre.objects.create(tmdb_id=18, name="Drama", media_type="tv")

    m1 = Movie.objects.create(tmdb_id=1001, title="First Light", runtime=120)
    m1.genres.add(drama_movie, scifi_movie)
    m2 = Movie.objects.create(tmdb_id=1002, title="Silent Shore", runtime=90)
    m2.genres.add(drama_movie)
    m_other = Movie.objects.create(tmdb_id=1003, title="Other Film", runtime=150)

    s1 = TVShow.objects.create(tmdb_id=2001, name="Harbour Chronicles")
    s1.genres.add(drama_tv)
    s2 = TVShow.objects.create(tmdb_id=2002, name="Night Train")

    # m1 marked WATCHED in library AND logged twice in WatchHistory (rewatch)
    LibraryEntry.objects.create(user=user, media_type="MOVIE", movie=m1, status="WATCHED")
    WatchHistory.objects.create(
        user=user, media_type="MOVIE", movie=m1, watched_date=date(2026, 10, 5), notes="First watch"
    )
    WatchHistory.objects.create(
        user=user, media_type="MOVIE", movie=m1, watched_date=date(2026, 11, 14), notes="Rewatch"
    )

    # m2 marked WATCHED in library only (no WatchHistory row)
    LibraryEntry.objects.create(user=user, media_type="MOVIE", movie=m2, status="WATCHED")

    # s1 watched via WatchHistory + LibraryEntry WATCHED; s2 WANT_TO_WATCH; m_other WATCHING for user
    LibraryEntry.objects.create(user=user, media_type="TV", tv_show=s1, status="WATCHED")
    WatchHistory.objects.create(
        user=user, media_type="TV", tv_show=s1, watched_date=date(2026, 11, 20), notes="Season 1"
    )
    LibraryEntry.objects.create(user=user, media_type="TV", tv_show=s2, status="WANT_TO_WATCH")
    LibraryEntry.objects.create(user=user, media_type="MOVIE", movie=m_other, status="WATCHING")

    TitleReview.objects.create(user=user, media_type="MOVIE", movie=m1, rating=8)
    TitleReview.objects.create(user=user, media_type="TV", tv_show=s1, rating=9)
    TitleReview.objects.create(user=user, media_type="MOVIE", movie=m2, rating=None, review_text="No score")

    # Another user's records must not leak into stats
    LibraryEntry.objects.create(user=other, media_type="MOVIE", movie=m_other, status="WATCHED")
    WatchHistory.objects.create(
        user=other, media_type="MOVIE", movie=m_other, watched_date=date(2026, 12, 1)
    )
    TitleReview.objects.create(user=other, media_type="MOVIE", movie=m_other, rating=2)

    client = login_client(user)
    response = client.get("/api/v1/dashboard/")
    assert response.status_code == 200
    data = response.data["data"]

    assert data["totalMoviesWatched"] == 2
    assert data["totalTvShowsWatched"] == 1
    assert data["totalWatchEntries"] == 3
    # m1 (120 * 2) + m2 (90 * 1) = 330 minutes
    assert data["totalWatchMinutes"] == 330
    assert data["moviesWithRuntimeCount"] == 2
    assert data["averagePersonalRating"] == 8.5
    assert data["ratedTitlesCount"] == 2
    assert data["currentlyWatchingCount"] == 1
    assert data["wantToWatchCount"] == 1

    assert data["monthlyActivity"] == [
        {"month": "2026-10", "label": "Oct 2026", "count": 1, "movies": 1, "tv": 0},
        {"month": "2026-11", "label": "Nov 2026", "count": 2, "movies": 1, "tv": 1},
    ]
    assert data["topGenres"][0] == {"name": "Drama", "count": 3}
    assert data["topGenres"][1] == {"name": "Science Fiction", "count": 1}
    assert len(data["recentlyWatched"]) == 3
    assert data["recentlyWatched"][0]["title"] == "Harbour Chronicles"
    assert data["recentlyWatched"][0]["tmdb_id"] == 2001
