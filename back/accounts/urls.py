from django.urls import path
from dj_rest_auth.registration.views import RegisterView
from . import views

urlpatterns = [
    # 인증
    path('auth/registrations/', RegisterView.as_view()),
    path('auth/tokens/', views.TokenView.as_view()),
    path('auth/password-resets/', views.PasswordResetView.as_view()),
    path('auth/password-resets/verify/', views.PasswordResetVerifyView.as_view()),
    path('auth/oauth/<str:provider>/', views.OAuthLoginView.as_view()),
    path('auth/oauth/<str:provider>/callback/', views.OAuthCallbackView.as_view()),
    path('auth/check-username/', views.CheckUsernameView.as_view()),
    # 유저
    path('users/me/', views.UserMeView.as_view()),
    path('users/me/wallet/', views.UserWalletView.as_view(), name='user-wallet'),
    path('users/', views.UserSearchView.as_view()),
    
]
