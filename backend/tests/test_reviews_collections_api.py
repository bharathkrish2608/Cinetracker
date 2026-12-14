import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalogue.models import Movie, TVShow
from apps.reviews.models import TitleReview
from apps.collections.models import Collection, CollectionItem

pytestmark = pytest.mark.django_db
PASSWORD = "Eclipse!Cedar9307"


def create_user(username):
    return User.objects.create_user(username=username, email=f"{username}@example.test", password=PASSWORD)


def authenticated_client(user):
    client = APIClient(enforce_csrf_checks=True)
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    login = client.post(
        "/api/v1/auth/login/",
        {"identifier": user.username, "password": PASSWORD},
        format="json",
        HTTP_X_CSRFTOKEN=csrf,
    )
    assert login.status_code == 200
    return client


def csrf_post(client, path, payload):
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    return client.post(path, payload, format="json", HTTP_X_CSRFTOKEN=csrf)


def csrf_patch(client, path, payload):
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    return client.patch(path, payload, format="json", HTTP_X_CSRFTOKEN=csrf)


def csrf_delete(client, path):
    csrf = client.get("/api/v1/auth/csrf/").data["data"]["csrfToken"]
    return client.delete(path, HTTP_X_CSRFTOKEN=csrf)


def create_movie(tmdb_id=101, title="Paper Moon"):
    return Movie.objects.create(tmdb_id=tmdb_id, title=title, poster_path="/moon.jpg")


def create_tv(tmdb_id=202, name="Northbound"):
    return TVShow.objects.create(tmdb_id=tmdb_id, name=name, poster_path="/north.jpg")


