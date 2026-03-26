import re

from ai.services.inference_client import post_json, InferenceClientError


def _extract_event_source_text(qa_pairs) -> str:
    if not qa_pairs:
        return ""

    patterns = [
        r"오늘 '(.+?)' 일정은 어땠나요\?",
        r"'(.+?)'에서 가장 기억에 남는 순간이나 대화가 있었나요\?",
        r"오늘 '(.+?)' 일정이 끝난 뒤 어떤 기분이 남았나요\?",
    ]

    for qa in qa_pairs:
        question_text = (qa.get("question_text") or "").strip()
        for pattern in patterns:
            match = re.search(pattern, question_text)
            if match:
                return match.group(1).strip()

    return ""


def generate_fallback_opening(qa_pairs):
    answers = [
        (item.get("answer_text") or "").strip()
        for item in qa_pairs
        if (item.get("answer_text") or "").strip()
    ]

    if answers:
        return "선명하게 남아 있는 순간이 있어서 오늘을 조금 더 적어보고 싶어졌다."

    return "오늘은 이상하게 마음이 오래 남는 하루였다."


def generate_opening(session, qa_pairs):
    try:
        return generate_opening_with_model(session, qa_pairs)
    except Exception as e:
        print(f"[AI opening fallback] model inference failed: {e}")
        return generate_fallback_opening(qa_pairs)


def generate_opening_with_model(session, qa_pairs):
    questions = [
        (item.get("question_text") or "").strip()
        for item in qa_pairs
    ]
    answers = [
        (item.get("answer_text") or "").strip()
        for item in qa_pairs
    ]

    source_type = getattr(session, "source_type", "") or ""

    if source_type == "EVENT":
        source_text = getattr(session, "source_text", "") or _extract_event_source_text(qa_pairs)
    else:
        source_text = getattr(session, "source_text", "") or ""

    payload = {
        "source_type": source_type,
        "source_text": source_text,
        "questions": questions,
        "answers": answers,
    }

    try:
        result = post_json("/generate-opening", payload)
    except InferenceClientError as e:
        raise ValueError(f"Opening inference request failed: {e}") from e

    opening_sentence = (result.get("opening_sentence") or "").strip()

    if not opening_sentence:
        raise ValueError("opening_sentence is missing in inference output.")

    return opening_sentence