from django.urls import path
from . import views

urlpatterns = [
    path('', views.PharmacyListView.as_view(), name='pharmacy-list'),
    path('nearby/', views.PharmacyNearbyView.as_view(), name='nearby'),
    path('stats/', views.PharmacyStatsView.as_view(), name='stats'),
    path('register/', views.PharmacyRegisterView.as_view(), name='pharmacy-register'),
    path('dashboard/', views.PharmacyDashboardView.as_view(), name='dashboard'),
    path('<int:pk>/', views.PharmacyDetailView.as_view(), name='pharmacy-detail'),
]