def test_rating_can_be_saved_without_review_and_review_can_be_added():
    user = create_user("review_user")
    movie = create_movie()
    client = authenticated_client(user)

    rated = csrf_post(client, "/api/v1/reviews/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "rating": 8})
    reviewed = csrf_post(client, "/api/v1/reviews/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "review_text": "Quiet and memorable."})

    record = TitleReview.objects.get(user=user, movie=movie)
    assert rated.status_code == 201
    assert reviewed.status_code == 201
    assert record.rating == 8
    assert record.review_text == "Quiet and memorable."


def test_review_rating_range_and_invalid_media_reference():
    user = create_user("review_validation")
    client = authenticated_client(user)

    low = csrf_post(client, "/api/v1/reviews/", {"media_type": "MOVIE", "tmdb_id": 999999, "rating": 0})
    invalid_title = csrf_post(client, "/api/v1/reviews/", {"media_type": "MOVIE", "tmdb_id": 999999, "rating": 7})

    assert low.status_code == 400
    assert invalid_title.status_code == 400


def test_review_uniqueness_edit_delete_and_ownership():
    owner = create_user("review_owner")
    stranger = create_user("review_stranger")
    movie = create_movie(303, "Unique Review")
    owner_client = authenticated_client(owner)
    stranger_client = authenticated_client(stranger)

    created = csrf_post(owner_client, "/api/v1/reviews/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "rating": 6, "review_text": "Original"}).data["data"]["review"]
    owner_client_posted = csrf_post(owner_client, "/api/v1/reviews/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "rating": 9, "review_text": "Updated through upsert"})

    stranger_detail = stranger_client.get(f"/api/v1/reviews/{created['id']}/")

    assert TitleReview.objects.filter(user=owner, movie=movie).count() == 1
    assert owner_client_posted.status_code == 201
    edited = csrf_patch(owner_client, f"/api/v1/reviews/{created['id']}/", {"rating": 10, "review_text": "Edited"})
    deleted = csrf_delete(owner_client, f"/api/v1/reviews/{created['id']}/")

    assert stranger_detail.status_code == 404
    assert edited.status_code == 200
    assert edited.data["data"]["review"]["rating"] == 10
    assert deleted.status_code == 200
    assert not TitleReview.objects.filter(id=created["id"]).exists()


def test_user_review_list_is_isolated_and_supports_media_filter():
    owner = create_user("review_list_owner")
    stranger = create_user("review_list_stranger")
    movie = create_movie(404, "Movie Rating")
    show = create_tv(405, "TV Rating")
    client = authenticated_client(owner)
    stranger_client = authenticated_client(stranger)

    csrf_post(client, "/api/v1/reviews/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id, "rating": 7})
    csrf_post(client, "/api/v1/reviews/", {"media_type": "TV", "tmdb_id": show.tmdb_id, "rating": 9})

    own_list = client.get("/api/v1/reviews/?media_type=MOVIE")
    stranger_list = stranger_client.get("/api/v1/reviews/")

    assert own_list.data["data"]["count"] == 1
    assert stranger_list.data["data"]["count"] == 0


def test_create_edit_delete_collection_and_duplicate_item_prevention():
    user = create_user("collection_owner")
    movie = create_movie(506, "Collected Moon")
    show = create_tv(507, "Collected Shore")
    client = authenticated_client(user)

    created = csrf_post(client, "/api/v1/collections/", {"name": "Friday Night", "description": "Films for later"})
    collection_id = created.data["data"]["collection"]["id"]
    movie_item = csrf_post(client, f"/api/v1/collections/{collection_id}/items/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id})
    duplicate = csrf_post(client, f"/api/v1/collections/{collection_id}/items/", {"media_type": "MOVIE", "tmdb_id": movie.tmdb_id})
    tv_item = csrf_post(client, f"/api/v1/collections/{collection_id}/items/", {"media_type": "TV", "tmdb_id": show.tmdb_id})

    detail = client.get(f"/api/v1/collections/{collection_id}/")
    edited = csrf_patch(client, f"/api/v1/collections/{collection_id}/", {"name": "Weekend Films", "description": "Changed"})
    removed_movie = csrf_delete(client, f"/api/v1/collections/{collection_id}/items/{movie_item.data['data']['item']['id']}/")
    removed_collection = csrf_delete(client, f"/api/v1/collections/{collection_id}/")

    assert created.status_code == 201
    assert movie_item.status_code == 201
    assert duplicate.status_code == 400
    assert tv_item.status_code == 201
    assert detail.data["data"]["collection"]["item_count"] == 2
    assert detail.data["data"]["items"][0]["title"] in ("Collected Moon", "Collected Shore")
    assert edited.status_code == 200
    assert edited.data["data"]["collection"]["name"] == "Weekend Films"
    assert removed_movie.status_code == 200
    assert removed_collection.status_code == 200
    assert not Collection.objects.filter(id=collection_id).exists()


def test_collection_privacy_and_unauthorized_access():
    owner = create_user("private_owner")
    stranger = create_user("private_stranger")
    owner_client = authenticated_client(owner)
    stranger_client = authenticated_client(stranger)

    created = csrf_post(owner_client, "/api/v1/collections/", {"name": "Private List", "description": "Only me"})
    collection_id = created.data["data"]["collection"]["id"]

    stranger_list = stranger_client.get("/api/v1/collections/")
    stranger_detail = stranger_client.get(f"/api/v1/collections/{collection_id}/")
    stranger_edit = csrf_patch(stranger_client, f"/api/v1/collections/{collection_id}/", {"name": "Stolen"})
    stranger_delete = csrf_delete(stranger_client, f"/api/v1/collections/{collection_id}/")

    assert stranger_list.data["data"]["count"] == 0
    assert stranger_detail.status_code == 404
    assert stranger_edit.status_code == 404
    assert stranger_delete.status_code == 404
    assert Collection.objects.get(id=collection_id).name == "Private List"


def test_collection_rejects_invalid_media_reference():
    user = create_user("invalid_collection")
    client = authenticated_client(user)
    created = csrf_post(client, "/api/v1/collections/", {"name": "Invalid List"})
    collection_id = created.data["data"]["collection"]["id"]

    response = csrf_post(client, f"/api/v1/collections/{collection_id}/items/", {"media_type": "MOVIE", "tmdb_id": 999999})

    assert response.status_code == 400


def test_unauthenticated_reviews_and_collections_are_rejected():
    client = APIClient()

    assert client.get("/api/v1/reviews/").status_code in (401, 403)
    assert client.get("/api/v1/collections/").status_code in (401, 403)
