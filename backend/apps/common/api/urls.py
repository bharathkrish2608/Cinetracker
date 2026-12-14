from django.urls import path
from django.urls import include

from apps.accounts import views as account_views
from apps.library.views import DashboardStatsView
from .views import HealthView

urlpatterns = [
    path("health/", HealthView.as_view(), name="api-health"),
    path("dashboard/", DashboardStatsView.as_view(), name="personal-dashboard"),
    path("auth/csrf/", account_views.csrf_token_view, name="auth-csrf"),
    path("auth/register/", account_views.register_view, name="auth-register"),
    path("auth/login/", account_views.login_view, name="auth-login"),
    path("auth/refresh/", account_views.refresh_view, name="auth-refresh"),
    path("auth/logout/", account_views.logout_view, name="auth-logout"),
    path("auth/me/", account_views.profile_view, name="auth-profile"),
    path("auth/password/", account_views.password_change_view, name="auth-password-change"),
    path("admin/", include("apps.administration.urls")),
    path("catalogue/", include("apps.catalogue.urls")),
    path("library/", include("apps.library.urls")),
    path("reviews/", include("apps.reviews.urls")),
    path("collections/", include("apps.collections.urls")),
]