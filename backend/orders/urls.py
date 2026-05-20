from django.urls import path
from . import views

urlpatterns = [
    # ── Client
    path('',                                        views.ClientOrderListCreateView.as_view(),    name='order-list-create'),
    path('<int:pk>/',                               views.ClientOrderDetailView.as_view(),         name='order-detail'),
    path('<int:order_id>/prescription/',            views.UploadPrescriptionView.as_view(),        name='upload-prescription'),

    # ── Pharmacist
    path('pharmacy/',                               views.PharmacistOrderListView.as_view(),       name='pharmacist-orders'),
    path('pharmacy/stats/',                         views.PharmacistOrderStatsView.as_view(),      name='pharmacist-stats'),
    path('pharmacy/<int:order_id>/',                views.PharmacistOrderDetailView.as_view(),     name='pharmacist-order-detail'),
    path('pharmacy/<int:order_id>/status/',         views.PharmacistOrderStatusView.as_view(),     name='pharmacist-order-status'),
    path('pharmacy/<int:order_id>/prescription/verify/', views.PharmacistPrescriptionVerifyView.as_view(), name='verify-prescription'),
]
