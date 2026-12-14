from rest_framework import serializers

from apps.catalogue.models import Movie, TVShow

from .models import Collection, CollectionItem


def resolve_title(media_type, tmdb_id):
    if media_type == "MOVIE":
        try:
            return Movie.objects.get(tmdb_id=tmdb_id)
        except Movie.DoesNotExist:
            raise serializers.ValidationError({"tmdb_id": "This movie is not in the catalogue yet."})
    try:
        return TVShow.objects.get(tmdb_id=tmdb_id)
    except TVShow.DoesNotExist:
        raise serializers.ValidationError({"tmdb_id": "This TV show is not in the catalogue yet."})


class CollectionSerializer(serializers.ModelSerializer):
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Collection
        fields = ("id", "name", "description", "item_count", "created_at", "updated_at")
        read_only_fields = ("id", "item_count", "created_at", "updated_at")

    def get_item_count(self, collection):
        return collection.items.count()


class CollectionItemSerializer(serializers.ModelSerializer):
    tmdb_id = serializers.IntegerField(write_only=True)
    title = serializers.SerializerMethodField()
    poster_url = serializers.SerializerMethodField()

    class Meta:
        model = CollectionItem
        fields = ("id", "media_type", "tmdb_id", "title", "poster_url", "created_at")
        read_only_fields = ("id", "title", "poster_url", "created_at")

    def get_title(self, item):
        return item.movie.title if item.movie else item.tv_show.name

    def get_poster_url(self, item):
        path = item.movie.poster_path if item.movie else item.tv_show.poster_path
        return f"https://image.tmdb.org/t/p/w500/{path.lstrip('/')}" if path else None

    def validate(self, attrs):
        media_type = attrs.get("media_type")
        tmdb_id = attrs.get("tmdb_id")
        if not media_type or tmdb_id is None:
            raise serializers.ValidationError({"tmdb_id": "Media type and TMDB ID are required."})
        attrs["catalogue_title"] = resolve_title(media_type, tmdb_id)
        return attrs

    def create(self, validated_data):
        validated_data.pop("tmdb_id", None)
        title = validated_data.pop("catalogue_title")
        return CollectionItem.objects.create(
            collection=self.context["collection"],
            media_type=validated_data["media_type"],
            movie=title if validated_data["media_type"] == "MOVIE" else None,
            tv_show=title if validated_data["media_type"] == "TV" else None,
        )
