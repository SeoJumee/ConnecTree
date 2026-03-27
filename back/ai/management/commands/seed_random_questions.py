from django.core.management.base import BaseCommand
from ai.models import RandomQuestion


QUESTIONS = [
    ("DAILY", "오늘 하루를 지나고 나서 가장 먼저 떠오르는 건 무엇인가요?"),
    ("DAILY", "오늘은 어떤 분위기의 하루였다고 적고 싶나요?"),
    ("DAILY", "오늘을 한마디로 남긴다면 어떤 말이 어울릴까요?"),
    ("DAILY", "오늘 있었던 일 중 괜히 다시 떠오르는 게 있나요?"),
    ("DAILY", "오늘은 유난히 길게 느껴졌나요, 아니면 금방 지나갔나요?"),
    ("DAILY", "오늘 하루를 돌아보면 어떤 장면부터 생각나나요?"),
    ("DAILY", "오늘은 평소와 비슷한 하루였나요, 조금 달랐나요?"),
    ("DAILY", "지금 돌아보면 오늘은 어떤 색의 하루처럼 느껴지나요?"),

    ("EMOTION", "지금 가장 크게 남아 있는 기분은 무엇인가요?"),
    ("EMOTION", "오늘 마음이 잠깐이라도 움직였던 순간이 있었나요?"),
    ("EMOTION", "오늘 괜히 오래 남은 감정이 있다면 어떤 건가요?"),
    ("EMOTION", "생각보다 더 크게 느껴졌던 감정이 있었나요?"),
    ("EMOTION", "오늘 마음이 조금 편해졌던 때가 있었나요?"),
    ("EMOTION", "오늘 스스로도 의외였던 감정이 있었나요?"),
    ("EMOTION", "지금 떠올려보면 어떤 기분이 제일 진하게 남아 있나요?"),
    ("EMOTION", "오늘 하루 속에서 마음이 달라졌던 순간이 있었나요?"),

    ("RELATION", "오늘 누군가와 나눈 말 중 자꾸 떠오르는 게 있나요?"),
    ("RELATION", "오늘 함께한 사람 덕분에 다르게 느껴진 순간이 있었나요?"),
    ("RELATION", "오늘 들었던 말 중 괜히 오래 남은 말이 있나요?"),
    ("RELATION", "오늘 누군가의 반응이 인상적으로 느껴졌던 순간이 있었나요?"),
    ("RELATION", "오늘 사람들과 함께 있으면서 느낀 분위기는 어땠나요?"),
    ("RELATION", "오늘 혼자보다 누군가와 있어서 더 크게 느껴진 일이 있었나요?"),
    ("RELATION", "오늘 나를 조금 웃게 만든 사람이 있었나요?"),
    ("RELATION", "오늘 대화 중에서 기록해두고 싶은 한마디가 있나요?"),

    ("SCENE", "오늘 자꾸 떠오르는 장면이나 풍경이 있나요?"),
    ("SCENE", "오늘 눈에 오래 남은 순간은 어떤 모습이었나요?"),
    ("SCENE", "오늘 스쳐 지나갔는데 이상하게 기억나는 장면이 있나요?"),
    ("SCENE", "오늘 가장 또렷하게 기억나는 분위기는 어땠나요?"),
    ("SCENE", "오늘 유난히 시선이 머물렀던 순간이 있었나요?"),
    ("SCENE", "오늘 사진처럼 남아 있는 장면이 있다면 무엇인가요?"),
    ("SCENE", "오늘의 공기나 빛이 특별하게 느껴졌던 때가 있었나요?"),
    ("SCENE", "오늘 다시 떠올리면 가장 선명한 순간은 언제인가요?"),

    ("REFLECTION", "오늘을 지나며 스스로에게 남기고 싶은 말이 있나요?"),
    ("REFLECTION", "오늘 일을 겪고 나서 든 생각이 있다면 무엇인가요?"),
    ("REFLECTION", "오늘은 어떤 의미로 남을 것 같나요?"),
    ("REFLECTION", "오늘 지나온 시간을 돌아보며 어떤 생각이 드나요?"),
    ("REFLECTION", "오늘 나 자신이 조금 다르게 느껴진 순간이 있었나요?"),
    ("REFLECTION", "오늘을 기록으로 남긴다면 무엇을 꼭 적고 싶나요?"),
    ("REFLECTION", "오늘 하루가 나에게 남긴 건 무엇일까요?"),
    ("REFLECTION", "오늘을 지나며 새삼 느낀 게 있나요?"),

    ("SMALL_TALK", "오늘은 어떤 이야기를 꺼내고 싶은 날인가요?"),
    ("SMALL_TALK", "오늘 기록을 시작한다면 어떤 순간부터 적고 싶나요?"),
    ("SMALL_TALK", "오늘은 가볍게라도 남겨두고 싶은 일이 있었나요?"),
    ("SMALL_TALK", "오늘 하루에서 그냥 지나치기 아쉬운 순간이 있었나요?"),
    ("SMALL_TALK", "오늘을 조금 붙잡아두고 싶게 만든 일이 있나요?"),
    ("SMALL_TALK", "지금 가장 먼저 적고 싶은 건 무엇인가요?"),
    ("SMALL_TALK", "오늘은 어떤 기분으로 이 기록을 시작하게 됐나요?"),
    ("SMALL_TALK", "오늘을 돌아보니 그냥 넘기기엔 아까운 장면이 있었나요?"),
    ("SMALL_TALK", "오늘 마음 한쪽에 남아 있는 이야기가 있나요?"),
    ("SMALL_TALK", "오늘 기록으로 남기고 싶은 조각이 하나 있다면 무엇인가요?"),
]


class Command(BaseCommand):
    help = "Seed random questions"

    def handle(self, *args, **options):
        created_count = 0

        for category, question_text in QUESTIONS:
            _, created = RandomQuestion.objects.get_or_create(
                question_text=question_text,
                defaults={
                    "category": category,
                    "tone": "SOFT",
                    "is_active": True,
                    "priority": 1,
                },
            )
            if created:
                created_count += 1

        self.stdout.write(
            self.style.SUCCESS(f"Seed completed. Created {created_count} questions.")
        )