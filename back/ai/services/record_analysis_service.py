from __future__ import annotations

from typing import Any

from ai.models import RecordAIAnalysis
from ai.services.inference_client import post_json, InferenceClientError


EMOTION_LABELS = {
    "JOY",
    "WARMTH",
    "SADNESS",
    "REGRET",
    "ANXIETY",
    "CALM",
    "UNKNOWN",
}

PEOPLE_STOPWORDS = {"나", "우리", "사람", "사람들", "누군가", "모두", "다들"}
PLACE_STOPWORDS = {"여기", "저기", "어딘가", "밖"}


def build_record_analysis_prompt(content_text: str) -> str:
    return f"""
당신은 한국어 일기/기록 분석 도우미입니다.
주어진 기록 본문을 읽고 아래 JSON 형식으로만 답하세요.
설명, 주석, 마크다운, 코드블록 없이 순수 JSON만 출력하세요.

규칙:
1. primary_emotion은 반드시 아래 중 하나만 선택:
JOY, WARMTH, SADNESS, REGRET, ANXIETY, CALM, UNKNOWN
2. emotion_score는 -1.0 ~ 1.0 사이 숫자
3. keywords는 기록의 핵심 주제 키워드 최대 3개
4. people은 언급된 인물 최대 3개
5. places는 언급된 장소 최대 3개
6. '나', '우리', '사람들', '모두', '여기', '저기' 같은 일반 표현은 제외
7. JSON 외 텍스트는 절대 출력하지 말 것

출력 형식:
{{
  "primary_emotion": "JOY",
  "emotion_score": 0.0,
  "keywords": [],
  "people": [],
  "places": []
}}

기록 본문:
{content_text}
""".strip()


def call_record_analysis_llm(content_text: str) -> dict[str, Any]:
    """
    외부 inference 서버 호출.
    실패 시 fallback 반환.
    """
    fallback = {
        "primary_emotion": "UNKNOWN",
        "emotion_score": 0.0,
        "keywords": [],
        "people": [],
        "places": [],
    }

    cleaned_text = (content_text or "").strip()
    if not cleaned_text:
        return fallback

    try:
        result = post_json(
            "/analyze-record",
            {
                "content": cleaned_text,
            },
        )
        return result or fallback
    except InferenceClientError:
        return fallback


def normalize_analysis_result(result: dict[str, Any]) -> dict[str, Any]:
    primary_emotion = result.get("primary_emotion") or "UNKNOWN"
    if primary_emotion not in EMOTION_LABELS:
        primary_emotion = "UNKNOWN"

    emotion_score = result.get("emotion_score", 0.0)
    try:
        emotion_score = float(emotion_score)
    except (TypeError, ValueError):
        emotion_score = 0.0
    emotion_score = max(-1.0, min(1.0, emotion_score))

    keywords = _normalize_string_list(result.get("keywords"), limit=3)
    people = _normalize_string_list(result.get("people"), limit=3)
    places = _normalize_string_list(result.get("places"), limit=3)

    people = [item for item in people if item not in PEOPLE_STOPWORDS]
    places = [item for item in places if item not in PLACE_STOPWORDS]

    return {
        "primary_emotion": primary_emotion,
        "emotion_score": emotion_score,
        "keywords": keywords,
        "people": people,
        "places": places,
    }


def save_record_analysis(content, analysis_result: dict[str, Any]) -> RecordAIAnalysis:
    normalized = normalize_analysis_result(analysis_result)

    obj, _ = RecordAIAnalysis.objects.update_or_create(
        content=content,
        defaults={
            "sentiment_score": normalized["emotion_score"],
            "primary_emotion": normalized["primary_emotion"],
            "keywords": normalized["keywords"],
            "detected_info": {
                "people": normalized["people"],
                "places": normalized["places"],
            },
        },
    )
    return obj


def analyze_and_save_record(content) -> RecordAIAnalysis:
    content_text = (getattr(content, "body_md", "") or "").strip()
    result = call_record_analysis_llm(content_text)
    return save_record_analysis(content, result)


def get_or_create_record_analysis(content) -> RecordAIAnalysis:
    try:
        return content.ai_analysis
    except RecordAIAnalysis.DoesNotExist:
        return analyze_and_save_record(content)


def _normalize_string_list(value: Any, limit: int = 3) -> list[str]:
    if not isinstance(value, list):
        return []

    cleaned: list[str] = []
    seen: set[str] = set()

    for item in value:
        if not isinstance(item, str):
            continue
        text = item.strip()
        if not text:
            continue
        if text in seen:
            continue
        seen.add(text)
        cleaned.append(text)
        if len(cleaned) >= limit:
            break

    return cleaned