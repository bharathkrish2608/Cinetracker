from django.db import models
from django.utils import timezone


class Genre(models.Model):
	class MediaType(models.TextChoices):
		MOVIE = "movie", "Movie"
		TV = "tv", "TV"

	tmdb_id = models.PositiveIntegerField()
	name = models.CharField(max_length=100)
	media_type = models.CharField(max_length=8, choices=MediaType.choices)

	class Meta:
		constraints = [
			models.UniqueConstraint(
				fields=("tmdb_id", "media_type"),
				name="unique_tmdb_genre_by_media",
			)
		]
		ordering = ("name",)

	def __str__(self):
		return f"{self.name} ({self.media_type})"


class Movie(models.Model):
	tmdb_id = models.PositiveIntegerField(unique=True)
	title = models.CharField(max_length=255)
	original_title = models.CharField(max_length=255, blank=True)
	overview = models.TextField(blank=True)
	poster_path = models.CharField(max_length=255, blank=True)
	backdrop_path = models.CharField(max_length=255, blank=True)
	release_date = models.DateField(null=True, blank=True)
	runtime = models.PositiveSmallIntegerField(null=True, blank=True)
	popularity = models.DecimalField(max_digits=14, decimal_places=4, default=0)
	vote_average = models.DecimalField(max_digits=4, decimal_places=2, default=0)
	original_language = models.CharField(max_length=12, blank=True)
	genres = models.ManyToManyField(Genre, related_name="movies", blank=True)
	metadata_updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ("title",)

	def __str__(self):
		return self.title


class TVShow(models.Model):
	tmdb_id = models.PositiveIntegerField(unique=True)
	name = models.CharField(max_length=255)
	original_name = models.CharField(max_length=255, blank=True)
	overview = models.TextField(blank=True)
	poster_path = models.CharField(max_length=255, blank=True)
	backdrop_path = models.CharField(max_length=255, blank=True)
	first_air_date = models.DateField(null=True, blank=True)
	last_air_date = models.DateField(null=True, blank=True)
	number_of_seasons = models.PositiveSmallIntegerField(null=True, blank=True)
	number_of_episodes = models.PositiveIntegerField(null=True, blank=True)
	status = models.CharField(max_length=80, blank=True)
	popularity = models.DecimalField(max_digits=14, decimal_places=4, default=0)
	vote_average = models.DecimalField(max_digits=4, decimal_places=2, default=0)
	original_language = models.CharField(max_length=12, blank=True)
	genres = models.ManyToManyField(Genre, related_name="tv_shows", blank=True)
	metadata_updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		ordering = ("name",)

	def __str__(self):
		return self.name


class TMDBResponseCache(models.Model):
	cache_key = models.CharField(max_length=64, unique=True)
	endpoint = models.CharField(max_length=255)
	payload = models.JSONField()
	expires_at = models.DateTimeField(db_index=True)
	updated_at = models.DateTimeField(auto_now=True)

	class Meta:
		indexes = [models.Index(fields=("expires_at", "updated_at"))]

	@property
	def is_fresh(self):
		return self.expires_at > timezone.now()