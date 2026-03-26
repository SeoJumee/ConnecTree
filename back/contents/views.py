from django.core.paginator import Paginator
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import selectors, services
from .serializers import (
    ContentCreateSerializer,
    ContentDetailSerializer,
    ContentListSerializer,
    ContentUpdateSerializer,
    MediaUploadResultSerializer,
    NFTGenerateResultSerializer,
    NFTGenerateSerializer,
    NFTMintResultSerializer,
    NFTMintSerializer,
    PermissionsWriteSerializer,
    ContentPermissionSerializer,
    UpcomingCapsuleSerializer,
    ValueTokenSerializer,
)


def _success(data=None, message="", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)


def _error(message, code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": code, "message": message}, status=status_code)


class ContentViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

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

    def create(self, request):
        serializer = ContentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        content = services.create_content(author=request.user, data=serializer.validated_data)
        return _success(
            ContentListSerializer(content, context={"request": request}).data,
            "콘텐츠 작성 완료",
            status.HTTP_201_CREATED,
        )

    def retrieve(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        services.upsert_read_log(user=request.user, content=content)
        return _success(ContentDetailSerializer(content, context={"request": request}).data, "조회 완료")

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

    def destroy(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)
        services.delete_content(content=content)
        return _success({"deleted": True}, "삭제 완료")

    ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
    ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}

    @action(detail=True, methods=["post"], url_path="media")
    def media_upload(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)

        files = request.FILES.getlist("files")
        if not files:
            return _error("업로드할 파일이 없습니다.", "NO_FILE")

        import os
        for f in files:
            ext = os.path.splitext(f.name)[1].lower()
            if f.content_type not in self.ALLOWED_MIME_TYPES or ext not in self.ALLOWED_EXTENSIONS:
                return _error(
                    f"'{f.name}'은(는) 허용되지 않는 파일 형식입니다. JPEG, PNG, GIF, WEBP만 업로드할 수 있습니다.",
                    "INVALID_FILE_TYPE",
                )

        raw_orders = request.data.getlist("sort_order")
        sort_orders = [int(o) for o in raw_orders] if raw_orders else []

        result = services.attach_media(content=content, files=files, sort_orders=sort_orders)
        return _success(MediaUploadResultSerializer(result, many=True).data, "미디어 업로드 완료", status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path=r"media/(?P<media_id>[^/.]+)")
    def media_delete(self, request, pk=None, media_id=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)
        services.remove_media(content=content, media_id=media_id)
        return _success({"deleted": True}, "미디어 삭제 완료")

    @action(detail=True, methods=["get", "post"], url_path="permissions")
    def permissions(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)

        if request.method == "GET":
            perms = content.contentpermission_set.select_related("user").all()
            return _success(ContentPermissionSerializer(perms, many=True).data, "권한 목록 조회 완료")

        self._check_owner(request.user, content)
        serializer = PermissionsWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = services.upsert_permissions(
            content=content,
            permissions=serializer.validated_data["permissions"],
        )
        return _success(result, "권한 설정 완료", status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path=r"permissions/(?P<user_id>[^/.]+)")
    def permission_delete(self, request, pk=None, user_id=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)
        services.remove_permission(content=content, user_id=user_id)
        return _success({"deleted": True}, "권한 삭제 완료")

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

    @action(detail=False, methods=["get"], url_path="capsules/upcoming")
    def capsules_upcoming(self, request):
        days = int(request.query_params.get("days", 30))
        qs = selectors.get_upcoming_capsules(user=request.user, days=days)
        return _success(UpcomingCapsuleSerializer(qs, many=True).data, "공개 예정 타임캡슐 목록 조회 완료")

    @action(detail=True, methods=["post"], url_path="nft")
    def nft(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        self._check_owner(request.user, content)
        token = services.request_nft_mint(content=content, user=request.user)
        return _success(ValueTokenSerializer(token).data, "NFT 발행 요청 완료", status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="favorite")
    def favorite(self, request, pk=None):
        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        is_favorited = services.toggle_favorite(user=request.user, content=content)
        return _success(
            {"is_favorited": is_favorited},
            "즐겨찾기 추가 완료" if is_favorited else "즐겨찾기 해제 완료",
        )

    @action(detail=True, methods=["get"], url_path="merkle-proof")
    def merkle_proof(self, request, pk=None):
        from .models import Content
        from integrations.merkle import compute_merkle_proof

        content = selectors.get_content_or_403(user=request.user, content_id=pk)
        if not content.merkle_root:
            return _error(
                "아직 배치 처리가 완료되지 않았습니다. (PENDING 상태)",
                "PROOF_NOT_READY",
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

    def _check_owner(self, user, content):
        from rest_framework.exceptions import PermissionDenied
        if content.author_id != user.id:
            raise PermissionDenied("작성자만 수정/삭제할 수 있습니다.")


class NFTGenerateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        """Step 1: AI로 NFT 메타데이터 생성 (제목/이미지/설명 미리보기)"""
        serializer = NFTGenerateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        from vaults.models import Vault
        from django.shortcuts import get_object_or_404
        vault = get_object_or_404(Vault, id=data["vault_id"])

        try:
            services.check_vault_goal_achieved(vault=vault, user=request.user)
            result = services.generate_nft_metadata(
                photo_file=data["photo"],
                description=data["description"],
                vault=vault,
            )
            return _success(
                NFTGenerateResultSerializer({
                    "ai_title": result["title"],
                    "ai_image_url": result["image_url"],
                    "ai_description": result["description"],
                }).data,
                "AI NFT 메타데이터 생성 완료",
            )
        except Exception as e:
            return _error(str(e))


class NFTMintView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Step 2: NFT 확정 민팅 (Content 생성 + 온체인 발급)"""
        serializer = NFTMintSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        from vaults.models import Vault
        from django.shortcuts import get_object_or_404
        vault = get_object_or_404(Vault, id=data["vault_id"])

        try:
            services.check_vault_goal_achieved(vault=vault, user=request.user)
            result = services.mint_nft_for_vault(
                vault=vault,
                user=request.user,
                title=data["title"],
                image_url=data["image_url"],
                description=data["description"],
            )
            return _success(
                NFTMintResultSerializer(result).data,
                "NFT 발급 완료",
                status.HTTP_201_CREATED,
            )
        except Exception as e:
            return _error(str(e))
