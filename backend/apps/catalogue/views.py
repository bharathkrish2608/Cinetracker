from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services
from .serializers import GenreQuerySerializer, PageQuerySerializer, SearchQuerySerializer


def _success(data):
    return Response({"data": data, "error": None})


class PublicCatalogueView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]


class TitleListView(PublicCatalogueView):
    def get(self, request, media_type, category):
        query = PageQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        return _success(services.list_titles(media_type, category, query.validated_data["page"]))


class SearchView(PublicCatalogueView):
    def get(self, request):
        query = SearchQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        return _success(
            services.search_titles(
                query.validated_data["query"],
                query.validated_data["page"],
            )
        )


class GenreListView(PublicCatalogueView):
    def get(self, request):
        query = GenreQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        genres = services.get_genres()
        media_type = query.validated_data["media_type"]
        if media_type == "all":
            return _success(genres)
        return _success({"results": genres["movies" if media_type == "movie" else "tv"]})


class TitleDetailView(PublicCatalogueView):
    def get(self, request, media_type, tmdb_id):
        return _success(services.get_title(media_type, tmdb_id))


class TitleCreditsView(PublicCatalogueView):
    def get(self, request, media_type, tmdb_id):
        return _success(services.get_credits(media_type, tmdb_id))


class MovieVideosView(PublicCatalogueView):
    def get(self, request, tmdb_id):
        return _success(services.get_movie_videos(tmdb_id))