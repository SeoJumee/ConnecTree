from django.urls import path
from ai.views import (
    AIWritingSessionCreateView,
    AIOpeningGenerateView,
    MonthlyAIReportView,
    NFTSummaryGenerateView,
)


urlpatterns = [
    path("ai/sessions/", AIWritingSessionCreateView.as_view(), name="ai-writing-session-create"),
    path("ai/sessions/<uuid:session_id>/generate-opening/", AIOpeningGenerateView.as_view(), name="ai-opening-generate"),
    path("ai/reports/monthly/", MonthlyAIReportView.as_view(), name="monthly-ai-report"),
    path("ai/nft-summary/<uuid:value_token_id>/", NFTSummaryGenerateView.as_view(), name="nft-summary-generate"),
]