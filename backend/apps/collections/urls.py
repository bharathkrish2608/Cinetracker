from django.urls import path

from .views import (
    CollectionDetailView,
    CollectionItemDeleteView,
    CollectionItemListCreateView,
    CollectionListCreateView,
)

urlpatterns = [
    path("", CollectionListCreateView.as_view(), name="collection-list-create"),
    path("<int:collection_id>/", CollectionDetailView.as_view(), name="collection-detail"),
    path("<int:collection_id>/items/", CollectionItemListCreateView.as_view(), name="collection-items"),
    path("<int:collection_id>/items/<int:item_id>/", CollectionItemDeleteView.as_view(), name="collection-item-delete"),
]
