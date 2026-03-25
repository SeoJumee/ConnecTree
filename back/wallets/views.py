from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from wallets.serializers import RegisterSessionKeySerializer
from wallets.services import authorize_service
from wallets.permissions import HasWalletPermission

def success(data=None, message="success", status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)

def error(message="error", error_code="ERROR", status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": error_code, "message": message}, status=status_code)

class AuthorizeView(APIView):
    """
    스마트 계정의 권한(세션 키 등)을 설정하기 위해 
    사용자의 본 키로 UserOperation에 서명하여 전송하는 API.
    개인 및 공동 서명 지갑의 권한 부여 로직을 통합 관리하는 엔드포인트입니다.
    """
    permission_classes = [IsAuthenticated, HasWalletPermission]

    def post(self, request, *args, **kwargs):
        # 데이터 검증 (기존 시리얼라이저 활용)
        serializer = RegisterSessionKeySerializer(data=request.data)
        if not serializer.is_valid():
            return error(message="입력 데이터가 유효하지 않습니다.", error_code="INVALID_INPUT")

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
            return success(
                data={"user_op_hash": user_op_hash},
                message="권한 부여(Authorize) 요청이 번들러에게 성공적으로 전송되었습니다.",
                status_code=status.HTTP_202_ACCEPTED
            )

        except ValueError as e:
            # 비밀번호 불일치 등
            return error(message=str(e), error_code="AUTH_FAILED", status_code=status.HTTP_401_UNAUTHORIZED)
        except Exception as e:
            # 기타 에러
            return error(message=f"권한 부여 처리 중 오류가 발생했습니다: {str(e)}", status_code=status.HTTP_500_INTERNAL_SERVER_ERROR)
