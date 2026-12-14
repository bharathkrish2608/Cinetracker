from django.conf import settings
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication

ACCESS_TOKEN_COOKIE = "cinetrack_access"
REFRESH_TOKEN_COOKIE = "cinetrack_refresh"


class CookieJWTAuthentication(JWTAuthentication):
    def authenticate(self, request):
        if self.get_header(request) is not None:
            return super().authenticate(request)

        raw_token = request.COOKIES.get(ACCESS_TOKEN_COOKIE)
        if not raw_token:
            return None

        validated_token = self.get_validated_token(raw_token)
        user = self.get_user(validated_token)
        if user.account_status != user.AccountStatus.ACTIVE:
            raise AuthenticationFailed("This account is unavailable.")
        return user, validated_token


def set_auth_cookies(response, access_token, refresh_token):
    secure = not settings.DEBUG
    samesite = getattr(settings, "AUTH_COOKIE_SAMESITE", "Lax")
    response.set_cookie(
        ACCESS_TOKEN_COOKIE,
        str(access_token),
        max_age=int(settings.SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"].total_seconds()),
        httponly=True,
        secure=secure,
        samesite=samesite,
        path="/",
    )
    response.set_cookie(
        REFRESH_TOKEN_COOKIE,
        str(refresh_token),
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
        httponly=True,
        secure=secure,
        samesite=samesite,
        path="/",
    )


def clear_auth_cookies(response):
    samesite = getattr(settings, "AUTH_COOKIE_SAMESITE", "Lax")
    response.delete_cookie(ACCESS_TOKEN_COOKIE, path="/", samesite=samesite)
    response.delete_cookie(REFRESH_TOKEN_COOKIE, path="/", samesite=samesite)