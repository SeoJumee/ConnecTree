from __future__ import annotations

from collections import Counter
from datetime import date, timedelta

from ai.models import MonthlyAIReport
from ai.services.record_analysis_service import get_or_create_record_analysis
from ai.services.inference_client import post_json, InferenceClientError
from contents.models import Content


PEOPLE_STOPWORDS = {"나", "우리", "사람", "사람들", "누군가", "모두", "다들"}


def get_previous_month_range(today: date | None = None) -> tuple[date, date, date]:
    today = today or date.today()
    first_day_this_month = today.replace(day=1)
    last_day_prev_month = first_day_this_month - timedelta(days=1)
    first_day_prev_month = last_day_prev_month.replace(day=1)

    target_month = first_day_prev_month
    return first_day_prev_month, last_day_prev_month, target_month


def get_month_range_from_target_month(target_month: date) -> tuple[date, date]:
    month_start = target_month

    if month_start.month == 12:
        next_month = month_start.replace(year=month_start.year + 1, month=1, day=1)
    else:
        next_month = month_start.replace(month=month_start.month + 1, day=1)

    return month_start, next_month


def collect_monthly_records(user, target_month: date):
    month_start, next_month = get_month_range_from_target_month(target_month)

    queryset = Content.objects.filter(
        author=user,
        created_at__date__gte=month_start,
        created_at__date__lt=next_month,
    ).order_by("-created_at")

    return list(queryset)


def calculate_dominant_emotion(analyses) -> str | None:
    emotions = [
        analysis.primary_emotion
        for analysis in analyses
        if analysis.primary_emotion and analysis.primary_emotion != "UNKNOWN"
    ]

    if not emotions:
        return None

    return Counter(emotions).most_common(1)[0][0]


def calculate_dominant_topic(analyses) -> str | None:
    keywords = []

    for analysis in analyses:
        keywords.extend(analysis.keywords or [])

    if not keywords:
        return None

    return Counter(keywords).most_common(1)[0][0]


def calculate_key_person(analyses) -> str | None:
    people = []

    for analysis in analyses:
        detected_info = analysis.detected_info or {}
        values = detected_info.get("people", []) or []

        for person in values:
            if person and person not in PEOPLE_STOPWORDS:
                people.append(person)

    if not people:
        return None

    return Counter(people).most_common(1)[0][0]


def select_highlight_content(record_analysis_pairs):
    if not record_analysis_pairs:
        return None

    scored = []

    for record, analysis in record_analysis_pairs:
        content_text = (getattr(record, "body_md", "") or "")

        length_score = min(len(content_text) / 300.0, 1.0)
        emotion_score = abs(analysis.sentiment_score or 0.0)
        keyword_score = min(len(analysis.keywords or []), 3) * 0.2

        detected_info = analysis.detected_info or {}
        people_score = 0.2 if detected_info.get("people") else 0.0

        total_score = (length_score * 1.5) + emotion_score + keyword_score + people_score
        scored.append((total_score, record))

    scored.sort(key=lambda item: item[0], reverse=True)
    return scored[0][1]


def generate_monthly_ai_fields(record_texts: list[str]) -> dict:
    fallback_result = {
        "dominant_emotion": "WARMTH",
        "dominant_topic": "일상",
        "key_person": "팀원들",
        "highlight_text": "이번 달은 조용하지만 꾸준히 기록을 이어간 시간이었다.",
    }

    cleaned_records = [
        (text or "").strip()
        for text in record_texts
        if (text or "").strip()
    ]

    if not cleaned_records:
        return fallback_result

    try:
        result = post_json(
            "/generate-monthly-report",
            {
                "records": cleaned_records,
            },
        )

        return {
            "dominant_emotion": (result.get("dominant_emotion") or fallback_result["dominant_emotion"]).strip(),
            "dominant_topic": (result.get("dominant_topic") or fallback_result["dominant_topic"]).strip(),
            "key_person": (result.get("key_person") or fallback_result["key_person"]).strip(),
            "highlight_text": (result.get("highlight_text") or fallback_result["highlight_text"]).strip(),
        }

    except InferenceClientError:
        return fallback_result


def build_monthly_report(user, target_month: date) -> MonthlyAIReport:
    records = collect_monthly_records(user, target_month)

    analyses = []
    record_analysis_pairs = []

    for record in records:
        analysis = get_or_create_record_analysis(record)
        analyses.append(analysis)
        record_analysis_pairs.append((record, analysis))

    dominant_emotion = calculate_dominant_emotion(analyses)
    dominant_topic = calculate_dominant_topic(analyses)
    key_person = calculate_key_person(analyses)
    highlight_content = select_highlight_content(record_analysis_pairs)

    # 기록 본문 리스트 추출
    record_texts = [
        (getattr(record, "body_md", "") or "").strip()
        for record in records
        if (getattr(record, "body_md", "") or "").strip()
    ]

    # 외부 AI 결과 시도
    ai_result = generate_monthly_ai_fields(record_texts)

    # 기존 집계값이 있으면 우선 유지, 없을 때만 AI로 보완
    if not dominant_emotion:
        dominant_emotion = ai_result["dominant_emotion"]

    if not dominant_topic:
        dominant_topic = ai_result["dominant_topic"]

    if not key_person:
        key_person = ai_result["key_person"]

    report, _ = MonthlyAIReport.objects.update_or_create(
        user=user,
        year_month=target_month,
        defaults={
            "total_records": len(records),
            "dominant_emotion": dominant_emotion,
            "dominant_topic": dominant_topic,
            "key_person": key_person,
            "highlight_content": highlight_content,
        },
    )

    return report


def get_or_create_monthly_report(user, target_month: date | None = None) -> MonthlyAIReport:
    if target_month is None:
        _, _, target_month = get_previous_month_range()

    existing = MonthlyAIReport.objects.filter(
        user=user,
        year_month=target_month,
    ).first()

    if existing:
        return existing

    return build_monthly_report(user, target_month)