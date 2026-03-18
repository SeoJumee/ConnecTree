from django.core.paginator import Paginator
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from . import selectors, services
from .serializers import (
    ContentCreateSerializer,
    ContentDetailSerializer,
    ContentListSerializer,
    ContentUpdateSerializer,
    MediaUploadResultSerializer,
    PermissionsWriteSerializer,
    ContentPermissionSerializer,
    UpcomingCapsuleSerializer,
    ValueTokenSerializer,
)


def _success(data, message, status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)


def _error(error_code, message, status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": error_code, "message": message}, status=status_code)


class ContentViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    # ── 1. 콘텐츠 목록 ──────────────────────────────────────────────────────
    def list(self, request):
        filters = {k: v for k, v in request.query_params.items() if k not in ("page", "size")}
        qs = selectors.get_accessible_contents(user=request.user, filters=filters)

        page = int(request.query_params.get("page", 1))
        size = int(request.query_params.get("size", 20))
        paginator = Paginator(qs, size)
        page_obj = paginator.get_page(page)

        serializer = ContentListSerializer(page_obj.object_list, many=True, context={"request": request})
        return _success(
            {"total": paginator.count, "items": serializer.data},
            "목록 조회 완료",
        )

    # ── 2. 콘텐츠 작성 ──────────────────────────────────────────────────────
    def create(self, request):
        serializer = ContentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        content = services.create_content(author=request.user, data=serializer.validated_data)
        return _success(
            ContentListSerializer(content).data,
            "콘텐츠 작성 완료",
            status.HTTP_201_CREATED,
        )

    # ── 3. 콘텐츠 상세 ──────────────────────────────────────────────────────
    def retrieve(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        services.upsert_read_log(user=request.user, content=content)
        return _success(ContentDetailSerializer(content, context={"request": request}).data, "조회 완료")

    # ── 4. 콘텐츠 수정 ──────────────────────────────────────────────────────
    def partial_update(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)

        serializer = ContentUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        content = services.update_content(content=content, data=serializer.validated_data)
        return _success(
            {"id": content.id, "title": content.title, "updated_at": content.updated_at,
             "onchain_sync_status": content.onchain_sync_status},
            "수정 완료",
        )

    # ── 5. 콘텐츠 삭제 ──────────────────────────────────────────────────────
    def destroy(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)
        services.delete_content(content=content)
        return _success({"deleted": True}, "삭제 완료")

    # ── 6. 미디어 업로드 ─────────────────────────────────────────────────────
    @action(detail=True, methods=["post"], url_path="media")
    def media_upload(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)

        files = request.FILES.getlist("files")
        if not files:
            return _error("NO_FILE", "업로드할 파일이 없습니다.")

        raw_orders = request.data.getlist("sort_order")
        sort_orders = [int(o) for o in raw_orders] if raw_orders else []

        result = services.attach_media(content=content, files=files, sort_orders=sort_orders)
        serializer = MediaUploadResultSerializer(result, many=True)
        return _success(serializer.data, "미디어 업로드 완료", status.HTTP_201_CREATED)

    # ── 7. 미디어 삭제 ───────────────────────────────────────────────────────
    @action(detail=True, methods=["delete"], url_path=r"media/(?P<media_id>[^/.]+)")
    def media_delete(self, request, pk=None, media_id=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)
        services.remove_media(content=content, media_id=media_id)
        return _success({"deleted": True}, "미디어 삭제 완료")

    # ── 8. 권한 목록 조회 ────────────────────────────────────────────────────
    @action(detail=True, methods=["get", "post"], url_path="permissions")
    def permissions(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)

        if request.method == "GET":
            perms = content.contentpermission_set.select_related("user").all()
            serializer = ContentPermissionSerializer(perms, many=True)
            return _success(serializer.data, "권한 목록 조회 완료")

        # ── 9. 권한 추가/덮어쓰기 ────────────────────────────────────────────
        self._check_owner(request.user, content)
        serializer = PermissionsWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        result = services.upsert_permissions(
            content=content,
            permissions=serializer.validated_data["permissions"],
        )
        return _success(result, "권한 설정 완료", status.HTTP_201_CREATED)

    # ── 10. 특정 사용자 권한 삭제 ────────────────────────────────────────────
    @action(detail=True, methods=["delete"], url_path=r"permissions/(?P<user_id>[^/.]+)")
    def permission_delete(self, request, pk=None, user_id=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)
        services.remove_permission(content=content, user_id=user_id)
        return _success({"deleted": True}, "권한 삭제 완료")

    # ── 11. 읽음 로그 ────────────────────────────────────────────────────────
    @action(detail=True, methods=["post"], url_path="read-logs")
    def read_logs(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        log = services.upsert_read_log(user=request.user, content=content)
        return _success(
            {
                "content_id": content.id,
                "first_read_at": log.created_at,
                "last_read_at": log.updated_at,
            },
            "읽음 기록 완료",
            status.HTTP_201_CREATED,
        )

    # ── 12. 공개 예정 타임캡슐 ───────────────────────────────────────────────
    @action(detail=False, methods=["get"], url_path="capsules/upcoming")
    def capsules_upcoming(self, request):
        days = int(request.query_params.get("days", 30))
        qs = selectors.get_upcoming_capsules(user=request.user, days=days)
        serializer = UpcomingCapsuleSerializer(qs, many=True)
        return _success(serializer.data, "공개 예정 타임캡슐 목록 조회 완료")

    # ── 13. NFT 발행 ─────────────────────────────────────────────────────────
    @action(detail=True, methods=["post"], url_path="nft")
    def nft(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)
        token = services.request_nft_mint(content=content)
        serializer = ValueTokenSerializer(token)
        return _success(serializer.data, "NFT 발행 요청 완료", status.HTTP_201_CREATED)

    # ── 14. 즐겨찾기 토글 ────────────────────────────────────────────────────
    @action(detail=True, methods=["post"], url_path="favorite")
    def favorite(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        is_favorited = services.toggle_favorite(user=request.user, content=content)
        return _success(
            {"is_favorited": is_favorited},
            "즐겨찾기 추가 완료" if is_favorited else "즐겨찾기 해제 완료",
        )

    # ── 15. 머클 Proof 조회 ───────────────────────────────────────────────────
    @action(detail=True, methods=["get"], url_path="merkle-proof")
    def merkle_proof(self, request, pk=None):
        from .models import Content
        from integrations.merkle import compute_merkle_proof

        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        if not content.merkle_root:
            return _error(
                "PROOF_NOT_READY",
                "아직 배치 처리가 완료되지 않았습니다. (PENDING 상태)",
                status.HTTP_404_NOT_FOUND,
            )

        batch_cids = list(
            Content.objects.filter(merkle_root=content.merkle_root)
            .values_list("cid", flat=True)
        )
        proof = compute_merkle_proof(batch_cids, content.cid)

        return _success({
            "content_id": str(content.id),
            "cid": content.cid,
            "merkle_root": content.merkle_root,
            "merkle_proof": proof,
            "onchain_sync_status": content.onchain_sync_status,
        }, "머클 proof 조회 완료")

    # ── 내부 헬퍼 ────────────────────────────────────────────────────────────
    def _check_owner(self, user, content):
        from rest_framework.exceptions import PermissionDenied
        if content.author_id != user.id:
            raise PermissionDenied("작성자만 수정/삭제할 수 있습니다.")
