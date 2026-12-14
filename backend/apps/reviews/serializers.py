from rest_framework import serializers

from apps.catalogue.models import Movie, TVShow

from .models import TitleReview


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


class TitleReviewSerializer(serializers.ModelSerializer):
    tmdb_id = serializers.IntegerField(write_only=True)
    title = serializers.SerializerMethodField()

    class Meta:
        model = TitleReview
        fields = (
            "id",
            "media_type",
            "tmdb_id",
            "rating",
            "review_text",
            "title",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "title", "created_at", "updated_at")

    def get_title(self, review):
        return review.movie.title if review.movie else review.tv_show.name

    def validate(self, attrs):
        media_type = attrs.get("media_type")
        tmdb_id = attrs.get("tmdb_id")
        if tmdb_id is None:
            tmdb_id = (
                self.instance.movie.tmdb_id
                if self.instance and self.instance.movie
                else self.instance.tv_show.tmdb_id if self.instance else None
            )
        if media_type is None:
            media_type = self.instance.media_type if self.instance else None
        if tmdb_id is None or media_type is None:
            raise serializers.ValidationError({"tmdb_id": "Media type and TMDB ID are required."})
        attrs["catalogue_title"] = resolve_title(media_type, tmdb_id)
        attrs["media_type"] = media_type
        return attrs

    def create(self, validated_data):
        validated_data.pop("tmdb_id", None)
        title = validated_data.pop("catalogue_title")
        user = self.context["request"].user
        media_type = validated_data["media_type"]
        existing = (
            TitleReview.objects.filter(user=user, movie=title).first()
            if media_type == "MOVIE"
            else TitleReview.objects.filter(user=user, tv_show=title).first()
        )
        if existing:
            for field in ("rating", "review_text"):
                if field in validated_data:
                    setattr(existing, field, validated_data[field])
            existing.save()
            return existing
        data = {
            "user": user,
            "media_type": media_type,
            "rating": validated_data.get("rating"),
            "review_text": validated_data.get("review_text", ""),
            "movie": title if media_type == "MOVIE" else None,
            "tv_show": title if media_type == "TV" else None,
        }
        return TitleReview.objects.create(**data)
