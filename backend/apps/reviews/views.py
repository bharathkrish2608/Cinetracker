from django.utils.decorators import method_decorator
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.api.csrf import api_csrf_protect

from .models import TitleReview
from .serializers import TitleReviewSerializer


def success(data, status_code=200):
    return Response({"data": data, "error": None}, status=status_code)


def not_found(message):
    return Response(
        {"data": None, "error": {"code": "NOT_FOUND", "message": message, "details": None}},
        status=404,
    )


class ReviewListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        reviews = TitleReview.objects.filter(user=request.user).select_related("movie", "tv_show")
        media_type = request.query_params.get("media_type")
        tmdb_id = request.query_params.get("tmdb_id")
        if media_type:
            reviews = reviews.filter(media_type=media_type.upper())
        if tmdb_id and tmdb_id.isdigit():
            reviews = reviews.filter(movie__tmdb_id=int(tmdb_id)) | reviews.filter(tv_show__tmdb_id=int(tmdb_id))
        return success({"count": reviews.count(), "results": TitleReviewSerializer(reviews, many=True).data})

    @method_decorator(api_csrf_protect)
    def post(self, request):
        serializer = TitleReviewSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        review = serializer.save()
        return success({"review": TitleReviewSerializer(review).data}, 201)


class ReviewDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, review_id):
        return TitleReview.objects.select_related("movie", "tv_show").get(id=review_id, user=request.user)

    def get(self, request, review_id):
        try:
            review = self.get_object(request, review_id)
        except TitleReview.DoesNotExist:
            return not_found("Review was not found.")
        return success({"review": TitleReviewSerializer(review).data})

    @method_decorator(api_csrf_protect)
    def patch(self, request, review_id):
        try:
            review = self.get_object(request, review_id)
        except TitleReview.DoesNotExist:
            return not_found("Review was not found.")
        serializer = TitleReviewSerializer(review, data=request.data, partial=True, context={"request": request})
        serializer.is_valid(raise_exception=True)
        review = serializer.save()
        return success({"review": TitleReviewSerializer(review).data})

    @method_decorator(api_csrf_protect)
    def delete(self, request, review_id):
        try:
            review = self.get_object(request, review_id)
        except TitleReview.DoesNotExist:
            return not_found("Review was not found.")
        review.delete()
        return success({"removed": True})