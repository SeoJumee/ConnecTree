from django.db import transaction
from django.shortcuts import get_object_or_404

from ai.models import AIQuestion, AIWritingSession
from ai.services.event_question_service import (
    generate_event_questions,
    select_representative_event,
)
from ai.services.google_calendar_service import get_today_google_calendar_events
from ai.services.opening_generation_service import generate_opening
from ai.services.random_question_service import select_random_questions
from ai.services.source_text_utils import build_event_source_text, classify_source_type


@transaction.atomic
def create_ai_writing_session(user):
    """
    우선순위
    1. 오늘 일정 있으면 EVENT / ANNIVERSARY 자동 분류
    2. 없으면 RANDOM
    """
    try:
        events = get_today_google_calendar_events(user)
    except Exception:
        events = []

    representative_event = select_representative_event(events)

    if representative_event:
        source_text = build_event_source_text(representative_event)
        source_type = classify_source_type(source_text)

        session = AIWritingSession.objects.create(
            user=user,
            source_type=source_type,
            source_text=source_text,
        )

        questions = generate_event_questions(representative_event)

        created_questions = []
        for idx, question_text in enumerate(questions, start=1):
            ai_question = AIQuestion.objects.create(
                session=session,
                question_order=idx,
                question_text=question_text,
                status="GENERATED",
            )
            created_questions.append(ai_question)

        return session, created_questions

    return create_random_ai_writing_session(user)


@transaction.atomic
def create_random_ai_writing_session(user):
    session = AIWritingSession.objects.create(
        user=user,
        source_type="RANDOM",
        source_text="오늘 하루",
    )

    selected_questions = select_random_questions()

    created_questions = []
    for idx, question in enumerate(selected_questions, start=1):
        ai_question = AIQuestion.objects.create(
            session=session,
            question_order=idx,
            question_text=question.question_text,
            status="GENERATED",
        )
        created_questions.append(ai_question)

    return session, created_questions


@transaction.atomic
def save_answers_and_generate_opening(session_id, answers):
    session = get_object_or_404(AIWritingSession, id=session_id)

    answer_map = {item["order"]: item["answer"] for item in answers}

    questions = list(session.questions.all().order_by("question_order"))

    for question in questions:
        if question.question_order in answer_map:
            question.answer_text = answer_map[question.question_order]
            question.status = "ANSWERED"
            question.save(update_fields=["answer_text", "status", "updated_at"])

    refreshed_questions = list(session.questions.all().order_by("question_order"))

    qa_pairs = [
        {
            "question_order": q.question_order,
            "question_text": q.question_text,
            "answer_text": q.answer_text,
        }
        for q in refreshed_questions
    ]

    opening_sentence = generate_opening(session, qa_pairs)

    session.generated_opening_sentence = opening_sentence
    session.save(update_fields=["generated_opening_sentence", "updated_at"])

    return session