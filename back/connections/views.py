from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import selectors, services
from .permissions import IsConnectionAdmin, IsConnectionMember
from .serializers import (
    ConnectionCreateSerializer,
    ConnectionDetailSerializer,
    ConnectionListSerializer,
    ConnectionUpdateSerializer,
    MemberInviteSerializer,
    MemberRoleUpdateSerializer,
    MemberSerializer,
)


def _success(data=None, message="", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)


def _error(message, code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": code, "message": message}, status=status_code)


# ── 모임 CRUD ────────────────────────────────────────────────────────────────

class ConnectionViewSet(viewsets.ViewSet):
    """
    GET    /api/v1/connections          - 내 모임 목록
    POST   /api/v1/connections          - 모임 생성
    GET    /api/v1/connections/{id}     - 모임 상세
    PATCH  /api/v1/connections/{id}     - 모임 이름 수정 (ADMIN)
    DELETE /api/v1/connections/{id}     - 모임 삭제 (ADMIN)
    """

    def get_permissions(self):
        if self.action in ("list", "create"):
            return [IsAuthenticated()]
        if self.action == "retrieve":
            return [IsAuthenticated(), IsConnectionMember()]
        if self.action in ("partial_update", "destroy"):
            return [IsAuthenticated(), IsConnectionAdmin()]
        return [IsAuthenticated()]

    def list(self, request):
        qs = selectors.get_user_connections(user=request.user)
        serializer = ConnectionListSerializer(qs, many=True, context={"request": request})
        return _success(serializer.data, "모임 목록 조회 완료")

    def create(self, request):
        serializer = ConnectionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        connection, member = services.create_connection(
            user=request.user,
            name=serializer.validated_data["name"],
            members=serializer.validated_data.get("members", []),
        )
        return _success(
            {
                "id": connection.id,
                "name": connection.name,
                "role": member.role,
                "created_at": connection.created_at,
            },
            "모임 생성 완료",
            status.HTTP_201_CREATED,
        )

    def retrieve(self, request, pk=None):
        connection = selectors.get_connection_or_404(connection_id=pk)
        serializer = ConnectionDetailSerializer(connection, context={"request": request})
        return _success(serializer.data, "모임 상세 조회 완료")

    def partial_update(self, request, pk=None):
        connection = selectors.get_connection_or_404(connection_id=pk)
        serializer = ConnectionUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        connection = services.update_connection(
            connection=connection,
            name=serializer.validated_data["name"],
        )
        return _success(
            {"id": connection.id, "name": connection.name, "updated_at": connection.updated_at},
            "모임 수정 완료",
        )

    def destroy(self, _request, pk=None):
        connection = selectors.get_connection_or_404(connection_id=pk)
        services.delete_connection(connection=connection)
        return _success({"deleted": True}, "모임 삭제 완료")


# ── 멤버 목록 + 추가 ─────────────────────────────────────────────────────────

class ConnectionMemberListView(APIView):
    """
    GET  /api/v1/connections/{connection_id}/members  - 멤버 목록 (페이징, 최대 50)
    POST /api/v1/connections/{connection_id}/members  - 멤버 추가 (ADMIN)
    """

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsConnectionAdmin()]
        return [IsAuthenticated(), IsConnectionMember()]

    def get(self, request, connection_id):
        connection = selectors.get_connection_or_404(connection_id=connection_id)
        page = int(request.query_params.get("page", 1))
        size = int(request.query_params.get("size", 50))
        members_qs, total = selectors.get_connection_members(
            connection=connection, page=page, size=size
        )
        serializer = MemberSerializer(members_qs, many=True)
        return _success({"total": total, "items": serializer.data}, "멤버 목록 조회 완료")

    def post(self, request, connection_id):
        connection = selectors.get_connection_or_404(connection_id=connection_id)
        serializer = MemberInviteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        added = services.add_members(
            connection=connection,
            members=serializer.validated_data["members"],
        )
        return _success(
            MemberSerializer(added, many=True).data,
            "멤버 추가 완료",
            status.HTTP_201_CREATED,
        )


# ── 역할 변경 ────────────────────────────────────────────────────────────────

class MemberRoleView(APIView):
    """PATCH /api/v1/connections/{connection_id}/members/{user_id}/role — ADMIN 전용."""
    permission_classes = [IsAuthenticated, IsConnectionAdmin]

    def patch(self, request, connection_id, user_id):
        connection = selectors.get_connection_or_404(connection_id=connection_id)
        serializer = MemberRoleUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        member = services.update_member_role(
            connection=connection,
            user_id=user_id,
            role=serializer.validated_data["role"],
        )
        return _success(
            {"user_id": member.user_id, "role": member.role, "updated_at": timezone.now()},
            "역할 변경 완료",
        )


# ── 본인 탈퇴 ────────────────────────────────────────────────────────────────

class MemberLeaveView(APIView):
    """DELETE /api/v1/connections/{connection_id}/members/me — 본인 탈퇴."""
    permission_classes = [IsAuthenticated, IsConnectionMember]

    def delete(self, request, connection_id):
        connection = selectors.get_connection_or_404(connection_id=connection_id)
        services.leave_connection(connection=connection, user=request.user)
        return _success({"left": True}, "모임 탈퇴 완료")


# ── 멤버 강퇴 ────────────────────────────────────────────────────────────────

class MemberRemoveView(APIView):
    """DELETE /api/v1/connections/{connection_id}/members/{user_id} — ADMIN 전용."""
    permission_classes = [IsAuthenticated, IsConnectionAdmin]

    def delete(self, request, connection_id, user_id):
        connection = selectors.get_connection_or_404(connection_id=connection_id)
        services.remove_member(
            connection=connection,
            target_user_id=user_id,
            requesting_user=request.user,
        )
        return _success({"removed": True}, "멤버 강퇴 완료")
