from rest_framework import serializers
from ai.models import AIQuestion, AIWritingSession


class AIQuestionSerializer(serializers.ModelSerializer):
    order = serializers.IntegerField(source="question_order")
    text = serializers.CharField(source="question_text")

    class Meta:
        model = AIQuestion
        fields = ["id", "order", "text", "answer_text", "status"]


class AIWritingSessionResponseSerializer(serializers.ModelSerializer):
    session_id = serializers.UUIDField(source="id")
    questions = AIQuestionSerializer(many=True, read_only=True)

    class Meta:
        model = AIWritingSession
        fields = ["session_id", "source_type", "questions"]


class AIAnswerItemSerializer(serializers.Serializer):
    order = serializers.IntegerField(min_value=1)
    answer = serializers.CharField()


class AIOpeningGenerateRequestSerializer(serializers.Serializer):
    answers = AIAnswerItemSerializer(many=True)

    def validate_answers(self, value):
        if len(value) != 3:
            raise serializers.ValidationError("answers must contain exactly 3 items.")
        return value


class AIOpeningGenerateResponseSerializer(serializers.ModelSerializer):
    session_id = serializers.UUIDField(source="id")
    opening_sentence = serializers.CharField(source="generated_opening_sentence")

    class Meta:
        model = AIWritingSession
        fields = ["session_id", "opening_sentence"]


class MonthlyHighlightContentSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    preview = serializers.CharField()
    created_at = serializers.DateTimeField()


class MonthlyAIReportResponseSerializer(serializers.Serializer):
    year_month = serializers.DateField()
    total_records = serializers.IntegerField()
    dominant_emotion = serializers.CharField(allow_null=True)
    dominant_topic = serializers.CharField(allow_null=True)
    key_person = serializers.CharField(allow_null=True)
    highlight_content = MonthlyHighlightContentSerializer(allow_null=True)