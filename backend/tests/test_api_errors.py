from rest_framework.exceptions import ValidationError

from apps.common.api.exceptions import api_exception_handler


def test_validation_errors_use_the_api_error_envelope():
    response = api_exception_handler(
        ValidationError({"email": ["Enter a valid email address."]}),
        context={},
    )

    assert response.status_code == 400
    assert response.data["data"] is None
    assert response.data["error"]["code"] == "VALIDATION_ERROR"
    assert response.data["error"]["details"] == {"email": ["Enter a valid email address."]}