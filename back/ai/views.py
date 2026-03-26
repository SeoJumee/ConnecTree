import secrets

from django.shortcuts import redirect
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rest_framework.generics import get_object_or_404

from ai.models import AIWritingSession
from ai.serializers import (
    AIWritingSessionResponseSerializer,
    AIOpeningGenerateRequestSerializer,
    AIOpeningGenerateResponseSerializer,
    MonthlyAIReportResponseSerializer,
)
from ai.services.ai_writing_service import (
    create_ai_writing_session,
    save_answers_and_generate_opening,
)
from ai.services.monthly_report_service import get_or_create_monthly_report
from ai.services.monthly_report_presenter import serialize_monthly_report
from ai.services.google_calendar_service import (
    build_google_calendar_authorize_url,
    exchange_code_for_google_tokens,
    save_google_calendar_account,
)
from ai.services.nft_summary_service import fill_value_token_ai_summary
from contents.models import ValueToken

class AIWritingSessionCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        session, questions = create_ai_writing_session(request.user)
        serializer = AIWritingSessionResponseSerializer(session)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AIOpeningGenerateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, session_id):
        session = get_object_or_404(
            AIWritingSession,
            id=session_id,
            user=request.user,
        )

        serializer = AIOpeningGenerateRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        updated_session = save_answers_and_generate_opening(
            session_id=session.id,
            answers=serializer.validated_data["answers"],
        )

        response_serializer = AIOpeningGenerateResponseSerializer(updated_session)
        return Response(response_serializer.data, status=status.HTTP_200_OK)


class MonthlyAIReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        report = get_or_create_monthly_report(request.user)
        data = serialize_monthly_report(report)
        serializer = MonthlyAIReportResponseSerializer(data)
        return Response(serializer.data)


class GoogleCalendarConnectStartView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        state = secrets.token_urlsafe(32)
        request.session["google_calendar_oauth_state"] = state
        request.session["google_calendar_oauth_user_id"] = str(request.user.id)
        url = build_google_calendar_authorize_url(state)
        return redirect(url)


class GoogleCalendarConnectCallbackView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        from django.contrib.auth import get_user_model

        code = request.query_params.get("code")
        state = request.query_params.get("state")
        saved_state = request.session.get("google_calendar_oauth_state")
        user_id = request.session.get("google_calendar_oauth_user_id")

        if not code:
            return Response({"detail": "Authorization code is missing."}, status=400)

        if not state or state != saved_state:
            return Response({"detail": "Invalid OAuth state."}, status=400)

        if not user_id:
            return Response({"detail": "OAuth session is missing."}, status=400)

        User = get_user_model()
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"detail": "User not found."}, status=404)

        token_data = exchange_code_for_google_tokens(code)
        save_google_calendar_account(user, token_data)

        request.session.pop("google_calendar_oauth_state", None)
        request.session.pop("google_calendar_oauth_user_id", None)

        return Response({"detail": "Google Calendar connected successfully."}, status=200)


class NFTSummaryGenerateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, value_token_id):
        value_token = get_object_or_404(
            ValueToken,
            id=value_token_id,
            vault__members__user=request.user,
        )

        summary = fill_value_token_ai_summary(value_token)

        return Response(
            {
                "value_token_id": str(value_token.id),
                "summary": summary,
            },
            status=status.HTTP_200_OK,
        )