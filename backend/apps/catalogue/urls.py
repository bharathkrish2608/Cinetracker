from django.urls import path

from .views import (
    GenreListView,
    MovieVideosView,
    SearchView,
    TitleCreditsView,
    TitleDetailView,
    TitleListView,
)

urlpatterns = [
    path("search/", SearchView.as_view(), name="catalogue-search"),
    path("genres/", GenreListView.as_view(), name="catalogue-genres"),
    path("movies/trending/", TitleListView.as_view(), {"media_type": "movie", "category": "trending"}, name="movie-trending"),
    path("movies/popular/", TitleListView.as_view(), {"media_type": "movie", "category": "popular"}, name="movie-popular"),
    path("movies/upcoming/", TitleListView.as_view(), {"media_type": "movie", "category": "upcoming"}, name="movie-upcoming"),
    path("movies/top-rated/", TitleListView.as_view(), {"media_type": "movie", "category": "top-rated"}, name="movie-top-rated"),
    path("movies/<int:tmdb_id>/credits/", TitleCreditsView.as_view(), {"media_type": "movie"}, name="movie-credits"),
    path("movies/<int:tmdb_id>/videos/", MovieVideosView.as_view(), name="movie-videos"),
    path("movies/<int:tmdb_id>/", TitleDetailView.as_view(), {"media_type": "movie"}, name="movie-detail"),
    path("tv/trending/", TitleListView.as_view(), {"media_type": "tv", "category": "trending"}, name="tv-trending"),
    path("tv/popular/", TitleListView.as_view(), {"media_type": "tv", "category": "popular"}, name="tv-popular"),
    path("tv/top-rated/", TitleListView.as_view(), {"media_type": "tv", "category": "top-rated"}, name="tv-top-rated"),
    path("tv/<int:tmdb_id>/credits/", TitleCreditsView.as_view(), {"media_type": "tv"}, name="tv-credits"),
    path("tv/<int:tmdb_id>/", TitleDetailView.as_view(), {"media_type": "tv"}, name="tv-detail"),
]