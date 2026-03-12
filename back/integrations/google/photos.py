import requests
from .client import get_valid_access_token, GoogleAuthError

PHOTOS_API_BASE = "https://photoslibrary.googleapis.com/v1"


def get_media_items(external_account, page_size: int = 50, page_token: str = None) -> dict:
    """
    Google Photos 미디어 아이템 목록 조회
    :param external_account: ExternalAccount 인스턴스
    :param page_size: 페이지당 결과 수
    :param page_token: 다음 페이지 토큰
    :return: {"mediaItems": [...], "nextPageToken": "..."}
    """
    token = get_valid_access_token(external_account)
    params = {"pageSize": page_size}
    if page_token:
        params["pageToken"] = page_token

    resp = requests.get(
        f"{PHOTOS_API_BASE}/mediaItems",
        headers={"Authorization": f"Bearer {token}"},
        params=params,
    )
    if not resp.ok:
        raise GoogleAuthError(f"Photos API error: {resp.text}")
    return resp.json()


def search_media_by_date(external_account, year: int, month: int, day: int = None) -> list:
    """
    날짜 기준으로 Google Photos 검색
    :param external_account: ExternalAccount 인스턴스
    :param year: 연도
    :param month: 월
    :param day: 일 (선택, 없으면 월 전체)
    :return: 미디어 아이템 목록
    """
    token = get_valid_access_token(external_account)
    date_filter = {"year": year, "month": month}
    if day:
        date_filter["day"] = day

    body = {
        "pageSize": 100,
        "filters": {
            "dateFilter": {
                "dates": [date_filter]
            }
        }
    }
    resp = requests.post(
        f"{PHOTOS_API_BASE}/mediaItems:search",
        headers={"Authorization": f"Bearer {token}"},
        json=body,
    )
    if not resp.ok:
        raise GoogleAuthError(f"Photos search API error: {resp.text}")
    return resp.json().get("mediaItems", [])
