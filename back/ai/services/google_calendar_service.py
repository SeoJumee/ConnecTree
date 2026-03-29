import requests
from datetime import datetime, timedelta, timezone

from accounts.models import SocialToken


GOOGLE_CALENDAR_EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events"


def get_google_social_token(user):
    return SocialToken.objects.filter(
        user=user,
        provider="google",
    ).first()


def get_today_google_calendar_events(user):
    social_token = get_google_social_token(user)
    if not social_token or not social_token.access_token:
        return []

    now = datetime.now(timezone.utc)
    time_min = now.replace(hour=0, minute=0, second=0, microsecond=0)
    time_max = time_min + timedelta(days=1)

    response = requests.get(
        GOOGLE_CALENDAR_EVENTS_URL,
        headers={
            "Authorization": f"Bearer {social_token.access_token}",
        },
        params={
            "timeMin": time_min.isoformat(),
            "timeMax": time_max.isoformat(),
            "singleEvents": True,
            "orderBy": "startTime",
        },
        timeout=10,
    )

    if response.status_code != 200:
        return []

    data = response.json()
    return data.get("items", [])