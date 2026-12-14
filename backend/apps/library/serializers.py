from datetime import date

from django.db import transaction
from django.db.models import Q
from rest_framework import serializers

from apps.catalogue.models import Movie, TVShow

from .models import LibraryEntry, WatchHistory


def resolve_catalogue_title(media_type, tmdb_id):
    if media_type == "MOVIE":
        try:
            return Movie.objects.get(tmdb_id=tmdb_id)
        except Movie.DoesNotExist:
            raise serializers.ValidationError(
                {"tmdb_id": "This movie is not in the catalogue yet."}
            )
    try:
        return TVShow.objects.get(tmdb_id=tmdb_id)
    except TVShow.DoesNotExist:
        raise serializers.ValidationError(
            {"tmdb_id": "This TV show is not in the catalogue yet."}
        )


class LibraryEntrySerializer(serializers.ModelSerializer):
    tmdb_id = serializers.IntegerField(write_only=True)
    title = serializers.SerializerMethodField()
    poster_path = serializers.SerializerMethodField()
    poster_url = serializers.SerializerMethodField()
    release_date = serializers.SerializerMethodField()

    class Meta:
        model = LibraryEntry
        fields = (
            "id",
            "media_type",
            "tmdb_id",
            "status",
            "title",
            "poster_path",
            "poster_url",
            "release_date",
            "date_added",
            "date_updated",
        )
        read_only_fields = (
            "id",
            "title",
            "poster_path",
            "poster_url",
            "release_date",
            "date_added",
            "date_updated",
        )

    def get_title(self, entry):
        return entry.movie.title if entry.movie else entry.tv_show.name

    def get_poster_path(self, entry):
        return entry.movie.poster_path if entry.movie else entry.tv_show.poster_path

    def get_poster_url(self, entry):
        path = self.get_poster_path(entry)
        return f"https://image.tmdb.org/t/p/w500/{path.lstrip('/')}" if path else None

    def get_release_date(self, entry):
        return entry.movie.release_date if entry.movie else entry.tv_show.first_air_date

    def validate(self, attrs):
        if self.instance:
            return attrs
        tmdb_id = attrs.get("tmdb_id")
        media_type = attrs.get("media_type")
        if tmdb_id is None or media_type is None:
            raise serializers.ValidationError(
                {"tmdb_id": "Media type and TMDB ID are required."}
            )
        title = resolve_catalogue_title(media_type, tmdb_id)
        attrs["catalogue_title"] = title
        user = self.context["request"].user
        duplicate = (
            LibraryEntry.objects.filter(user=user, movie=title).exists()
            if media_type == "MOVIE"
            else LibraryEntry.objects.filter(user=user, tv_show=title).exists()
        )
        if duplicate:
            raise serializers.ValidationError(
                {"tmdb_id": "This title is already in your library."}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop("tmdb_id", None)
        title = validated_data.pop("catalogue_title")
        data = {
            "user": self.context["request"].user,
            "media_type": validated_data["media_type"],
            "status": validated_data["status"],
        }
        if data["media_type"] == "MOVIE":
            data["movie"] = title
        else:
            data["tv_show"] = title
        return LibraryEntry.objects.create(**data)


class LibraryEntryUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = LibraryEntry
        fields = ("status",)


class WatchHistorySerializer(serializers.ModelSerializer):
    tmdb_id = serializers.IntegerField(write_only=True)
    title = serializers.SerializerMethodField()
    poster_url = serializers.SerializerMethodField()

    class Meta:
        model = WatchHistory
        fields = (
            "id",
            "media_type",
            "tmdb_id",
            "watched_date",
            "notes",
            "created_at",
            "title",
            "poster_url",
        )
        read_only_fields = ("id", "created_at", "title", "poster_url")

    def get_title(self, entry):
        return entry.movie.title if entry.movie else entry.tv_show.name

    def get_poster_url(self, entry):
        path = entry.movie.poster_path if entry.movie else entry.tv_show.poster_path
        return f"https://image.tmdb.org/t/p/w500/{path.lstrip('/')}" if path else None

    def validate_watched_date(self, value):
        if value > date.today():
            raise serializers.ValidationError("Watched date cannot be in the future.")
        return value

    def validate(self, attrs):
        tmdb_id = attrs.get("tmdb_id")
        media_type = attrs.get("media_type")
        if self.instance:
            if tmdb_id is not None or media_type is not None:
                tmdb_id = tmdb_id if tmdb_id is not None else (
                    self.instance.movie.tmdb_id if self.instance.movie else self.instance.tv_show.tmdb_id
                )
                media_type = media_type if media_type is not None else self.instance.media_type
                attrs["catalogue_title"] = resolve_catalogue_title(media_type, tmdb_id)
            return attrs
        if tmdb_id is None or media_type is None:
            raise serializers.ValidationError(
                {"tmdb_id": "Media type and TMDB ID are required."}
            )
        attrs["catalogue_title"] = resolve_catalogue_title(media_type, tmdb_id)
        return attrs

    def update(self, instance, validated_data):
        validated_data.pop("tmdb_id", None)
        title = validated_data.pop("catalogue_title", None)
        if title:
            media_type = validated_data.get("media_type", instance.media_type)
            instance.media_type = media_type
            if media_type == "MOVIE":
                instance.movie = title
                instance.tv_show = None
            else:
                instance.tv_show = title
                instance.movie = None
        return super().update(instance, validated_data)

    @transaction.atomic
    def create(self, validated_data):
        validated_data.pop("tmdb_id", None)
        title = validated_data.pop("catalogue_title")
        user = self.context["request"].user
        data = {
            "user": user,
            "media_type": validated_data["media_type"],
            "watched_date": validated_data["watched_date"],
            "notes": validated_data.get("notes", ""),
        }
        if data["media_type"] == "MOVIE":
            data["movie"] = title
            entry = LibraryEntry.objects.filter(user=user, movie=title).first()
        else:
            data["tv_show"] = title
            entry = LibraryEntry.objects.filter(user=user, tv_show=title).first()

        history = WatchHistory.objects.create(**data)
        if entry:
            if entry.status != LibraryEntry.WatchStatus.WATCHED:
                entry.status = LibraryEntry.WatchStatus.WATCHED
                entry.save(update_fields=["status", "date_updated"])
        else:
            LibraryEntry.objects.create(
                user=user,
                media_type=data["media_type"],
                status=LibraryEntry.WatchStatus.WATCHED,
                movie=title if data["media_type"] == "MOVIE" else None,
                tv_show=title if data["media_type"] == "TV" else None,
            )
        return history
