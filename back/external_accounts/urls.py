from django.urls import path
from . import views

urlpatterns = [
    path('google/auth-url', views.GoogleAuthURLView.as_view()),
    path('google/callback', views.GoogleCallbackView.as_view()),
    path('google/disconnect', views.GoogleDisconnectView.as_view()),
    path('google/calendar/sync', views.GoogleCalendarSyncView.as_view()),
    path('google/photos/sync', views.GooglePhotosSyncView.as_view()),
]
