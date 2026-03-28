import hashlib

from eth_hash.auto import keccak as _keccak
import logging
import uuid as uuid_lib

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from rest_framework.exceptions import NotFound, ValidationError
from ai.services.nft_summary_service import fill_value_token_ai_summary


logger = logging.getLogger(__name__)

from .models import (
    Content,
    ContentMediaMapping,
    ContentPermission,
    ContentReadLog,
    ContentStatus,
    ContentType,
    Media,
    SyncStatus,
    ValueToken,
)


def create_content(*, author, data: dict) -> Content:
    """
    글쓰기 4단계 블록체인 파이프라인:
      1. 오프체인 게이트키퍼 (지갑 서명 검증) — wallet 정보 전달 시만 실행
      2. IPFS 업로드 → CID 저장
      3. 머클 배치 처리
      4. 온체인 머클루트 제출 (배치 충족 시)
    """
    # Step 1: 게이트키퍼 — wallet 정보가 있을 때만 검증
    wallet_address = data.pop("wallet_address", None)
    wallet_signature = data.pop("wallet_signature", None)
    sign_message = data.pop("sign_message", None)

    if wallet_address and wallet_signature and sign_message:
        from integrations.gatekeeper import verify_write_permission
        verify_write_permission(
            user=author,
            wallet_address=wallet_address,
            sign_message=sign_message,
            signature=wallet_signature,
        )

    # DB 저장
    content_type = data["type"]
    is_capsule = content_type == ContentType.CAPSULE
    content_status = ContentStatus.LOCKED if is_capsule else ContentStatus.ACTIVE

    # MESSAGE는 항상 SPECIFIC (수신자 지정 편지)
    visibility = "SPECIFIC" if content_type == ContentType.MESSAGE else data.get("visibility", "PUBLIC")

    content = Content.objects.create(
        author=author,
        type=content_type,
        title=data["title"],
        body_md=data.get("body_md", ""),
        cid="",
        open_at=data.get("open_at"),
        status=content_status,
        visibility=visibility,
        connection_id=data.get("connection_id"),
        onchain_sync_status=SyncStatus.PENDING,
    )

    # 작성자를 OWNER로 등록
    _upsert_user_permission(content=content, user_id=author.id, role="OWNER")

    # MESSAGE 수신자 등록
    for receiver_id in data.get("receiver_ids", []):
        if str(receiver_id) != str(author.id):
            _upsert_user_permission(content=content, user_id=receiver_id, role="RECEIVER")

    # 추가 권한 유저 등록
    for perm in data.get("permissions", []):
        if str(perm["user_id"]) != str(author.id):
            _upsert_user_permission(content=content, user_id=perm["user_id"], role=perm["role"])

    # Step 2: IPFS 업로드
    from integrations.ipfs import IPFSUploadError, upload_to_ipfs
    content_data = {
        "id": str(content.id),
        "type": content.type,
        "title": content.title,
        "body_md": content.body_md,
        "author_id": str(author.id),
        "created_at": content.created_at.isoformat(),
    }
    try:
        cid = upload_to_ipfs(content_data=content_data)
        content.cid = cid
        content.save(update_fields=["cid"])
    except IPFSUploadError as e:
        logger.warning("IPFS 업로드 실패 — cid 비워둠: %s", e)

    # Step 3 & 4: 머클 배치 처리 (배치 충족 시 온체인 제출까지 자동 처리)
    from integrations.merkle import process_merkle_batch
    process_merkle_batch()

    return content


def update_content(*, content: Content, data: dict) -> Content:
    """부분 수정. 수정 시 onchain_sync_status=PENDING."""
    for field in ("title", "body_md", "open_at", "visibility"):
        if field in data:
            setattr(content, field, data[field])
    content.onchain_sync_status = SyncStatus.PENDING
    content.save()
    return content


