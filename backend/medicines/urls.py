from django.urls import path
from . import views

urlpatterns = [
    path('', views.MedicineListView.as_view(), name='medicine-list'),
    path('<int:pk>/', views.MedicineDetailView.as_view(), name='medicine-detail'),
    path('autocomplete/', views.AutocompleteView.as_view(), name='autocomplete'),
    path('search/', views.SearchView.as_view(), name='search'),
    path('stock/', views.StockListView.as_view(), name='stock-list'),
    path('stock/<int:pk>/', views.StockDetailView.as_view(), name='stock-detail'),
    path('pharmacies/<int:pharmacy_id>/stock/', views.StockListView.as_view(), name='pharmacy-stock'),
]
