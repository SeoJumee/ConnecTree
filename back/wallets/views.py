from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from wallets.permissions import HasWalletPermission
from wallets.serializers import WalletTransferRequestSerializer
from . import services


def _success(data=None, message="", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)


def _error(message, code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response(
        {"status": "error", "error_code": code, "message": message},
        status=status_code,
    )


class WalletSigningMaterialView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasWalletPermission]

    def get(self, request):
        try:
            signing_material = services.get_wallet_signing_material_service(request.user)
            return _success(
                data=signing_material,
                message="프론트 서명용 개인 지갑 정보를 조회했습니다.",
            )
        except Exception as exc:
            return _error(str(exc))


class PersonalTransferUserOpView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasWalletPermission]

    def get(self, request):
        to_address = request.query_params.get("to_address")
        amount = request.query_params.get("amount")

        if not to_address or not amount:
            return _error("to_address와 amount가 필요합니다.")

        try:
            user_op_data = services.get_personal_transfer_op_service(
                user=request.user,
                to_address=to_address,
                amount=int(amount),
            )
            return _success(
                data=user_op_data,
                message="개인 송금용 UserOperation 템플릿을 생성했습니다.",
            )
        except Exception as exc:
            return _error(str(exc))


class PersonalTransferSendView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasWalletPermission]

    def post(self, request):
        serializer = WalletTransferRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return _error(serializer.errors, "INVALID_INPUT")

        try:
            tx = services.submit_personal_transfer_service(
                user=request.user,
                **serializer.validated_data,
            )
            return _success(
                data={"tx_id": tx.id},
                message="개인 송금 요청을 등록했습니다. 릴레이어가 곧 처리합니다.",
            )
        except Exception as exc:
            return _error(str(exc))
