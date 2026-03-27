import requests
from django.conf import settings


class InferenceClientError(Exception):
    """외부 추론 서버 호출 실패 시 사용하는 예외"""
    pass


def post_json(path: str, payload: dict) -> dict:
    base_url = getattr(settings, "AI_INFERENCE_BASE_URL", "").rstrip("/")
    timeout = getattr(settings, "AI_INFERENCE_TIMEOUT", 60)

    if not base_url:
        raise InferenceClientError("AI_INFERENCE_BASE_URL is not configured.")

    if not path.startswith("/"):
        path = f"/{path}"

    url = f"{base_url}{path}"

    try:
        response = requests.post(url, json=payload, timeout=timeout)
        response.raise_for_status()

        try:
            return response.json()
        except ValueError as e:
            raise InferenceClientError("Inference server returned invalid JSON.") from e

    except requests.Timeout as e:
        raise InferenceClientError(f"Inference request timed out: {e}") from e
    except requests.RequestException as e:
        raise InferenceClientError(f"Inference request failed: {e}") from e