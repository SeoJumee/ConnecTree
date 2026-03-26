from django.urls import path
from .views import (
    TrainVoiceView,
    MyVoiceModelView,
    AvailableVoiceModelsView,
    TTSView,
    VoicePermissionView,
)

urlpatterns = [
    path('voices/train/', TrainVoiceView.as_view(), name='voice-train'),
    path('voices/my-model/', MyVoiceModelView.as_view(), name='voice-my-model'),
    path('voices/available-models/', AvailableVoiceModelsView.as_view(), name='voice-available-models'),
    path('voices/tts/', TTSView.as_view(), name='voice-tts'),
    path('voices/my-model/permissions/', VoicePermissionView.as_view(), name='voice-permission'),
    path('voices/my-model/permissions/<uuid:user_id>/', VoicePermissionView.as_view(), name='voice-permission-revoke'),
]
