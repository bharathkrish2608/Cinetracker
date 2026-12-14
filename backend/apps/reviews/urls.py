from django.urls import path

from .views import ReviewDetailView, ReviewListCreateView

urlpatterns = [
    path("", ReviewListCreateView.as_view(), name="review-list-create"),
    path("<int:review_id>/", ReviewDetailView.as_view(), name="review-detail"),
]
