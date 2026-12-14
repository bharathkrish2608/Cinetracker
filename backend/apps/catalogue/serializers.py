from rest_framework import serializers


class PageQuerySerializer(serializers.Serializer):
    page = serializers.IntegerField(min_value=1, max_value=500, default=1)


class SearchQuerySerializer(PageQuerySerializer):
    query = serializers.CharField(min_length=2, max_length=100, trim_whitespace=True)


class GenreQuerySerializer(serializers.Serializer):
    media_type = serializers.ChoiceField(
        choices=("movie", "tv", "all"),
        default="all",
    )