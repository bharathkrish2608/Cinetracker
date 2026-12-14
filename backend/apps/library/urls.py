from django.urls import path

from .views import (
    LibraryDetailView,
    LibraryListCreateView,
    WatchHistoryDetailView,
    WatchHistoryListCreateView,
)

urlpatterns = [
    path("", LibraryListCreateView.as_view(), name="library-list-create"),
    path("history/", WatchHistoryListCreateView.as_view(), name="library-history-list-create"),
    path("history/<int:entry_id>/", WatchHistoryDetailView.as_view(), name="library-history-detail"),
    path("<int:entry_id>/", LibraryDetailView.as_view(), name="library-detail"),
]
