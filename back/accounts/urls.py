from django.urls import path
from dj_rest_auth.registration.views import RegisterView, VerifyEmailView
from . import views

urlpatterns = [
    # 인증
    path('auth/registrations', RegisterView.as_view()),
    path('auth/email-verifications', VerifyEmailView.as_view()),
    path('auth/tokens', views.TokenView.as_view()),
    path('auth/password-resets', views.PasswordResetView.as_view()),
    path('auth/oauth/<str:provider>', views.OAuthLoginView.as_view()),
    path('auth/oauth/<str:provider>/callback', views.OAuthCallbackView.as_view()),
    # 유저
    path('users/me', views.UserMeView.as_view()),
    path('users', views.UserSearchView.as_view()),
    # 친구
    path('users/friends', views.FriendListView.as_view()),
    path('users/friends/requests', views.FriendRequestView.as_view()),
    path('users/friends/requests/<uuid:pk>', views.FriendRequestRespondView.as_view()),
]
