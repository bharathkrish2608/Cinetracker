import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalogue.models import Movie, TVShow
from apps.library.models import LibraryEntry
from apps.reviews.models import TitleReview

pytestmark = pytest.mark.django_db
PASSWORD = "Eclipse!Cedar9307"


def csrf_token(client):
    return client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]


def login(client, username, password=PASSWORD):
    return client.post(
        "/api/v1/auth/login/",
        {"identifier": username, "password": password},
        format="json",
        HTTP_X_CSRFTOKEN=csrf_token(client),
    )


def patch(client, url, payload):
    return client.patch(
        url,
        payload,
        format="json",
        HTTP_X_CSRFTOKEN=csrf_token(client),
    )


def test_admin_endpoints_reject_regular_users():
    user = User.objects.create_user(
        username="regular_user",
        email="regular@example.test",
        password=PASSWORD,
    )
    client = APIClient(enforce_csrf_checks=True)
    assert login(client, user.username).status_code == 200

    response = client.get("/api/v1/admin/stats/")

    assert response.status_code == 403
    assert response.data["error"]["code"] == "PERMISSION_DENIED"


def test_admin_can_search_users_view_stats_and_suspend_reactivate_and_change_roles():
    admin = User.objects.create_superuser(
        username="phase2_admin",
        email="phase2-admin@example.test",
        password=PASSWORD,
    )
    target = User.objects.create_user(
        username="admin_target",
        email="target@example.test",
        password=PASSWORD,
    )
    admin_client = APIClient(enforce_csrf_checks=True)
    user_client = APIClient(enforce_csrf_checks=True)
    assert login(admin_client, admin.username).status_code == 200
    assert login(user_client, target.username).status_code == 200

    stats = admin_client.get("/api/v1/admin/stats/")
    search = admin_client.get("/api/v1/admin/users/?search=target@example.test")
    detail = admin_client.get(f"/api/v1/admin/users/{target.pk}/")
    suspend = patch(
        admin_client,
        f"/api/v1/admin/users/{target.pk}/",
        {"account_status": User.AccountStatus.SUSPENDED},
    )

    assert stats.status_code == 200
    assert stats.data["data"]["totalUsers"] == 2
    assert search.data["data"]["count"] == 1
    assert detail.data["data"]["user"]["email"] == target.email
    assert suspend.status_code == 200
    assert user_client.get("/api/v1/auth/me/").status_code == 401

    reactivate = patch(
        admin_client,
        f"/api/v1/admin/users/{target.pk}/",
        {"account_status": User.AccountStatus.ACTIVE},
    )
    assign_admin = patch(
        admin_client,
        f"/api/v1/admin/users/{target.pk}/",
        {"role": User.Role.ADMIN},
    )
    target.refresh_from_db()

    assert reactivate.status_code == 200
    assert assign_admin.status_code == 200
    assert target.account_status == User.AccountStatus.ACTIVE
    assert target.is_active is True
    assert target.role == User.Role.ADMIN


@pytest.mark.parametrize(
    "payload",
    [
        {"role": User.Role.USER},
        {"account_status": User.AccountStatus.SUSPENDED},
    ],
)
def test_admin_cannot_demote_or_suspend_self(payload):
    admin = User.objects.create_superuser(
        username="self_admin",
        email="self-admin@example.test",
        password=PASSWORD,
    )
    client = APIClient(enforce_csrf_checks=True)
    assert login(client, admin.username).status_code == 200

    response = patch(client, f"/api/v1/admin/users/{admin.pk}/", payload)
    admin.refresh_from_db()

    assert response.status_code == 400
    assert admin.role == User.Role.ADMIN
    assert admin.account_status == User.AccountStatus.ACTIVE


def test_admin_overview_stats_and_catalogue_management():
    admin = User.objects.create_superuser(
        username="cat_admin",
        email="cat-admin@example.test",
        password=PASSWORD,
    )
    regular = User.objects.create_user(
        username="cat_regular",
        email="cat-regular@example.test",
        password=PASSWORD,
    )
    movie = Movie.objects.create(tmdb_id=501, title="Old Title", runtime=105)
    show = TVShow.objects.create(tmdb_id=601, name="Old Show", number_of_seasons=2, status="Returning")
    LibraryEntry.objects.create(user=regular, media_type="MOVIE", movie=movie, status="WATCHED")
    TitleReview.objects.create(user=regular, media_type="MOVIE", movie=movie, rating=7)

    regular_client = APIClient(enforce_csrf_checks=True)
    assert login(regular_client, regular.username).status_code == 200
    assert regular_client.get("/api/v1/admin/catalogue/").status_code == 403
    assert patch(regular_client, f"/api/v1/admin/catalogue/movie/{movie.id}/", {"title": "Hacked"}).status_code == 403

    admin_client = APIClient(enforce_csrf_checks=True)
    assert login(admin_client, admin.username).status_code == 200

    stats = admin_client.get("/api/v1/admin/stats/").data["data"]
    assert stats["totalMovies"] == 1
    assert stats["totalTvShows"] == 1
    assert stats["totalLibraryEntries"] == 1
    assert stats["totalReviews"] == 1
    assert len(stats["recentUsers"]) == 2
    assert "email" not in stats["recentUsers"][0]

    detail_user = admin_client.get(f"/api/v1/admin/users/{regular.id}/").data["data"]
    assert detail_user["activity"]["libraryCount"] == 1
    assert detail_user["activity"]["reviewCount"] == 1

    cat_list = admin_client.get("/api/v1/admin/catalogue/?search=Old").data["data"]
    assert cat_list["count"] == 2

    movie_update = patch(
        admin_client,
        f"/api/v1/admin/catalogue/movie/{movie.id}/",
        {"title": "Corrected Title", "runtime": 110},
    )
    assert movie_update.status_code == 200
    assert movie_update.data["data"]["item"]["title"] == "Corrected Title"
    assert movie_update.data["data"]["item"]["runtime"] == 110

    tv_update = patch(
        admin_client,
        f"/api/v1/admin/catalogue/tv/{show.id}/",
        {"name": "Corrected Show", "status": "Ended"},
    )
    assert tv_update.status_code == 200
    assert tv_update.data["data"]["item"]["name"] == "Corrected Show"
    assert tv_update.data["data"]["item"]["status"] == "Ended"


def test_library_post_enforces_csrf_for_cookie_auth():
    user = User.objects.create_user(
        username="csrf_user",
        email="csrf@example.test",
        password=PASSWORD,
    )
    movie = Movie.objects.create(tmdb_id=701, title="CSRF Test Movie")
    client = APIClient(enforce_csrf_checks=True)
    assert login(client, user.username).status_code == 200

    unprotected = client.post(
        "/api/v1/library/",
        {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "status": "WANT_TO_WATCH"},
        format="json",
    )
    assert unprotected.status_code == 403
    assert unprotected.json()["error"]["code"] == "CSRF_FAILED"