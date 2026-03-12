import requests
from .client import get_valid_access_token, GoogleAuthError

CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3"


def get_calendar_events(external_account, time_min: str = None, time_max: str = None, max_results: int = 50) -> list:
    """
    Google Calendar 이벤트 목록 조회
    :param external_account: ExternalAccount 인스턴스
    :param time_min: RFC3339 형식 시작일시 (예: "2024-01-01T00:00:00Z")
    :param time_max: RFC3339 형식 종료일시
    :param max_results: 최대 결과 수
    :return: 이벤트 목록 (list of dict)
    """
    token = get_valid_access_token(external_account)
    params = {
        "maxResults": max_results,
        "singleEvents": True,
        "orderBy": "startTime",
    }
    if time_min:
        params["timeMin"] = time_min
    if time_max:
        params["timeMax"] = time_max

    resp = requests.get(
        f"{CALENDAR_API_BASE}/calendars/primary/events",
        headers={"Authorization": f"Bearer {token}"},
        params=params,
    )
    if not resp.ok:
        raise GoogleAuthError(f"Calendar API error: {resp.text}")
    return resp.json().get("items", [])
