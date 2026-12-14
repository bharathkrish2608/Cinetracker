from django.conf import settings
from django.db import models


class Collection(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="collections")
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("name",)

    def __str__(self):
        return self.name


class CollectionItem(models.Model):
    class MediaType(models.TextChoices):
        MOVIE = "MOVIE", "Movie"
        TV = "TV", "TV"

    collection = models.ForeignKey(Collection, on_delete=models.CASCADE, related_name="items")
    media_type = models.CharField(max_length=5, choices=MediaType.choices)
    movie = models.ForeignKey("catalogue.Movie", on_delete=models.PROTECT, related_name="collection_items", null=True, blank=True)
    tv_show = models.ForeignKey("catalogue.TVShow", on_delete=models.PROTECT, related_name="collection_items", null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(media_type="MOVIE", movie__isnull=False, tv_show__isnull=True)
                    | models.Q(media_type="TV", tv_show__isnull=False, movie__isnull=True)
                ),
                name="collection_item_matches_media_type",
            ),
            models.UniqueConstraint(
                fields=("collection", "movie"),
                condition=models.Q(movie__isnull=False),
                name="unique_collection_movie_item",
            ),
            models.UniqueConstraint(
                fields=("collection", "tv_show"),
                condition=models.Q(tv_show__isnull=False),
                name="unique_collection_tv_item",
            ),
        ]
        ordering = ("-created_at",)

    def __str__(self):
        title = self.movie.title if self.movie else self.tv_show.name
        return f"{self.collection.name}: {title}"