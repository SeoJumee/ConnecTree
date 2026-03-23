from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from . import selectors, services
from .serializers import WalletCreateSerializer, WalletSerializer


def _success(data, message, status_code=status.HTTP_200_OK):
    return Response({"status": "success", "data": data, "message": message}, status=status_code)


def _error(error_code, message, status_code=status.HTTP_400_BAD_REQUEST):
    return Response({"status": "error", "error_code": error_code, "message": message}, status=status_code)


class WalletView(APIView):
    """
    POST /api/v1/wallets   — 지갑 생성
    GET  /api/v1/wallets   — 내 지갑 목록
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        wallets = selectors.get_my_wallets(user=request.user)
        return _success(WalletSerializer(wallets, many=True).data, "지갑 목록 조회 완료")

    def post(self, request):
        serializer = WalletCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        wallet = services.create_wallet(
            user=request.user,
            user_password=serializer.validated_data['password'],
        )
        return _success(
            WalletSerializer(wallet).data,
            "지갑 생성 완료",
            status.HTTP_201_CREATED,
        )
