from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import permissions

from wallets.serializers import RegisterSessionKeySerializer
from wallets.services import authorize_service
from wallets.permissions import HasWalletPermission
from . import services

def _success(data=None, message="", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)

def _error(message, code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": code, "message": message}, status=status_code)

class PersonalTransferUserOpView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        """개인 지갑 송금을 위한 UserOperation 데이터 생성"""
        to_address = request.query_params.get('to_address')
        amount = request.query_params.get('amount')

        if not to_address or not amount:
            return _error("to_address와 amount가 필수입니다.")

        try:
            user_op_data = services.get_personal_transfer_op_service(
                user=request.user, 
                to_address=to_address, 
                amount=int(amount)
            )
            return _success(data=user_op_data, message="개인 송금용 UserOperation 데이터 생성 성공")
        except Exception as e:
            return _error(str(e))

class PersonalTransferSendView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        """서명된 UserOperation을 받아 릴레이어에게 전송 요청 (개인 지갑)"""
        user_op_data = request.data.get('user_op_data')
        to_address = request.data.get('to_address')
        amount = request.data.get('amount')

        if not user_op_data:
            return _error("user_op_data가 누락되었습니다.")

        try:
            # 개인 지갑은 threshold=1이므로 제안 과정 없이 바로 READY 상태로 등록하여 전송
            # 이를 위해 AssetTransaction 모델에 직접 저장 (vault 관련 필드는 null 허용)
            from vaults.models import AssetTransaction, TransactionStatus, TransactionType, AssetAccount
            from relayer.selectors import get_default_network

            # 유저의 에셋 계정 가져오기
            account = AssetAccount.objects.filter(user=request.user, wallet__type='PERSONAL').first()

            tx = AssetTransaction.objects.create(
                account=account,
                to_address=to_address,
                amount=int(amount),
                nonce=int(user_op_data['nonce'], 16),
                type=TransactionType.EXPENSE,
                status=TransactionStatus.READY, # 즉시 전송 대기 상태
                user_op_data=user_op_data
            )

            return _success(
                data={"tx_id": tx.id},
                message="송금 요청이 성공적으로 접수되었습니다. 릴레이어가 곧 처리합니다."
            )
        except Exception as e:
            return _error(str(e))

class WalletInfoView(APIView):
    """
    스마트 계정의 권한(세션 키 등)을 설정하기 위해 
    사용자의 본 키로 UserOperation에 서명하여 전송하는 API.
    개인 및 공동 서명 지갑의 권한 부여 로직을 통합 관리하는 엔드포인트입니다.
    """
    permission_classes = [permissions.IsAuthenticated, HasWalletPermission]

    def post(self, request, *args, **kwargs):
        # 데이터 검증 (기존 시리얼라이저 활용)
        serializer = RegisterSessionKeySerializer(data=request.data)
        if not serializer.is_valid():
            return _error("입력 데이터가 유효하지 않습니다.", "INVALID_INPUT")

        validated_data = serializer.validated_data
        password = validated_data.get("password")
        session_key_address = validated_data.get("session_key_address")
        duration_hours = validated_data.get("duration_hours", 1)

        try:
            # 서비스 레이어 호출 (Authorize 개념으로 통합)
            user_op_hash = authorize_service(
                user=request.user,
                password=password,
                session_key_address=session_key_address,
                duration_hours=duration_hours
            )

            # 성공 응답
            return _success(
                data={"user_op_hash": user_op_hash},
                message="권한 부여(Authorize) 요청이 번들러에게 성공적으로 전송되었습니다.",
                status_code=status.HTTP_202_ACCEPTED
            )

        except ValueError as e:
            return _error(str(e), "AUTH_FAILED", status.HTTP_401_UNAUTHORIZED)
        except Exception as e:
            return _error(f"권한 부여 처리 중 오류가 발생했습니다: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
