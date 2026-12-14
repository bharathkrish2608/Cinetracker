from django.contrib.auth import get_user_model
from django.contrib.auth.models import update_last_login
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from apps.common.api.csrf import api_csrf_protect

from .authentication import (
    REFRESH_TOKEN_COOKIE,
    clear_auth_cookies,
    set_auth_cookies,
)
from .serializers import (
    LoginSerializer,
    PasswordChangeSerializer,
    ProfileUpdateSerializer,
    RegistrationSerializer,
    UserSerializer,
)

User = get_user_model()


def _success(data, response_status=status.HTTP_200_OK):
    return Response({"data": data, "error": None}, status=response_status)


@ensure_csrf_cookie
@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def csrf_token_view(request):
    return _success({"csrfToken": get_token(request)})


@api_csrf_protect
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def register_view(request):
    serializer = RegistrationSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    return _success({"user": UserSerializer(user).data}, status.HTTP_201_CREATED)


@api_csrf_protect
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.validated_data["user"]
    refresh = RefreshToken.for_user(user)
    update_last_login(None, user)

    response = _success({"user": UserSerializer(user).data})
    set_auth_cookies(response, refresh.access_token, refresh)
    return response


@api_csrf_protect
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def refresh_view(request):
    raw_refresh = request.COOKIES.get(REFRESH_TOKEN_COOKIE)
    if not raw_refresh:
        raise AuthenticationFailed("A refresh token is required.")

    try:
        token = RefreshToken(raw_refresh)
        user = User.objects.get(pk=token.get("user_id"))
    except (TokenError, User.DoesNotExist, TypeError, ValueError) as error:
        raise AuthenticationFailed("The refresh token is invalid or expired.") from error
    if not user.is_active or user.account_status != User.AccountStatus.ACTIVE:
        raise AuthenticationFailed("This account is unavailable.")

    serializer = TokenRefreshSerializer(data={"refresh": raw_refresh})
    serializer.is_valid(raise_exception=True)
    tokens = serializer.validated_data
    response = _success({"user": UserSerializer(user).data})
    set_auth_cookies(response, tokens["access"], tokens.get("refresh", raw_refresh))
    return response


@api_csrf_protect
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def logout_view(request):
    raw_refresh = request.COOKIES.get(REFRESH_TOKEN_COOKIE)
    if raw_refresh:
        try:
            RefreshToken(raw_refresh).blacklist()
        except TokenError:
            pass

    response = _success({"loggedOut": True})
    clear_auth_cookies(response)
    return response


@api_csrf_protect
@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def profile_view(request):
    if request.method == "GET":
        return _success({"user": UserSerializer(request.user).data})

    serializer = ProfileUpdateSerializer(
        request.user,
        data=request.data,
        partial=True,
    )
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return _success({"user": UserSerializer(serializer.instance).data})


@api_csrf_protect
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def password_change_view(request):
    serializer = PasswordChangeSerializer(
        data=request.data,
        context={"request": request},
    )
    serializer.is_valid(raise_exception=True)
    request.user.set_password(serializer.validated_data["new_password"])
    request.user.save(update_fields=["password"])

    raw_refresh = request.COOKIES.get(REFRESH_TOKEN_COOKIE)
    if raw_refresh:
        try:
            RefreshToken(raw_refresh).blacklist()
        except TokenError:
            pass

    response = _success({"passwordChanged": True})
    clear_auth_cookies(response)
    return response