def attach_media(*, content: Content, files: list, sort_orders: list) -> list:
    """파일 저장 후 Media + ContentMediaMapping 생성. SHA-256 해시 계산."""
    result = []
    for i, file in enumerate(files):
        file_data = file.read()
        file_hash = hashlib.sha256(file_data).hexdigest()
        file_name = f"{uuid_lib.uuid4()}_{file.name}"
        saved_path = default_storage.save(f"contents/{file_name}", ContentFile(file_data))
        file_url = default_storage.url(saved_path)
        sort_order = sort_orders[i] if i < len(sort_orders) else i

        media = Media.objects.create(file_url=file_url, file_hash=file_hash)
        ContentMediaMapping.objects.create(content=content, media=media, sort_order=sort_order)
        result.append({
            "media_id": media.id,
            "file_url": file_url,
            "file_hash": file_hash,
            "sort_order": sort_order,
        })
    return result


def remove_media(*, content: Content, media_id) -> None:
    """ContentMediaMapping + Media 삭제."""
    mapping = ContentMediaMapping.objects.filter(content=content, media_id=media_id).first()
    if not mapping:
        raise NotFound("미디어를 찾을 수 없습니다.")
    media = mapping.media
    mapping.delete()
    media.delete()


def upsert_permissions(*, content: Content, permissions: list) -> list:
    """권한 추가/삭제. action='add'이면 upsert, 'remove'이면 삭제. 변경 후 merkle_root 재계산."""
    result = []
    for perm in permissions:
        action = perm.get("action", "add")
        user_id = perm["user_id"]

        if action == "remove":
            ContentPermission.objects.filter(content=content, user_id=user_id).delete()
            result.append({"user_id": user_id, "action": "remove"})
        else:
            _upsert_user_permission(content=content, user_id=user_id, role=perm["role"])
            result.append({"user_id": user_id, "role": perm["role"], "action": "add"})

    recalculate_merkle_root(content=content)
    return result


def upsert_read_log(*, user, content: Content) -> ContentReadLog:
    """읽음 로그 upsert. created_at=최초 읽은 시각, updated_at=마지막 읽은 시각."""
    log, created = ContentReadLog.objects.get_or_create(content=content, user=user)
    if not created:
        log.save()  # updated_at(auto_now) 갱신
    return log


def toggle_favorite(*, user, content: Content) -> bool:
    """즐겨찾기 토글. 읽음 로그가 없으면 함께 생성. 변경 후 is_favorited 값 반환."""
    log, _ = ContentReadLog.objects.get_or_create(content=content, user=user)
    log.is_favorited = not log.is_favorited
    log.save(update_fields=["is_favorited"])
    return log.is_favorited


def request_nft_mint(*, content: Content, user) -> ValueToken:
    """ValueToken(Draft) 생성. 실제 체인 발행은 비동기 처리."""
    if content.tokens.filter(nft_token_id="").exists():
        raise ValidationError("이미 NFT 발행 요청 중인 콘텐츠입니다.")

    token = ValueToken.objects.create(
        content=content,
        user=user,
        nft_token_id="",       # 체인 발행 후 업데이트
        contract_address="",
    )

    # AI 요약 생성
    fill_value_token_ai_summary(token)

    return token


def check_vault_goal_achieved(*, vault, user) -> None:
    """
    NFT 발급 전제 조건 검사:
    1. 요청자가 해당 금고의 ADMIN 멤버인지
    2. 이미 MINTED 상태의 NFT가 없는지
    3. 목표 달성 여부 (금액/날짜/자유형)
    """
    from django.utils import timezone
    from vaults.models import VaultRole, VaultMember

    member = VaultMember.objects.filter(vault=vault, user=user).first()
    if not member or member.role != VaultRole.ADMIN:
        raise PermissionDenied("금고의 ADMIN만 NFT를 발급할 수 있습니다.")

    if ValueToken.objects.filter(vault=vault, status="MINTED").exists():
        raise ValidationError("이미 발급된 NFT가 있는 금고입니다.")

    # 목표 금액 검사
    if vault.target_amount is not None:
        balance = vault.asset.balance if vault.asset else 0
        if balance < vault.target_amount:
            raise ValidationError(
                f"목표 금액 미달성: 현재 잔액 {balance}, 목표 {vault.target_amount}"
            )
    # 목표 날짜 검사
    elif vault.target_date is not None:
        if timezone.now() < vault.target_date:
            raise ValidationError(
                f"목표 날짜 미도달: 목표 날짜 {vault.target_date}"
            )
    # 자유형 — 별도 조건 없음


