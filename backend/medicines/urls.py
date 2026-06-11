from django.urls import path
from . import views

urlpatterns = [
    # ── Public ───────────────────────────────────────────
    path('',                                     views.MedicineListView.as_view(),        name='medicine-list'),
    path('<int:pk>/',                            views.MedicineDetailView.as_view(),      name='medicine-detail'),
    path('autocomplete/',                        views.AutocompleteView.as_view(),        name='autocomplete'),
    path('search/',                              views.SearchView.as_view(),              name='search'),

    # Pharmacies qui ont ce médicament
    path('<int:pk>/pharmacies/',                 views.MedicinePharmaciesView.as_view(),  name='medicine-pharmacies'),

    # Stock d'une pharmacie spécifique (public)
    path('pharmacies/<int:pharmacy_id>/stock/',  views.PharmacyStockView.as_view(),      name='pharmacy-stock'),

    # ── Pharmacien (authentifié) ──────────────────────────
    path('stock/',                               views.MyStockListView.as_view(),         name='my-stock-list'),
    path('stock/<int:pk>/',                      views.MyStockDetailView.as_view(),       name='my-stock-detail'),

    # ── Admin (création de médicaments) ───────────────────
    # ⚠️ POST sur /api/medicines/admin/ pour créer un médicament
    path('admin/create/',                        views.MedicineAdminCreateView.as_view(), name='medicine-admin-create'),
    path('admin/<int:pk>/',                      views.MedicineAdminUpdateView.as_view(), name='medicine-admin-update'),
]