from __future__ import annotations


def select_representative_event(events: list[dict]) -> dict | None:
    if not events:
        return None
    return events[0]


def generate_event_questions(event: dict) -> list[str]:
    title = event.get("title") or "오늘 일정"
    location = event.get("location") or ""
    description = event.get("description") or ""

    q1 = f"오늘 '{title}' 일정은 어땠나요?"
    q2 = f"'{title}'에서 가장 기억에 남는 순간이나 대화가 있었나요?"

    if location:
        q3 = f"{location}에서 보낸 시간이 오늘 하루 분위기에 어떤 영향을 줬나요?"
    elif description:
        q3 = f"오늘 '{title}' 일정이 하루 전체에 어떤 의미로 남았나요?"
    else:
        q3 = f"오늘 '{title}' 일정이 끝난 뒤 어떤 기분이 남았나요?"

    return [q1, q2, q3]