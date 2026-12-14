from django.contrib.auth import get_user_model
from django.db.models import Q
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole
from apps.catalogue.models import Movie, TVShow
from apps.collections.models import Collection
from apps.common.api.csrf import api_csrf_protect
from apps.library.models import LibraryEntry, WatchHistory
from apps.reviews.models import TitleReview

from .serializers import (
    AdminMovieDetailSerializer,
    AdminMovieUpdateSerializer,
    AdminRecentUserSerializer,
    AdminTVShowDetailSerializer,
    AdminTVShowUpdateSerializer,
    AdminUserSerializer,
    AdminUserUpdateSerializer,
    _poster_url,
)

User = get_user_model()


def _success(data, response_status=status.HTTP_200_OK):
    return Response({"data": data, "error": None}, status=response_status)


class AdminStatsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        recent_users = User.objects.order_by("-date_joined", "-id")[:6]
        return _success(
            {
                "totalUsers": User.objects.count(),
                "activeUsers": User.objects.filter(
                    account_status=User.AccountStatus.ACTIVE,
                    is_active=True,
                ).count(),
                "suspendedUsers": User.objects.filter(
                    account_status=User.AccountStatus.SUSPENDED,
                ).count(),
                "adminUsers": User.objects.filter(role=User.Role.ADMIN).count(),
                "totalMovies": Movie.objects.count(),
                "totalTvShows": TVShow.objects.count(),
                "totalLibraryEntries": LibraryEntry.objects.count(),
                "totalReviews": TitleReview.objects.count(),
                "recentUsers": AdminRecentUserSerializer(recent_users, many=True).data,
            }
        )


class AdminUserListView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        users = User.objects.order_by("-date_joined", "id")
        search = request.query_params.get("search", "").strip()
        if search:
            users = users.filter(
                Q(username__icontains=search)
                | Q(email__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
            )
        return _success(
            {
                "count": users.count(),
                "results": AdminUserSerializer(users[:100], many=True).data,
            }
        )


class AdminUserDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request, user_id):
        user = get_object_or_404(User, pk=user_id)
        return _success(
            {
                "user": AdminUserSerializer(user).data,
                "activity": {
                    "libraryCount": LibraryEntry.objects.filter(user=user).count(),
                    "watchHistoryCount": WatchHistory.objects.filter(user=user).count(),
                    "reviewCount": TitleReview.objects.filter(user=user).count(),
                    "collectionCount": Collection.objects.filter(user=user).count(),
                },
            }
        )

    @method_decorator(api_csrf_protect)
    def patch(self, request, user_id):
        user = get_object_or_404(User, pk=user_id)
        serializer = AdminUserUpdateSerializer(
            user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return _success({"user": AdminUserSerializer(serializer.instance).data})


def _serialize_catalogue_summary(item, media_type):
    if media_type == "MOVIE":
        return {
            "id": item.id,
            "media_type": "MOVIE",
            "tmdb_id": item.tmdb_id,
            "title": item.title,
            "release_date": item.release_date.isoformat() if item.release_date else None,
            "runtime": item.runtime,
            "number_of_seasons": None,
            "status": "",
            "vote_average": float(item.vote_average),
            "poster_url": _poster_url(item.poster_path),
            "metadata_updated_at": item.metadata_updated_at.isoformat(),
        }
    return {
        "id": item.id,
        "media_type": "TV",
        "tmdb_id": item.tmdb_id,
        "title": item.name,
        "release_date": item.first_air_date.isoformat() if item.first_air_date else None,
        "runtime": None,
        "number_of_seasons": item.number_of_seasons,
        "status": item.status,
        "vote_average": float(item.vote_average),
        "poster_url": _poster_url(item.poster_path),
        "metadata_updated_at": item.metadata_updated_at.isoformat(),
    }


class AdminCatalogueListView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        media_type = request.query_params.get("media_type", "all").strip().lower()
        search = request.query_params.get("search", "").strip()

        results = []
        total_count = 0

        if media_type in ("all", "movie"):
            movies = Movie.objects.order_by("-metadata_updated_at", "id")
            if search:
                query = Q(title__icontains=search) | Q(original_title__icontains=search)
                if search.isdigit():
                    query |= Q(tmdb_id=int(search))
                movies = movies.filter(query)
            total_count += movies.count()
            results.extend(_serialize_catalogue_summary(m, "MOVIE") for m in movies[:100])

        if media_type in ("all", "tv"):
            shows = TVShow.objects.order_by("-metadata_updated_at", "id")
            if search:
                query = Q(name__icontains=search) | Q(original_name__icontains=search)
                if search.isdigit():
                    query |= Q(tmdb_id=int(search))
                shows = shows.filter(query)
            total_count += shows.count()
            results.extend(_serialize_catalogue_summary(s, "TV") for s in shows[:100])

        results.sort(key=lambda item: item["metadata_updated_at"], reverse=True)
        return _success({"count": total_count, "results": results[:100]})


class AdminCatalogueDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def _get_record(self, media_type, record_id):
        normalized = media_type.strip().lower()
        if normalized == "movie":
            return "movie", get_object_or_404(
                Movie.objects.prefetch_related("genres"),
                pk=record_id,
            )
        if normalized == "tv":
            return "tv", get_object_or_404(
                TVShow.objects.prefetch_related("genres"),
                pk=record_id,
            )
        raise Http404("Unknown media type.")

    def get(self, request, media_type, record_id):
        normalized, record = self._get_record(media_type, record_id)
        serializer_cls = (
            AdminMovieDetailSerializer if normalized == "movie" else AdminTVShowDetailSerializer
        )
        return _success({"item": serializer_cls(record).data})

    @method_decorator(api_csrf_protect)
    def patch(self, request, media_type, record_id):
        normalized, record = self._get_record(media_type, record_id)
        update_cls = (
            AdminMovieUpdateSerializer if normalized == "movie" else AdminTVShowUpdateSerializer
        )
        detail_cls = (
            AdminMovieDetailSerializer if normalized == "movie" else AdminTVShowDetailSerializer
        )
        serializer = update_cls(record, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        record.refresh_from_db()
        return _success({"item": detail_cls(record).data})
