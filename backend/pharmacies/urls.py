from django.urls import path
from . import views

urlpatterns = [
    path('', views.PharmacyListView.as_view(), name='pharmacy-list'),
    path('<int:pk>/', views.PharmacyDetailView.as_view(), name='pharmacy-detail'),
    path('nearby/', views.NearbyPharmaciesView.as_view(), name='nearby'),
    path('register/', views.PharmacyRegisterView.as_view(), name='pharmacy-register'),
    path('dashboard/', views.PharmacyDashboardView.as_view(), name='pharmacy-dashboard'),
    path('stats/', views.StatsView.as_view(), name='stats'),
]
