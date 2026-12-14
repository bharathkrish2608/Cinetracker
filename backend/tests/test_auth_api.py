import importlib
import pytest
from django.test import override_settings
from rest_framework.test import APIClient

import config.settings as base_settings
from apps.accounts.authentication import ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE
from apps.accounts.models import User

pytestmark = pytest.mark.django_db
PASSWORD = "Eclipse!Cedar9307"


def csrf_token(client):
    response = client.get("/api/v1/auth/csrf/")
    assert response.status_code == 200
    return response.data["data"]["csrfToken"]


def post(client, path, payload=None):
    return client.post(
        path,
        payload or {},
        format="json",
        HTTP_X_CSRFTOKEN=csrf_token(client),
    )


def patch(client, path, payload):
    return client.patch(
        path,
        payload,
        format="json",
        HTTP_X_CSRFTOKEN=csrf_token(client),
    )


def create_user(username="viewer_one", email="viewer@example.test", password=PASSWORD):
    return User.objects.create_user(username=username, email=email, password=password)


def login(client, identifier="viewer_one", password=PASSWORD):
    return post(
        client,
        "/api/v1/auth/login/",
        {"identifier": identifier, "password": password},
    )


def test_csrf_bootstrap_and_mutations_are_protected():
    client = APIClient(enforce_csrf_checks=True)
    csrf_response = client.get(
        "/api/v1/auth/csrf/",
        HTTP_ORIGIN="http://localhost:5173",
    )
    response = client.post(
        "/api/v1/auth/register/",
        {"username": "csrf_viewer", "email": "csrf@example.test", "password": PASSWORD, "confirm_password": PASSWORD},
        format="json",
    )

    assert csrf_response.status_code == 200
    assert csrf_response["Access-Control-Allow-Credentials"] == "true"
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "CSRF_FAILED"


def test_registration_hashes_password_and_assigns_user_role():
    client = APIClient(enforce_csrf_checks=True)
    response = post(
        client,
        "/api/v1/auth/register/",
        {
            "username": "new_viewer",
            "email": "new@example.test",
            "password": PASSWORD,
            "confirm_password": PASSWORD,
        },
    )
    user = User.objects.get(username="new_viewer")

    assert response.status_code == 201
    assert response.data["data"]["user"]["role"] == User.Role.USER
    assert "password" not in response.data["data"]["user"]
    assert user.password != PASSWORD
    assert user.check_password(PASSWORD)


@pytest.mark.parametrize(
    ("username", "email", "expected_field"),
    [
        ("existing_viewer", "new@example.test", "username"),
        ("new_viewer", "existing@example.test", "email"),
    ],
)
def test_registration_rejects_duplicate_username_or_email(username, email, expected_field):
    create_user(username="existing_viewer", email="existing@example.test")
    response = post(
        APIClient(enforce_csrf_checks=True),
        "/api/v1/auth/register/",
        {
            "username": username,
            "email": email,
            "password": PASSWORD,
            "confirm_password": PASSWORD,
        },
    )

    assert response.status_code == 400
    assert expected_field in response.data["error"]["details"]


@pytest.mark.parametrize(
    "payload",
    [
        {"username": "weak_viewer", "email": "weak@example.test", "password": "abc", "confirm_password": "abc"},
        {"username": "mismatch_viewer", "email": "mismatch@example.test", "password": PASSWORD, "confirm_password": "Different!993"},
    ],
)
def test_registration_rejects_weak_or_unconfirmed_password(payload):
    response = post(APIClient(enforce_csrf_checks=True), "/api/v1/auth/register/", payload)

    assert response.status_code == 400
    assert response.data["error"]["details"]


def test_registration_rejects_privilege_fields():
    response = post(
        APIClient(enforce_csrf_checks=True),
        "/api/v1/auth/register/",
        {
            "username": "role_hacker",
            "email": "role@example.test",
            "password": PASSWORD,
            "confirm_password": PASSWORD,
            "role": "ADMIN",
        },
    )

    assert response.status_code == 400
    assert not User.objects.filter(username="role_hacker").exists()


@pytest.mark.parametrize("identifier", ["viewer_one", "viewer@example.test"])
def test_login_accepts_username_or_email_and_sets_http_only_cookies(identifier):
    create_user()
    client = APIClient(enforce_csrf_checks=True)

    response = login(client, identifier=identifier)

    assert response.status_code == 200
    assert "access" not in response.data["data"]
    assert "refresh" not in response.data["data"]
    assert client.cookies[ACCESS_TOKEN_COOKIE]["httponly"]
    assert client.cookies[REFRESH_TOKEN_COOKIE]["httponly"]
    assert response.data["data"]["user"]["role"] == User.Role.USER


def test_login_rejects_invalid_credentials():
    create_user()

    response = login(APIClient(enforce_csrf_checks=True), password="Wrong!Password908")

    assert response.status_code == 401
    assert response.data["error"]["code"] == "AUTHENTICATION_FAILED"


def test_refresh_rotates_token_and_blacklists_previous_refresh():
    create_user()
    client = APIClient(enforce_csrf_checks=True)
    assert login(client).status_code == 200
    previous_refresh = client.cookies[REFRESH_TOKEN_COOKIE].value

    response = post(client, "/api/v1/auth/refresh/")
    rotated_refresh = client.cookies[REFRESH_TOKEN_COOKIE].value
    replay_client = APIClient(enforce_csrf_checks=True)
    replay_client.cookies[REFRESH_TOKEN_COOKIE] = previous_refresh

    assert response.status_code == 200
    assert rotated_refresh != previous_refresh
    assert post(replay_client, "/api/v1/auth/refresh/").status_code == 401
    assert client.get("/api/v1/auth/me/").status_code == 200


