from django.conf import settings
from django.db import models


class LibraryEntry(models.Model):
    class MediaType(models.TextChoices):
        MOVIE = "MOVIE", "Movie"
        TV = "TV", "TV"

    class WatchStatus(models.TextChoices):
        WANT_TO_WATCH = "WANT_TO_WATCH", "Want to watch"
        WATCHING = "WATCHING", "Watching"
        WATCHED = "WATCHED", "Watched"
        ON_HOLD = "ON_HOLD", "On hold"
        DROPPED = "DROPPED", "Dropped"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="library_entries")
    media_type = models.CharField(max_length=5, choices=MediaType.choices)
    movie = models.ForeignKey("catalogue.Movie", on_delete=models.PROTECT, related_name="library_entries", null=True, blank=True)
    tv_show = models.ForeignKey("catalogue.TVShow", on_delete=models.PROTECT, related_name="library_entries", null=True, blank=True)
    status = models.CharField(max_length=13, choices=WatchStatus.choices)
    date_added = models.DateTimeField(auto_now_add=True)
    date_updated = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(media_type="MOVIE", movie__isnull=False, tv_show__isnull=True)
                    | models.Q(media_type="TV", tv_show__isnull=False, movie__isnull=True)
                ),
                name="library_entry_matches_media_type",
            ),
            models.UniqueConstraint(fields=("user", "movie"), condition=models.Q(movie__isnull=False), name="unique_user_movie_library_entry"),
            models.UniqueConstraint(fields=("user", "tv_show"), condition=models.Q(tv_show__isnull=False), name="unique_user_tv_library_entry"),
        ]
        ordering = ("-date_added",)

    def __str__(self):
        title = self.movie.title if self.movie else self.tv_show.name
        return f"{self.user.username}: {title}"


class WatchHistory(models.Model):
    class MediaType(models.TextChoices):
        MOVIE = "MOVIE", "Movie"
        TV = "TV", "TV"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="watch_history")
    media_type = models.CharField(max_length=5, choices=MediaType.choices)
    movie = models.ForeignKey("catalogue.Movie", on_delete=models.PROTECT, related_name="watch_history", null=True, blank=True)
    tv_show = models.ForeignKey("catalogue.TVShow", on_delete=models.PROTECT, related_name="watch_history", null=True, blank=True)
    watched_date = models.DateField()
    notes = models.CharField(max_length=2000, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    models.Q(media_type="MOVIE", movie__isnull=False, tv_show__isnull=True)
                    | models.Q(media_type="TV", tv_show__isnull=False, movie__isnull=True)
                ),
                name="watch_history_matches_media_type",
            )
        ]
        ordering = ("-watched_date", "-created_at")

    def __str__(self):
        title = self.movie.title if self.movie else self.tv_show.name
        return f"{self.user.username}: {title}"