def generate_nft_metadata(*, photo_file, description: str, vault) -> dict:
    """Colab AI를 통해 NFT 메타데이터 생성 (제목, 이미지 URL, 설명)."""
    from integrations.ai import generate_nft_content
    return generate_nft_content(
        photo_file=photo_file,
        description=description,
        vault_name=vault.vault_name,
    )


def mint_nft_for_vault(*, vault, user, title: str, image_url: str, description: str) -> dict:
    """
    NFT 발급 전체 흐름:
    1. Content(NFT) 생성
    2. Media 연결
    3. IPFS 업로드 → CID 저장
    4. 온체인 민팅 → ValueToken 업데이트
    """
    # Content 생성
    content = Content.objects.create(
        author=user,
        connection=vault.connection,
        type=ContentType.NFT,
        title=title,
        body_md=description,
        cid="",
        visibility="PRIVATE",
        status=ContentStatus.ACTIVE,
        onchain_sync_status=SyncStatus.PENDING,
    )

    # Media 연결
    if image_url:
        media = Media.objects.create(file_url=image_url, file_hash="")
        ContentMediaMapping.objects.create(content=content, media=media, sort_order=0)

    # ValueToken 초기 생성 (DRAFT)
    token = ValueToken.objects.create(
        content=content,
        user=user,
        vault=vault,
        nft_token_id="",
        contract_address="",
        status="DRAFT",
    )

    # IPFS 업로드
    from integrations.ipfs import IPFSUploadError, upload_to_ipfs
    content_data = {
        "id": str(content.id),
        "type": content.type,
        "title": content.title,
        "body_md": content.body_md,
        "image_url": image_url,
        "author_id": str(user.id),
        "vault_id": str(vault.id),
        "created_at": content.created_at.isoformat(),
    }
    cid = ""
    try:
        cid = upload_to_ipfs(content_data=content_data)
        content.cid = cid
        content.save(update_fields=["cid"])
    except IPFSUploadError as e:
        logger.warning("NFT IPFS 업로드 실패: %s", e)

    # 온체인 민팅
    token_uri = f"ipfs://{cid}" if cid else image_url
    vault_address = vault.vault_address

    try:
        from integrations.blockchain.nft import NFTMintError, mint_nft
        result = mint_nft(to_address=vault_address, token_uri=token_uri)
        token.nft_token_id = result["token_id"]
        token.contract_address = result["contract_address"]
        token.status = "MINTED"
        token.save(update_fields=["nft_token_id", "contract_address", "status"])
        content.onchain_sync_status = SyncStatus.SYNCED
        content.save(update_fields=["onchain_sync_status"])
    except Exception as e:
        logger.warning("NFT 온체인 민팅 실패 (DRAFT 유지): %s", e)

    return {
        "content_id": content.id,
        "value_token_id": token.id,
        "nft_token_id": token.nft_token_id or "",
        "contract_address": token.contract_address or "",
        "cid": cid,
        "status": token.status,
    }


def recalculate_merkle_root(*, content: Content) -> None:
    """ContentPermission 목록 기반으로 merkle_root 재계산 후 PENDING 상태로 업데이트."""
    perms = (
        ContentPermission.objects.filter(content=content)
        .order_by("user_id")
        .values_list("user_id", "role")
    )
    leaf_data = "|".join(f"{uid}:{role}" for uid, role in perms)
    merkle_root = _keccak(leaf_data.encode()).hex()
    Content.objects.filter(id=content.id).update(
        merkle_root=merkle_root,
        onchain_sync_status=SyncStatus.PENDING,
    )


def _upsert_user_permission(*, content: Content, user_id, role: str) -> ContentPermission:
    """(content, user) 기준으로 권한 upsert (role 업데이트 또는 신규 생성)."""
    existing = ContentPermission.objects.filter(content=content, user_id=user_id).first()
    if existing:
        existing.role = role
        existing.save(update_fields=["role"])
        return existing
    return ContentPermission.objects.create(content=content, user_id=user_id, role=role)
