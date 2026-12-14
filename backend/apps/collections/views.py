from django.db.models import Q
from django.utils.decorators import method_decorator
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.api.csrf import api_csrf_protect

from .models import Collection, CollectionItem
from .serializers import CollectionItemSerializer, CollectionSerializer


def success(data, status_code=200):
    return Response({"data": data, "error": None}, status=status_code)


def not_found(message):
    return Response(
        {"data": None, "error": {"code": "NOT_FOUND", "message": message, "details": None}},
        status=404,
    )


class CollectionListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        collections = Collection.objects.filter(user=request.user).prefetch_related("items")
        return success({"count": collections.count(), "results": CollectionSerializer(collections, many=True).data})

    @method_decorator(api_csrf_protect)
    def post(self, request):
        serializer = CollectionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        collection = serializer.save(user=request.user)
        return success({"collection": CollectionSerializer(collection).data}, 201)


class CollectionDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, collection_id):
        return Collection.objects.prefetch_related("items").get(id=collection_id, user=request.user)

    def get(self, request, collection_id):
        try:
            collection = self.get_object(request, collection_id)
        except Collection.DoesNotExist:
            return not_found("Collection was not found.")
        items = collection.items.select_related("movie", "tv_show")
        return success({
            "collection": CollectionSerializer(collection).data,
            "items": CollectionItemSerializer(items, many=True).data,
        })

    @method_decorator(api_csrf_protect)
    def patch(self, request, collection_id):
        try:
            collection = self.get_object(request, collection_id)
        except Collection.DoesNotExist:
            return not_found("Collection was not found.")
        serializer = CollectionSerializer(collection, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        collection = serializer.save()
        return success({"collection": CollectionSerializer(collection).data})

    @method_decorator(api_csrf_protect)
    def delete(self, request, collection_id):
        try:
            collection = self.get_object(request, collection_id)
        except Collection.DoesNotExist:
            return not_found("Collection was not found.")
        collection.delete()
        return success({"removed": True})


class CollectionItemListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get_collection(self, request, collection_id):
        return Collection.objects.get(id=collection_id, user=request.user)

    @method_decorator(api_csrf_protect)
    def post(self, request, collection_id):
        try:
            collection = self.get_collection(request, collection_id)
        except Collection.DoesNotExist:
            return not_found("Collection was not found.")
        serializer = CollectionItemSerializer(data=request.data, context={"collection": collection})
        serializer.is_valid(raise_exception=True)
        title = serializer.validated_data["catalogue_title"]
        media_type = serializer.validated_data["media_type"]
        duplicate = (
            CollectionItem.objects.filter(collection=collection, movie=title).exists()
            if media_type == "MOVIE"
            else CollectionItem.objects.filter(collection=collection, tv_show=title).exists()
        )
        if duplicate:
            return Response({"data": None, "error": {"code": "VALIDATION_ERROR", "message": "This title is already in the collection.", "details": {"tmdb_id": ["Duplicate collection item."]}}}, status=400)
        item = serializer.save()
        return success({"item": CollectionItemSerializer(item).data}, 201)


class CollectionItemDeleteView(APIView):
    permission_classes = [IsAuthenticated]

    @method_decorator(api_csrf_protect)
    def delete(self, request, collection_id, item_id):
        try:
            item = CollectionItem.objects.select_related("collection").get(id=item_id, collection_id=collection_id, collection__user=request.user)
        except CollectionItem.DoesNotExist:
            return not_found("Collection item was not found.")
        item.delete()
        return success({"removed": True})