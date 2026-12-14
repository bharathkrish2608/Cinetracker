from django.urls import path

from .views import (
    AdminCatalogueDetailView,
    AdminCatalogueListView,
    AdminStatsView,
    AdminUserDetailView,
    AdminUserListView,
)

urlpatterns = [
    path("stats/", AdminStatsView.as_view(), name="admin-stats"),
    path("users/", AdminUserListView.as_view(), name="admin-user-list"),
    path("users/<int:user_id>/", AdminUserDetailView.as_view(), name="admin-user-detail"),
    path("catalogue/", AdminCatalogueListView.as_view(), name="admin-catalogue-list"),
    path(
        "catalogue/<str:media_type>/<int:record_id>/",
        AdminCatalogueDetailView.as_view(),
        name="admin-catalogue-detail",
    ),
]
