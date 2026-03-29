from django.urls import path

from .views import (
    AvailableVoiceProfilesView,
    MyVoiceProfileView,
    TTSView,
    TrainVoiceView,
    VoicePermissionView,
)

urlpatterns = [
    path("voices/train/", TrainVoiceView.as_view(), name="voice-train"),
    path("voices/my-model/", MyVoiceProfileView.as_view(), name="voice-my-profile"),
    path(
        "voices/available-models/",
        AvailableVoiceProfilesView.as_view(),
        name="voice-available-profiles",
    ),
    path("voices/tts/", TTSView.as_view(), name="voice-tts"),
    path("voices/my-model/permissions/", VoicePermissionView.as_view(), name="voice-permission"),
    path(
        "voices/my-model/permissions/<uuid:user_id>/",
        VoicePermissionView.as_view(),
        name="voice-permission-revoke",
    ),
]
