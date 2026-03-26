from __future__ import annotations
from ai.services.inference_client import post_json
from ai.services.source_text_utils import build_event_source_text, classify_source_type

def select_representative_event(events: list[dict]) -> dict | None:
    if not events:
        return None
    return events[0]


def generate_event_questions(event):
    source_text = build_event_source_text(event)
    source_type = classify_source_type(source_text)

    payload = {
        "source_type": source_type,
        "source_text": source_text,
    }

    result = post_json("/generate-questions", payload)
    return result["questions"]