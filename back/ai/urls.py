from django.urls import path
from ai.views import (
    AIWritingSessionCreateView,
    AIOpeningGenerateView,
    MonthlyAIReportView,
    GoogleCalendarConnectStartView,
    GoogleCalendarConnectCallbackView,
    NFTSummaryGenerateView,
)


urlpatterns = [
    path("sessions/", AIWritingSessionCreateView.as_view(), name="ai-writing-session-create"),
    path("sessions/<uuid:session_id>/generate-opening/", AIOpeningGenerateView.as_view(), name="ai-opening-generate"),
    path("reports/monthly/", MonthlyAIReportView.as_view(), name="monthly-ai-report"),
    path("auth/oauth/google/connect/", GoogleCalendarConnectStartView.as_view()),
    path("auth/oauth/google/callback/", GoogleCalendarConnectCallbackView.as_view()),
    path("nft-summary/<uuid:value_token_id>/", NFTSummaryGenerateView.as_view(), name="nft-summary-generate"),
]