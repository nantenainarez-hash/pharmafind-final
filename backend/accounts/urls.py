from django.urls import path
from . import views

urlpatterns = [
    path('login/',            views.login_view,               name='login'),
    path('register/',         views.register_view,            name='register'),
    path('logout/',           views.logout_view,              name='logout'),
    path('me/',               views.me_view,                  name='me'),

    # Google OAuth2
    path('google/',           views.GoogleLoginRedirectView.as_view(), name='google-login'),
    path('google/callback/',  views.GoogleCallbackView.as_view(),      name='google-callback'),
]
