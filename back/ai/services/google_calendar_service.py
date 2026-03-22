from __future__ import annotations

from datetime import timedelta
from urllib.parse import urlencode

import requests
from django.conf import settings
from django.utils import timezone

from ai.models import ExternalAccount


GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_CALENDAR_EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events"


def build_google_calendar_authorize_url(state: str) -> str:
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": settings.GOOGLE_CALENDAR_SCOPE,
        "access_type": "offline",
        "prompt": "consent",
        "include_granted_scopes": "true",
        "state": state,
    }
    return f"{GOOGLE_AUTH_URL}?{urlencode(params)}"


def exchange_code_for_google_tokens(code: str) -> dict:
    response = requests.post(
        GOOGLE_TOKEN_URL,
        data={
            "code": code,
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "redirect_uri": settings.GOOGLE_REDIRECT_URI,
            "grant_type": "authorization_code",
        },
        timeout=15,
    )
    response.raise_for_status()
    return response.json()


def refresh_google_access_token(refresh_token: str) -> dict:
    response = requests.post(
        GOOGLE_TOKEN_URL,
        data={
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET,
            "refresh_token": refresh_token,
            "grant_type": "refresh_token",
        },
        timeout=15,
    )
    response.raise_for_status()
    return response.json()


def save_google_calendar_account(user, token_data: dict) -> ExternalAccount:
    expires_in = token_data.get("expires_in", 3600)
    expiry = timezone.now() + timedelta(seconds=expires_in)

    account, _ = ExternalAccount.objects.update_or_create(
        user=user,
        provider="GOOGLE_CALENDAR",
        defaults={
            "access_token": token_data.get("access_token"),
            "refresh_token": token_data.get("refresh_token"),
            "token_expiry": expiry,
        },
    )
    return account


def get_google_calendar_account(user) -> ExternalAccount | None:
    return ExternalAccount.objects.filter(
        user=user,
        provider="GOOGLE_CALENDAR",
    ).first()


def ensure_valid_google_access_token(account: ExternalAccount) -> str:
    if not account:
        raise ValueError("Google Calendar account not connected.")

    now = timezone.now()

    if account.access_token and account.token_expiry and account.token_expiry > now + timedelta(minutes=3):
        return account.access_token

    if not account.refresh_token:
        raise ValueError("Google Calendar refresh token is missing.")

    refreshed = refresh_google_access_token(account.refresh_token)

    account.access_token = refreshed["access_token"]
    expires_in = refreshed.get("expires_in", 3600)
    account.token_expiry = timezone.now() + timedelta(seconds=expires_in)

    if refreshed.get("refresh_token"):
        account.refresh_token = refreshed["refresh_token"]

    account.save(update_fields=["access_token", "refresh_token", "token_expiry", "updated_at"])
    return account.access_token


def get_today_google_calendar_events(user) -> list[dict]:
    account = get_google_calendar_account(user)
    access_token = ensure_valid_google_access_token(account)

    now_local = timezone.localtime(timezone.now())
    start_of_day = now_local.replace(hour=0, minute=0, second=0, microsecond=0)
    end_of_day = start_of_day + timedelta(days=1)

    response = requests.get(
        GOOGLE_CALENDAR_EVENTS_URL,
        headers={"Authorization": f"Bearer {access_token}"},
        params={
            "timeMin": start_of_day.isoformat(),
            "timeMax": end_of_day.isoformat(),
            "singleEvents": "true",
            "orderBy": "startTime",
        },
        timeout=15,
    )
    response.raise_for_status()

    data = response.json()
    items = data.get("items", [])

    normalized = []
    for item in items:
        normalized.append(
            {
                "google_event_id": item.get("id"),
                "title": item.get("summary") or "제목 없음 일정",
                "start": (item.get("start") or {}).get("dateTime") or (item.get("start") or {}).get("date"),
                "end": (item.get("end") or {}).get("dateTime") or (item.get("end") or {}).get("date"),
                "location": item.get("location") or "",
                "description": item.get("description") or "",
            }
        )

    return normalized