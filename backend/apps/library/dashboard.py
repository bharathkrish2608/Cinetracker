from collections import defaultdict
from datetime import datetime

from django.db.models import Avg, Count

from apps.catalogue.models import Genre
from apps.reviews.models import TitleReview

from .models import LibraryEntry, WatchHistory


def _poster_url(path):
    if not path:
        return None
    return f"https://image.tmdb.org/t/p/w500/{path.lstrip('/')}"


def build_user_dashboard(user):
    library_rows = list(
        LibraryEntry.objects.filter(user=user).values(
            "media_type",
            "status",
            "movie_id",
            "tv_show_id",
            "movie__runtime",
        )
    )
    history_rows = list(
        WatchHistory.objects.filter(user=user).values(
            "media_type",
            "movie_id",
            "tv_show_id",
            "watched_date",
            "movie__runtime",
        )
    )

    currently_watching_count = sum(
        1 for row in library_rows if row["status"] == LibraryEntry.WatchStatus.WATCHING
    )
    want_to_watch_count = sum(
        1 for row in library_rows if row["status"] == LibraryEntry.WatchStatus.WANT_TO_WATCH
    )

    lib_watched_movies = {
        row["movie_id"]: row["movie__runtime"]
        for row in library_rows
        if row["media_type"] == LibraryEntry.MediaType.MOVIE
        and row["status"] == LibraryEntry.WatchStatus.WATCHED
        and row["movie_id"]
    }
    lib_watched_tv = {
        row["tv_show_id"]
        for row in library_rows
        if row["media_type"] == LibraryEntry.MediaType.TV
        and row["status"] == LibraryEntry.WatchStatus.WATCHED
        and row["tv_show_id"]
    }

    history_movie_counts = defaultdict(int)
    movie_runtimes = dict(lib_watched_movies)
    history_tv_ids = set()
    monthly_buckets = defaultdict(lambda: {"count": 0, "movies": 0, "tv": 0})

    for row in history_rows:
        month_key = row["watched_date"].strftime("%Y-%m")
        monthly_buckets[month_key]["count"] += 1
        if row["media_type"] == WatchHistory.MediaType.MOVIE and row["movie_id"]:
            history_movie_counts[row["movie_id"]] += 1
            if movie_runtimes.get(row["movie_id"]) is None:
                movie_runtimes[row["movie_id"]] = row["movie__runtime"]
            monthly_buckets[month_key]["movies"] += 1
        elif row["media_type"] == WatchHistory.MediaType.TV and row["tv_show_id"]:
            history_tv_ids.add(row["tv_show_id"])
            monthly_buckets[month_key]["tv"] += 1

    watched_movie_ids = set(lib_watched_movies.keys()) | set(history_movie_counts.keys())
    watched_tv_ids = lib_watched_tv | history_tv_ids

    total_watch_minutes = 0
    movies_with_runtime_count = 0
    for movie_id in watched_movie_ids:
        runtime = movie_runtimes.get(movie_id)
        if runtime and runtime > 0:
            watch_count = history_movie_counts.get(movie_id, 0) or 1
            total_watch_minutes += runtime * watch_count
            movies_with_runtime_count += 1

    rating_stats = TitleReview.objects.filter(
        user=user,
        rating__isnull=False,
    ).aggregate(avg=Avg("rating"), count=Count("id"))
    average_rating = (
        round(float(rating_stats["avg"]), 2)
        if rating_stats["avg"] is not None
        else None
    )

    genre_counts = defaultdict(int)
    if watched_movie_ids:
        movie_genres = (
            Genre.objects.filter(movies__id__in=watched_movie_ids)
            .values("name")
            .annotate(total=Count("movies", distinct=True))
        )
        for item in movie_genres:
            genre_counts[item["name"]] += item["total"]
    if watched_tv_ids:
        tv_genres = (
            Genre.objects.filter(tv_shows__id__in=watched_tv_ids)
            .values("name")
            .annotate(total=Count("tv_shows", distinct=True))
        )
        for item in tv_genres:
            genre_counts[item["name"]] += item["total"]

    top_genres = [
        {"name": name, "count": count}
        for name, count in sorted(genre_counts.items(), key=lambda pair: (-pair[1], pair[0]))[:6]
    ]

    monthly_activity = [
        {
            "month": month_key,
            "label": datetime.strptime(month_key, "%Y-%m").strftime("%b %Y"),
            "count": monthly_buckets[month_key]["count"],
            "movies": monthly_buckets[month_key]["movies"],
            "tv": monthly_buckets[month_key]["tv"],
        }
        for month_key in sorted(monthly_buckets.keys())[-12:]
    ]

    recent_entries = (
        WatchHistory.objects.filter(user=user)
        .select_related("movie", "tv_show")
        .order_by("-watched_date", "-created_at")[:8]
    )
    recently_watched = [
        {
            "id": entry.id,
            "media_type": entry.media_type,
            "tmdb_id": entry.movie.tmdb_id if entry.movie else entry.tv_show.tmdb_id,
            "title": entry.movie.title if entry.movie else entry.tv_show.name,
            "poster_url": _poster_url(
                entry.movie.poster_path if entry.movie else entry.tv_show.poster_path
            ),
            "watched_date": entry.watched_date.isoformat(),
            "notes": entry.notes,
        }
        for entry in recent_entries
    ]

    return {
        "totalMoviesWatched": len(watched_movie_ids),
        "totalTvShowsWatched": len(watched_tv_ids),
        "totalWatchEntries": len(history_rows),
        "totalWatchMinutes": total_watch_minutes,
        "moviesWithRuntimeCount": movies_with_runtime_count,
        "averagePersonalRating": average_rating,
        "ratedTitlesCount": rating_stats["count"],
        "currentlyWatchingCount": currently_watching_count,
        "wantToWatchCount": want_to_watch_count,
        "monthlyActivity": monthly_activity,
        "topGenres": top_genres,
        "recentlyWatched": recently_watched,
    }
