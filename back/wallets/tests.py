from unittest.mock import patch
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from django.contrib.auth import get_user_model
from wallets.models import Wallet, WalletMember

User = get_user_model()

class AuthorizeViewTest(APITestCase):
    def setUp(self):
        # 1. 테스트 유저 생성
        self.user = User.objects.create_user(
            username='testuser', 
            password='password123', 
            email='test@test.com'
        )
        self.client.force_authenticate(user=self.user)
        
        # 2. 테스트용 지갑 및 멤버 레코드 생성
        self.wallet = Wallet.objects.create(
            wallet_address='0x' + '1' * 40,
            type='PERSONAL',
            salt='12345'
        )
        self.member = WalletMember.objects.create(
            wallet=self.wallet,
            user=self.user,
            signer_address='0x' + '2' * 40,
            encrypted_priv_key='{"address": "...", "crypto": "...", "id": "...", "version": 3}',
            role='OWNER'
        )
        self.url = reverse('wallet-authorize')

    @patch('wallets.views.authorize_service')
    def test_authorize_success(self, mock_service):
        """
        성공 시나리오: 유효한 데이터를 전송하면 202 코드를 반환해야 함.
        """
        mock_service.return_value = "0x" + "a" * 64 # 가짜 UserOpHash
        
        data = {
            "password": "correct_password",
            "session_key_address": "0x" + "3" * 40,
            "duration_hours": 1
        }
        
        response = self.client.post(self.url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_202_ACCEPTED)
        self.assertIn('user_op_hash', response.data)
        self.assertEqual(response.data['user_op_hash'], mock_service.return_value)

    def test_authorize_invalid_address(self):
        """
        실패 시나리오: 잘못된 지갑 주소 형식일 경우 400 에러.
        """
        data = {
            "password": "any",
            "session_key_address": "invalid-eth-address"
        }
        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_authorize_no_wallet_permission(self):
        """
        실패 시나리오: 지갑이 없는 유저가 호출할 경우 403 Forbidden (HasWalletPermission 검증).
        """
        new_user = User.objects.create_user(username='no_wallet', password='password')
        self.client.force_authenticate(user=new_user)
        
        data = {
            "password": "any",
            "session_key_address": "0x" + "3" * 40
        }
        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    @patch('wallets.views.authorize_service')
    def test_authorize_wrong_password(self, mock_service):
        """
        실패 시나리오: 서비스 레이어에서 ValueError 발생 시 401 Unauthorized.
        """
        error_msg = "비밀번호가 일치하지 않거나 지갑 정보를 복호화할 수 없습니다."
        mock_service.side_effect = ValueError(error_msg)
        
        data = {
            "password": "wrong_password",
            "session_key_address": "0x" + "3" * 40
        }
        response = self.client.post(self.url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data['error'], error_msg)
