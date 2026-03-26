ANNIVERSARY_KEYWORDS = [
    "생일",
    "birthday",
    "기념일",
    "결혼기념일",
    "돌",
    "졸업",
    "합격",
    "수료",
    "런칭",
    "출범",
    "첫 출근",
    "첫 월급",
    "100일",
    "백일",
    "anniversary",
]


def classify_source_type(event_text: str) -> str:
    text = (event_text or "").lower()

    for keyword in ANNIVERSARY_KEYWORDS:
        if keyword.lower() in text:
            return "ANNIVERSARY"

    return "EVENT"


def build_event_source_text(event: dict) -> str:
    title = (event.get("title") or event.get("summary") or "").strip()
    description = (event.get("description") or "").strip()

    if title and description:
        return f"{title} - {description}"
    if title:
        return title
    if description:
        return description
    return "오늘 일정"