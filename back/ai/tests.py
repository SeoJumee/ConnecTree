from unittest.mock import patch

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from ai.models import AIWritingSession, RandomQuestion
from accounts.models import SocialToken


class AIWritingSessionCreateViewTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="tester",
            email="tester@example.com",
            password="testpass123!",
            nickname="tester",
        )
        self.client.force_authenticate(self.user)
        self.url = "/api/v1/ai/sessions/"

    def test_regular_user_gets_random_questions_without_google_login(self):
        RandomQuestion.objects.create(
            category="DAILY",
            question_text="오늘 가장 기억에 남는 순간은 언제였나요?",
        )
        RandomQuestion.objects.create(
            category="EMOTION",
            question_text="오늘 가장 크게 느낀 감정은 무엇이었나요?",
        )
        RandomQuestion.objects.create(
            category="RELATION",
            question_text="오늘 누군가와 나눈 대화 중 남는 장면이 있나요?",
        )

        response = self.client.post(self.url, data={}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["source_type"], "RANDOM")
        self.assertEqual(len(response.data["questions"]), 3)
        self.assertEqual(AIWritingSession.objects.filter(user=self.user).count(), 1)

    @patch("ai.services.ai_writing_service.generate_event_questions")
    @patch("ai.services.ai_writing_service.get_today_google_calendar_events")
    def test_google_user_gets_event_questions_when_calendar_event_exists(
        self,
        mock_get_today_google_calendar_events,
        mock_generate_event_questions,
    ):
        SocialToken.objects.create(
            user=self.user,
            provider="google",
            access_token="token",
        )
        mock_get_today_google_calendar_events.return_value = [
            {
                "summary": "민지와 저녁 약속",
                "start": {"dateTime": "2026-03-29T18:00:00+09:00"},
                "end": {"dateTime": "2026-03-29T20:00:00+09:00"},
            }
        ]
        mock_generate_event_questions.return_value = [
            "오늘 이 약속을 기다리며 어떤 마음이 들었나요?",
            "약속에서 가장 기억에 남는 순간은 무엇이었나요?",
            "이 시간이 오늘 하루에 어떤 의미로 남았나요?",
        ]

        response = self.client.post(self.url, data={}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["source_type"], "EVENT")
        self.assertEqual(len(response.data["questions"]), 3)
        self.assertEqual(AIWritingSession.objects.filter(user=self.user).count(), 1)
