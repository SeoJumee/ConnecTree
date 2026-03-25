"""ElevenLabs API 클라이언트"""
import requests
from django.conf import settings


ELEVENLABS_BASE_URL = "https://api.elevenlabs.io/v1"


def _headers(extra: dict | None = None) -> dict:
    h = {
        "xi-api-key": settings.ELEVENLABS_API_KEY,
        "Accept": "application/json",
    }
    if extra:
        h.update(extra)
    return h


class ElevenLabsError(Exception):
    pass


def add_voice(name: str, file_paths: list[str]) -> str:
    """
    ElevenLabs에 새 음성 모델을 등록하고 voice_id를 반환합니다.
    file_paths: 학습용 오디오 파일 경로 목록 (최소 1개, 최대 25개)
    """
    url = f"{ELEVENLABS_BASE_URL}/voices/add"
    files = [("files", (f"sample_{i}.webm", open(fp, "rb"), "audio/webm")) for i, fp in enumerate(file_paths)]
    data = {"name": name}

    try:
        response = requests.post(url, headers={"xi-api-key": settings.ELEVENLABS_API_KEY}, data=data, files=files)
        response.raise_for_status()
        return response.json()["voice_id"]
    except requests.HTTPError as e:
        raise ElevenLabsError(f"ElevenLabs 음성 등록 실패: {e.response.text}") from e
    finally:
        for _, file_tuple in files:
            file_tuple[1].close()


def delete_voice(voice_id: str) -> None:
    """ElevenLabs에서 음성 모델을 삭제합니다."""
    url = f"{ELEVENLABS_BASE_URL}/voices/{voice_id}"
    try:
        response = requests.delete(url, headers=_headers())
        response.raise_for_status()
    except requests.HTTPError as e:
        raise ElevenLabsError(f"ElevenLabs 음성 삭제 실패: {e.response.text}") from e


def text_to_speech(voice_id: str, text: str, model_id: str = "eleven_multilingual_v2") -> bytes:
    """
    ElevenLabs TTS API를 호출하고 오디오 바이트를 반환합니다.
    """
    url = f"{ELEVENLABS_BASE_URL}/text-to-speech/{voice_id}"
    payload = {
        "text": text,
        "model_id": model_id,
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75,
        },
    }
    try:
        response = requests.post(
            url,
            headers={**_headers(), "Content-Type": "application/json", "Accept": "audio/mpeg"},
            json=payload,
        )
        response.raise_for_status()
        return response.content
    except requests.HTTPError as e:
        raise ElevenLabsError(f"ElevenLabs TTS 생성 실패: {e.response.text}") from e
