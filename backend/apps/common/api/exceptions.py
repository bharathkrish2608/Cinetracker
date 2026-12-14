from rest_framework import status
from rest_framework.exceptions import (
    AuthenticationFailed,
    APIException,
    NotAuthenticated,
    PermissionDenied,
    ValidationError,
)
from rest_framework.response import Response
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    if isinstance(exc, ValidationError):
        code = "VALIDATION_ERROR"
        message = "The submitted data is invalid."
    elif isinstance(exc, AuthenticationFailed):
        code = "AUTHENTICATION_FAILED"
        message = "Authentication failed."
    elif isinstance(exc, NotAuthenticated):
        code = "AUTHENTICATION_REQUIRED"
        message = "Authentication is required to access this resource."
    elif isinstance(exc, PermissionDenied):
        code = "PERMISSION_DENIED"
        message = "You do not have permission to access this resource."
    elif response.status_code == status.HTTP_404_NOT_FOUND:
        code = "NOT_FOUND"
        message = "The requested resource was not found."
    elif isinstance(exc, APIException):
        code = str(exc.default_code)
        message = str(exc.detail) if isinstance(exc.detail, str) else "The request could not be completed."
    else:
        code = "API_ERROR"
        message = "The request could not be completed."

    response_status = (
        status.HTTP_401_UNAUTHORIZED
        if isinstance(exc, AuthenticationFailed)
        else response.status_code
    )
    headers = {"WWW-Authenticate": "Bearer"} if isinstance(exc, AuthenticationFailed) else response.headers
    return Response(
        {
            "data": None,
            "error": {"code": code, "message": message, "details": response.data},
        },
        status=response_status,
        headers=headers,
    )