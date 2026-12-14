from django.contrib.auth import get_user_model
from rest_framework import serializers

from apps.catalogue.models import Movie, TVShow

User = get_user_model()


def _poster_url(path):
    if not path:
        return None
    return f"https://image.tmdb.org/t/p/w500/{path.lstrip('/')}"


class AdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "account_status",
            "is_active",
            "date_joined",
            "last_login",
        )
        read_only_fields = fields


class AdminRecentUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "role",
            "account_status",
            "date_joined",
        )
        read_only_fields = fields


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("role", "account_status")

    def validate(self, attrs):
        user = self.instance
        requester = self.context["request"].user
        if user.pk == requester.pk:
            if attrs.get("role", user.role) != User.Role.ADMIN:
                raise serializers.ValidationError(
                    {"role": "You cannot remove your own administrator role."}
                )
            if attrs.get("account_status", user.account_status) != User.AccountStatus.ACTIVE:
                raise serializers.ValidationError(
                    {"account_status": "You cannot suspend or disable your own account."}
                )
        return attrs

    def update(self, instance, validated_data):
        account_status = validated_data.get("account_status")
        if account_status is not None:
            validated_data["is_active"] = account_status == User.AccountStatus.ACTIVE
        return super().update(instance, validated_data)


class AdminMovieDetailSerializer(serializers.ModelSerializer):
    media_type = serializers.SerializerMethodField()
    poster_url = serializers.SerializerMethodField()
    genres = serializers.SerializerMethodField()

    class Meta:
        model = Movie
        fields = (
            "id",
            "media_type",
            "tmdb_id",
            "title",
            "original_title",
            "overview",
            "release_date",
            "runtime",
            "original_language",
            "vote_average",
            "popularity",
            "poster_path",
            "poster_url",
            "backdrop_path",
            "genres",
            "metadata_updated_at",
        )
        read_only_fields = fields

    def get_media_type(self, _obj):
        return "MOVIE"

    def get_poster_url(self, obj):
        return _poster_url(obj.poster_path)

    def get_genres(self, obj):
        return [genre.name for genre in obj.genres.all()]


class AdminMovieUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Movie
        fields = (
            "title",
            "original_title",
            "overview",
            "release_date",
            "runtime",
            "original_language",
        )

    def validate_title(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Title cannot be empty.")
        return cleaned


class AdminTVShowDetailSerializer(serializers.ModelSerializer):
    media_type = serializers.SerializerMethodField()
    title = serializers.CharField(source="name", read_only=True)
    poster_url = serializers.SerializerMethodField()
    genres = serializers.SerializerMethodField()

    class Meta:
        model = TVShow
        fields = (
            "id",
            "media_type",
            "tmdb_id",
            "name",
            "title",
            "original_name",
            "overview",
            "first_air_date",
            "last_air_date",
            "number_of_seasons",
            "number_of_episodes",
            "status",
            "original_language",
            "vote_average",
            "popularity",
            "poster_path",
            "poster_url",
            "backdrop_path",
            "genres",
            "metadata_updated_at",
        )
        read_only_fields = fields

    def get_media_type(self, _obj):
        return "TV"

    def get_poster_url(self, obj):
        return _poster_url(obj.poster_path)

    def get_genres(self, obj):
        return [genre.name for genre in obj.genres.all()]


class AdminTVShowUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TVShow
        fields = (
            "name",
            "original_name",
            "overview",
            "first_air_date",
            "last_air_date",
            "number_of_seasons",
            "number_of_episodes",
            "status",
            "original_language",
        )

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Name cannot be empty.")
        return cleaned
