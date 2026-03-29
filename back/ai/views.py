from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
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
