from django.db.models import CharField, Q, Value
from django.db.models.functions import Coalesce
from django.utils.decorators import method_decorator
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalogue.models import Movie, TVShow
from apps.common.api.csrf import api_csrf_protect

from .dashboard import build_user_dashboard
from .models import LibraryEntry, WatchHistory
from .serializers import (
    LibraryEntrySerializer,
    LibraryEntryUpdateSerializer,
    WatchHistorySerializer,
)


def success(data, response_status=status.HTTP_200_OK):
    return Response({"data": data, "error": None}, status=response_status)


class LibraryListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        entries = LibraryEntry.objects.filter(user=request.user).select_related("movie", "tv_show")
        media_type = request.query_params.get("media_type")
        watch_status = request.query_params.get("status")
        search = request.query_params.get("search", "").strip()
        tmdb_id = request.query_params.get("tmdb_id")

        if tmdb_id:
            if tmdb_id.isdigit():
                entries = entries.filter(Q(movie__tmdb_id=int(tmdb_id)) | Q(tv_show__tmdb_id=int(tmdb_id)))
            else:
                entries = entries.none()
        if media_type:
            entries = entries.filter(media_type=media_type.upper())
        if watch_status:
            entries = entries.filter(status=watch_status.upper())
        if search:
            entries = entries.filter(
                Q(movie__title__icontains=search)
                | Q(tv_show__name__icontains=search)
            )

        entries = entries.annotate(
            catalogue_title=Coalesce("movie__title", "tv_show__name", output_field=CharField()),
            release_sort=Coalesce("movie__release_date", "tv_show__first_air_date"),
        )
        sort = request.query_params.get("sort", "date_added")
        sorting = {
            "date_added": "-date_added",
            "title": "catalogue_title",
            "title_desc": "-catalogue_title",
            "release_date": "release_sort",
            "release_date_desc": "-release_sort",
        }
        entries = entries.order_by(sorting.get(sort, "-date_added"))
        serializer = LibraryEntrySerializer(entries, many=True)
        return success({"count": entries.count(), "results": serializer.data})

    @method_decorator(api_csrf_protect)
    def post(self, request):
        serializer = LibraryEntrySerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        entry = serializer.save()
        return success({"entry": LibraryEntrySerializer(entry).data}, status.HTTP_201_CREATED)


class LibraryDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, entry_id):
        return LibraryEntry.objects.select_related("movie", "tv_show").get(id=entry_id, user=request.user)

    def get(self, request, entry_id):
        try:
            entry = self.get_object(request, entry_id)
        except LibraryEntry.DoesNotExist:
            return Response(
                {"data": None, "error": {"code": "NOT_FOUND", "message": "Library entry was not found.", "details": None}},
                status=status.HTTP_404_NOT_FOUND,
            )
        return success({"entry": LibraryEntrySerializer(entry).data})

    @method_decorator(api_csrf_protect)
    def patch(self, request, entry_id):
        try:
            entry = self.get_object(request, entry_id)
        except LibraryEntry.DoesNotExist:
            return Response(
                {"data": None, "error": {"code": "NOT_FOUND", "message": "Library entry was not found.", "details": None}},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = LibraryEntryUpdateSerializer(entry, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success({"entry": LibraryEntrySerializer(serializer.instance).data})

    @method_decorator(api_csrf_protect)
    def delete(self, request, entry_id):
        try:
            entry = self.get_object(request, entry_id)
        except LibraryEntry.DoesNotExist:
            return Response(
                {"data": None, "error": {"code": "NOT_FOUND", "message": "Library entry was not found.", "details": None}},
                status=status.HTTP_404_NOT_FOUND,
            )
        entry.delete()
        return success({"removed": True})


class WatchHistoryListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        history = WatchHistory.objects.filter(user=request.user).select_related("movie", "tv_show")
        media_type = request.query_params.get("media_type")
        search = request.query_params.get("search", "").strip()
        if media_type:
            history = history.filter(media_type=media_type.upper())
        if search:
            history = history.filter(Q(movie__title__icontains=search) | Q(tv_show__name__icontains=search))
        history = history.order_by("-watched_date", "-created_at")
        serializer = WatchHistorySerializer(history, many=True)
        return success({"count": history.count(), "results": serializer.data})

    @method_decorator(api_csrf_protect)
    def post(self, request):
        serializer = WatchHistorySerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        entry = serializer.save()
        return success({"entry": WatchHistorySerializer(entry).data}, status.HTTP_201_CREATED)


class WatchHistoryDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, entry_id):
        return WatchHistory.objects.select_related("movie", "tv_show").get(id=entry_id, user=request.user)

    @method_decorator(api_csrf_protect)
    def patch(self, request, entry_id):
        try:
            entry = self.get_object(request, entry_id)
        except WatchHistory.DoesNotExist:
            return Response(
                {"data": None, "error": {"code": "NOT_FOUND", "message": "Watch history entry was not found.", "details": None}},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = WatchHistorySerializer(entry, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success({"entry": WatchHistorySerializer(serializer.instance).data})

    @method_decorator(api_csrf_protect)
    def delete(self, request, entry_id):
        try:
            entry = self.get_object(request, entry_id)
        except WatchHistory.DoesNotExist:
            return Response(
                {"data": None, "error": {"code": "NOT_FOUND", "message": "Watch history entry was not found.", "details": None}},
                status=status.HTTP_404_NOT_FOUND,
            )
        entry.delete()
        return success({"removed": True})


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return success(build_user_dashboard(request.user))
