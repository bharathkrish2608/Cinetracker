import hashlib
import json
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation

import requests
from django.conf import settings
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound

from .models import Genre, Movie, TMDBResponseCache, TVShow

TMDB_API_ROOT = "https://api.themoviedb.org/3"
TMDB_IMAGE_ROOT = "https://image.tmdb.org/t/p"


class TMDBServiceError(APIException):
    status_code = 503
    default_detail = "The catalogue provider is temporarily unavailable."
    default_code = "TMDB_UNAVAILABLE"


class TMDBRateLimitError(TMDBServiceError):
    default_detail = "The catalogue provider is rate-limiting requests. Please retry shortly."
    default_code = "TMDB_RATE_LIMITED"


def _cache_key(endpoint, params):
    canonical = json.dumps(
        {"endpoint": endpoint, "params": params},
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _request(endpoint, params=None, cache_seconds=None):
    if not settings.TMDB_API_KEY:
        raise TMDBServiceError("TMDB_API_KEY is not configured on the backend.")

    params = dict(params or {})
    key = _cache_key(endpoint, params)
    now = timezone.now()
    cached = TMDBResponseCache.objects.filter(cache_key=key).first()
    if cached and cached.expires_at > now:
        return cached.payload

    request_params = {**params, "api_key": settings.TMDB_API_KEY}
    try:
        response = requests.get(
            f"{TMDB_API_ROOT}/{endpoint.lstrip('/')}",
            params=request_params,
            timeout=settings.TMDB_API_TIMEOUT,
            headers={"Accept": "application/json"},
        )
    except requests.Timeout as error:
        raise TMDBServiceError("The catalogue provider timed out.") from error
    except requests.RequestException as error:
        raise TMDBServiceError("The catalogue provider could not be reached.") from error

    if response.status_code == 404:
        raise NotFound("The requested title was not found in the catalogue.")
    if response.status_code == 429:
        raise TMDBRateLimitError()
    if response.status_code in (401, 403):
        raise TMDBServiceError("The catalogue provider rejected the backend credentials.")
    if response.status_code >= 500:
        raise TMDBServiceError("The catalogue provider is temporarily unavailable.")
    if not response.ok:
        raise TMDBServiceError("The catalogue provider rejected the request.")

    try:
        payload = response.json()
    except ValueError as error:
        raise TMDBServiceError("The catalogue provider returned an invalid response.") from error
    if not isinstance(payload, dict):
        raise TMDBServiceError("The catalogue provider returned an invalid response.")

    ttl = cache_seconds or settings.TMDB_LIST_CACHE_SECONDS
    TMDBResponseCache.objects.update_or_create(
        cache_key=key,
        defaults={
            "endpoint": endpoint[:255],
            "payload": payload,
            "expires_at": now + timedelta(seconds=ttl),
        },
    )
    return payload


def _parse_date(value):
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        return None


def _decimal(value):
    try:
        return Decimal(str(value or 0))
    except (InvalidOperation, ValueError):
        return Decimal("0")


def _update_genres(genre_items, media_type):
    genres = []
    for item in genre_items or []:
        if not isinstance(item, dict) or not item.get("id") or not item.get("name"):
            continue
        genre, _ = Genre.objects.update_or_create(
            tmdb_id=item["id"],
            media_type=media_type,
            defaults={"name": item["name"][:100]},
        )
        genres.append(genre)
    return genres


def _sync_movie(payload):
    tmdb_id = payload.get("id")
    title = payload.get("title")
    if not tmdb_id or not title:
        return
    movie, _ = Movie.objects.update_or_create(
        tmdb_id=tmdb_id,
        defaults={
            "title": title[:255],
            "original_title": (payload.get("original_title") or "")[:255],
            "overview": payload.get("overview") or "",
            "poster_path": payload.get("poster_path") or "",
            "backdrop_path": payload.get("backdrop_path") or "",
            "release_date": _parse_date(payload.get("release_date")),
            "runtime": payload.get("runtime"),
            "popularity": _decimal(payload.get("popularity")),
            "vote_average": _decimal(payload.get("vote_average")),
            "original_language": (payload.get("original_language") or "")[:12],
        },
    )
    if "genres" in payload:
        movie.genres.set(_update_genres(payload["genres"], Genre.MediaType.MOVIE))


def _sync_tv(payload):
    tmdb_id = payload.get("id")
    name = payload.get("name")
    if not tmdb_id or not name:
        return
    show, _ = TVShow.objects.update_or_create(
        tmdb_id=tmdb_id,
        defaults={
            "name": name[:255],
            "original_name": (payload.get("original_name") or "")[:255],
            "overview": payload.get("overview") or "",
            "poster_path": payload.get("poster_path") or "",
            "backdrop_path": payload.get("backdrop_path") or "",
            "first_air_date": _parse_date(payload.get("first_air_date")),
            "last_air_date": _parse_date(payload.get("last_air_date")),
            "number_of_seasons": payload.get("number_of_seasons"),
            "number_of_episodes": payload.get("number_of_episodes"),
            "status": (payload.get("status") or "")[:80],
            "popularity": _decimal(payload.get("popularity")),
            "vote_average": _decimal(payload.get("vote_average")),
            "original_language": (payload.get("original_language") or "")[:12],
        },
    )
    if "genres" in payload:
        show.genres.set(_update_genres(payload["genres"], Genre.MediaType.TV))


def _image_url(path, size):
    return f"{TMDB_IMAGE_ROOT}/{size}/{path.lstrip('/')}" if path else None


def _with_image_urls(item, media_type=None):
    result = dict(item)
    resolved_type = media_type or result.get("media_type")
    if resolved_type == "movie":
        _sync_movie(result)
    elif resolved_type == "tv":
        _sync_tv(result)
    result["media_type"] = resolved_type
    result["display_title"] = result.get("title") or result.get("name") or "Untitled"
    result["poster_url"] = _image_url(result.get("poster_path"), "w500")
    result["backdrop_url"] = _image_url(result.get("backdrop_path"), "w1280")
    return result


def _with_people_images(payload):
    result = dict(payload)
    for key in ("cast", "crew"):
        result[key] = [
            {**person, "profile_url": _image_url(person.get("profile_path"), "w185")}
            for person in payload.get(key, [])
        ]
    return result


def list_titles(media_type, category, page):
    routes = {
        ("movie", "trending"): "trending/movie/day",
        ("movie", "popular"): "movie/popular",
        ("movie", "upcoming"): "movie/upcoming",
        ("movie", "top-rated"): "movie/top_rated",
        ("tv", "trending"): "trending/tv/day",
        ("tv", "popular"): "tv/popular",
        ("tv", "top-rated"): "tv/top_rated",
    }
    endpoint = routes.get((media_type, category))
    if not endpoint:
        raise NotFound("The requested catalogue list does not exist.")
    payload = _request(
        endpoint,
        {"page": page},
        settings.TMDB_LIST_CACHE_SECONDS,
    )
    results = [
        _with_image_urls(item, media_type)
        for item in payload.get("results", [])
        if isinstance(item, dict)
    ]
    return {
        "page": payload.get("page", page),
        "total_pages": payload.get("total_pages", 1),
        "total_results": payload.get("total_results", len(results)),
        "results": results,
    }


def search_titles(query, page):
    payload = _request(
        "search/multi",
        {"query": query, "page": page, "include_adult": "false"},
        settings.TMDB_SEARCH_CACHE_SECONDS,
    )
    results = [
        _with_image_urls(item)
        for item in payload.get("results", [])
        if isinstance(item, dict) and item.get("media_type") in ("movie", "tv")
    ]
    return {
        "page": payload.get("page", page),
        "total_pages": payload.get("total_pages", 1),
        "total_results": payload.get("total_results", len(results)),
        "results": results,
    }


def get_title(media_type, tmdb_id):
    if tmdb_id < 1:
        raise NotFound("The requested title was not found in the catalogue.")
    namespace = "movie" if media_type == "movie" else "tv"
    payload = _request(
        f"{namespace}/{tmdb_id}",
        {"language": "en-US"},
        settings.TMDB_DETAIL_CACHE_SECONDS,
    )
    result = _with_image_urls(payload, media_type)
    if not result.get("id"):
        raise NotFound("The requested title was not found in the catalogue.")
    return result


def get_credits(media_type, tmdb_id):
    if tmdb_id < 1:
        raise NotFound("The requested title was not found in the catalogue.")
    namespace = "movie" if media_type == "movie" else "tv"
    payload = _request(
        f"{namespace}/{tmdb_id}/credits",
        {"language": "en-US"},
        settings.TMDB_CREDITS_CACHE_SECONDS,
    )
    return _with_people_images(payload)


def get_movie_videos(tmdb_id):
    if tmdb_id < 1:
        raise NotFound("The requested title was not found in the catalogue.")
    return _request(
        f"movie/{tmdb_id}/videos",
        {"language": "en-US"},
        settings.TMDB_CREDITS_CACHE_SECONDS,
    )


def get_genres():
    movie_payload = _request(
        "genre/movie/list",
        {"language": "en-US"},
        settings.TMDB_DETAIL_CACHE_SECONDS,
    )
    tv_payload = _request(
        "genre/tv/list",
        {"language": "en-US"},
        settings.TMDB_DETAIL_CACHE_SECONDS,
    )
    movie_genres = _update_genres(movie_payload.get("genres", []), Genre.MediaType.MOVIE)
    tv_genres = _update_genres(tv_payload.get("genres", []), Genre.MediaType.TV)
    return {
        "movies": [{"id": item.tmdb_id, "name": item.name} for item in movie_genres],
        "tv": [{"id": item.tmdb_id, "name": item.name} for item in tv_genres],
    }