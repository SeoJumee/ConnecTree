"""
Colab AI API 연동 — NFT 메타데이터 생성
COLAB_AI_API_URL 미설정 시 원본 사진 그대로 사용 (fallback).
"""
import base64
import logging
import uuid as uuid_lib

import requests
from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage

logger = logging.getLogger(__name__)


class AIGenerationError(Exception):
    pass


def generate_nft_content(*, photo_file, description: str, vault_name: str) -> dict:
    """
    Colab AI API에 이미지와 설명을 전달해 NFT 메타데이터를 생성한다.

    Returns:
        {
            "title": str,
            "image_url": str,   # 저장된 파일 URL
            "description": str,
        }
    """
    api_url = getattr(settings, "COLAB_AI_API_URL", "")

    if api_url:
        result = _call_colab_api(
            api_url=api_url,
            photo_file=photo_file,
            description=description,
            vault_name=vault_name,
        )
        if result:
            return result

    # Fallback: 원본 사진 저장 후 반환
    return _fallback(photo_file=photo_file, vault_name=vault_name, description=description)


def _call_colab_api(*, api_url: str, photo_file, description: str, vault_name: str) -> dict | None:
    try:
        photo_file.seek(0)
        response = requests.post(
            f"{api_url}/generate",
            files={"photo": (photo_file.name, photo_file, photo_file.content_type)},
            data={"description": description, "vault_name": vault_name},
            timeout=60,
        )
        response.raise_for_status()
        data = response.json()

        # AI 응답 형식: {title, image_base64, description}
        title = data.get("title") or vault_name
        desc = data.get("description") or description
        image_b64 = data.get("image_base64", "")

        if image_b64:
            image_url = _save_base64_image(image_b64)
        else:
            photo_file.seek(0)
            image_url = _save_uploaded_file(photo_file)

        return {"title": title, "image_url": image_url, "description": desc}

    except Exception as e:
        logger.warning("Colab AI 호출 실패, fallback 사용: %s", e)
        return None


def _fallback(*, photo_file, vault_name: str, description: str) -> dict:
    photo_file.seek(0)
    image_url = _save_uploaded_file(photo_file)
    return {
        "title": vault_name,
        "image_url": image_url,
        "description": description,
    }


def _save_base64_image(image_b64: str) -> str:
    image_data = base64.b64decode(image_b64)
    file_name = f"nft/{uuid_lib.uuid4()}.png"
    saved_path = default_storage.save(file_name, ContentFile(image_data))
    return default_storage.url(saved_path)


def _save_uploaded_file(photo_file) -> str:
    file_data = photo_file.read()
    ext = photo_file.name.rsplit(".", 1)[-1] if "." in photo_file.name else "jpg"
    file_name = f"nft/{uuid_lib.uuid4()}.{ext}"
    saved_path = default_storage.save(file_name, ContentFile(file_data))
    return default_storage.url(saved_path)