def test_logout_blacklists_refresh_token():
    create_user()
    client = APIClient(enforce_csrf_checks=True)
    assert login(client).status_code == 200
    refresh = client.cookies[REFRESH_TOKEN_COOKIE].value

    response = post(client, "/api/v1/auth/logout/")
    replay_client = APIClient(enforce_csrf_checks=True)
    replay_client.cookies[REFRESH_TOKEN_COOKIE] = refresh

    assert response.status_code == 200
    assert response.data["data"]["loggedOut"] is True
    assert post(replay_client, "/api/v1/auth/refresh/").status_code == 401


def test_profile_can_be_read_and_updated_but_not_escalated():
    user = create_user()
    client = APIClient(enforce_csrf_checks=True)
    assert login(client).status_code == 200

    profile = client.get("/api/v1/auth/me/")
    update = patch(client, "/api/v1/auth/me/", {"first_name": "Mira"})
    escalation = patch(client, "/api/v1/auth/me/", {"role": "ADMIN"})
    user.refresh_from_db()

    assert profile.status_code == 200
    assert profile.data["data"]["user"]["username"] == user.username
    assert update.status_code == 200
    assert user.first_name == "Mira"
    assert escalation.status_code == 400
    assert user.role == User.Role.USER


def test_password_change_requires_current_password_and_invalidates_session():
    create_user()
    client = APIClient(enforce_csrf_checks=True)
    assert login(client).status_code == 200
    new_password = "Lantern!Maple7315"

    response = post(
        client,
        "/api/v1/auth/password/",
        {
            "current_password": PASSWORD,
            "new_password": new_password,
            "confirm_password": new_password,
        },
    )
    old_password_client = APIClient(enforce_csrf_checks=True)
    new_password_client = APIClient(enforce_csrf_checks=True)

    assert response.status_code == 200
    assert old_password_client.cookies.get(ACCESS_TOKEN_COOKIE) is None
    assert login(old_password_client, password=PASSWORD).status_code == 401
    assert login(new_password_client, password=new_password).status_code == 200


def test_suspended_accounts_cannot_login_or_use_existing_access_token():
    user = create_user()
    client = APIClient(enforce_csrf_checks=True)
    assert login(client).status_code == 200
    user.account_status = User.AccountStatus.SUSPENDED
    user.save(update_fields=["account_status"])

    assert client.get("/api/v1/auth/me/").status_code == 401
    assert login(APIClient(enforce_csrf_checks=True)).status_code == 401


def test_prod_settings_define_cross_site_cookie_attributes(monkeypatch):
    monkeypatch.setattr(base_settings, "SECRET_KEY", "prod-test-secret-key-987654321")
    monkeypatch.setattr(base_settings, "ALLOWED_HOSTS", ["cinetrack-api-fkup.onrender.com"])
    monkeypatch.setitem(base_settings.DATABASES["default"], "PASSWORD", "prod-db-pass")

    prod_settings = importlib.import_module("config.prod_settings")

    assert prod_settings.DEBUG is False
    assert prod_settings.CSRF_COOKIE_SECURE is True
    assert prod_settings.CSRF_COOKIE_SAMESITE == "None"
    assert prod_settings.SESSION_COOKIE_SECURE is True
    assert prod_settings.SESSION_COOKIE_SAMESITE == "None"
    assert prod_settings.AUTH_COOKIE_SAMESITE == "None"


def test_default_dev_cookies_keep_samesite_lax():
    create_user()
    client = APIClient(enforce_csrf_checks=True)
    csrf_res = client.get("/api/v1/auth/csrf/")
    login_res = login(client)

    assert csrf_res.cookies["csrftoken"]["samesite"] == "Lax"
    assert login_res.cookies[ACCESS_TOKEN_COOKIE]["samesite"] == "Lax"
    assert login_res.cookies[REFRESH_TOKEN_COOKIE]["samesite"] == "Lax"
    assert bool(login_res.cookies[ACCESS_TOKEN_COOKIE]["httponly"]) is True
    assert bool(login_res.cookies[REFRESH_TOKEN_COOKIE]["httponly"]) is True


@override_settings(
    DEBUG=False,
    CSRF_COOKIE_SECURE=True,
    CSRF_COOKIE_SAMESITE="None",
    SESSION_COOKIE_SECURE=True,
    SESSION_COOKIE_SAMESITE="None",
    AUTH_COOKIE_SAMESITE="None",
)
def test_production_cookie_attributes_on_csrf_login_refresh_and_logout():
    create_user()
    client = APIClient(enforce_csrf_checks=True)

    csrf_res = client.get("/api/v1/auth/csrf/")
    assert csrf_res.status_code == 200
    assert csrf_res.cookies["csrftoken"]["samesite"] == "None"
    assert bool(csrf_res.cookies["csrftoken"]["secure"]) is True

    login_res = login(client)
    assert login_res.status_code == 200
    for cookie_name in (ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE):
        cookie = login_res.cookies[cookie_name]
        assert bool(cookie["httponly"]) is True
        assert bool(cookie["secure"]) is True
        assert cookie["samesite"] == "None"

    refresh_res = post(client, "/api/v1/auth/refresh/")
    assert refresh_res.status_code == 200
    for cookie_name in (ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE):
        cookie = refresh_res.cookies[cookie_name]
        assert bool(cookie["httponly"]) is True
        assert bool(cookie["secure"]) is True
        assert cookie["samesite"] == "None"

    logout_res = post(client, "/api/v1/auth/logout/")
    assert logout_res.status_code == 200
    for cookie_name in (ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE):
        cookie = logout_res.cookies[cookie_name]
        assert cookie.value == ""
        assert cookie["samesite"] == "None"