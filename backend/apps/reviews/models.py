from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class TitleReview(models.Model):
    class MediaType(models.TextChoices):
        MOVIE = "MOVIE", "Movie"
        TV = "TV", "TV"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="title_reviews")
    media_type = models.CharField(max_length=5, choices=MediaType.choices)
    movie = models.ForeignKey("catalogue.Movie", on_delete=models.PROTECT, related_name="title_reviews", null=True, blank=True)
    tv_show = models.ForeignKey("catalogue.TVShow", on_delete=models.PROTECT, related_name="title_reviews", null=True, blank=True)
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(10)],
        null=True,
        blank=True,
    )
    review_text = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(media_type="MOVIE", movie__isnull=False, tv_show__isnull=True)
                    | models.Q(media_type="TV", tv_show__isnull=False, movie__isnull=True)
                ),
                name="title_review_matches_media_type",
            ),
            models.UniqueConstraint(
                fields=("user", "movie"),
                condition=models.Q(movie__isnull=False),
                name="unique_user_movie_review",
            ),
            models.UniqueConstraint(
                fields=("user", "tv_show"),
                condition=models.Q(tv_show__isnull=False),
                name="unique_user_tv_review",
            ),
        ]
        ordering = ("-updated_at",)

    def __str__(self):
        title = self.movie.title if self.movie else self.tv_show.name
        return f"{self.user.username}: {title}"