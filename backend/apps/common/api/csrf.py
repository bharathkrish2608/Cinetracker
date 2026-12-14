from functools import wraps

from django.middleware.csrf import CsrfViewMiddleware
from django.http import JsonResponse


def csrf_failure(request, reason=""):
    return JsonResponse(
        {
            "data": None,
            "error": {
                "code": "CSRF_FAILED",
                "message": "CSRF verification failed.",
                "details": None,
            },
        },
        status=403,
    )


def api_csrf_protect(view):
    @wraps(view)
    def protected(request, *args, **kwargs):
        django_request = getattr(request, "_request", request)
        middleware = CsrfViewMiddleware(lambda current_request: None)
        middleware.process_request(django_request)
        rejection = middleware.process_view(
            django_request,
            lambda current_request: None,
            (),
            {},
        )
        if rejection is not None:
            return rejection
        return view(request, *args, **kwargs)

    return protected