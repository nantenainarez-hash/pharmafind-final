from django.urls import path
from . import views

urlpatterns = [
    # Dashboard
    path('dashboard/',                  views.AdminDashboardView.as_view(),     name='admin-dashboard'),

    # Utilisateurs
    path('users/',                      views.AdminUserListView.as_view(),       name='admin-users'),
    path('users/<int:pk>/',             views.AdminUserDetailView.as_view(),     name='admin-user-detail'),
    path('users/<int:pk>/toggle/',      views.AdminToggleUserView.as_view(),     name='admin-user-toggle'),

    # Pharmacies
    path('pharmacies/',                 views.AdminPharmacyListView.as_view(),   name='admin-pharmacies'),
    path('pharmacies/<int:pk>/',        views.AdminPharmacyDetailView.as_view(), name='admin-pharmacy-detail'),
    path('pharmacies/<int:pk>/verify/', views.AdminVerifyPharmacyView.as_view(), name='admin-pharmacy-verify'),

    # Médicaments
    path('medicines/',                  views.AdminMedicineListView.as_view(),   name='admin-medicines'),
    path('medicines/<int:pk>/',         views.AdminMedicineDetailView.as_view(), name='admin-medicine-detail'),

    # Commandes
    path('orders/',                     views.AdminOrderListView.as_view(),      name='admin-orders'),
    path('orders/<int:pk>/',            views.AdminOrderDetailView.as_view(),    name='admin-order-detail'),
]
