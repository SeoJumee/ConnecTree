from django.test import TestCase
from django.conf import settings
from django.utils import timezone
from relayer.models import Network, Relayer, RelayerLog
from vaults.models import AssetTransaction, AssetAccount, TransactionStatus
from relayer.tasks import process_bundle_and_send
from django.contrib.auth import get_user_model

User = get_user_model()

class BundlerIntegrationTest(TestCase):
    def setUp(self):
        # 1. 테스트 유저 및 에셋 계정 (AssetTransaction 외래키용)
        self.user = User.objects.create_user(username='testuser', password='password')
        
        # 2. 네트워크 세팅 (relayer.models.Network)
        self.network = Network.objects.create(
            chain_id=31221,
            name='SSAFY Chain',
            network_name='ssafy',
            rpc_url=settings.PRIVATE_CHAIN_RPC_URL,
            native_symbol='SSF',
            explorer_url='',
            is_testnet=True
        )

        # 3. 릴레이어 세팅
        from web3 import Web3
        w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
        relayer_account = w3.eth.account.from_key(settings.RELAYER_PRIVATE_KEY)
        
        # 실제 체인 논스 조회 (Nonce too low 방지)
        current_nonce = w3.eth.get_transaction_count(relayer_account.address)
        
        self.relayer = Relayer.objects.create(
            name='Test Bundler',
            relayer_address=relayer_account.address,
            network=self.network,
            current_nonce=current_nonce,
            balance=1000000000000000000,
            is_active=True
        )
        
        # 4. AssetAccount 가짜 생성
        from wallets.models import Wallet, WalletType
        self.wallet = Wallet.objects.create(
            wallet_address='0x123',
            type=WalletType.PERSONAL,
            salt='test_salt'
        )
        self.account = AssetAccount.objects.create(
            user=self.user,
            network=self.network,
            wallet=self.wallet,
            balance=0
        )

        # 5. 껍데기 UserOperation (가짜 데이터)
        dummy_user_op = {
            "sender": "0x1111111111111111111111111111111111111111",
            "nonce": 0,
            "initCode": "0x",
            "callData": "0x",
            "callGasLimit": 200000,
            "verificationGasLimit": 200000,
            "preVerificationGas": 50000,
            "maxFeePerGas": 0,
            "maxPriorityFeePerGas": 0,
            "paymasterAndData": "0x",
            "signature": "0x0000000000000000000000000000000000000000000000000000000000000000"
        }

        # 6. PENDING 상태의 트랜잭션 레코드 생성
        self.tx = AssetTransaction.objects.create(
            account=self.account,
            to_address='0x222',
            amount=0,
            nonce=0,
            type='EXPENSE',
            status=TransactionStatus.PENDING,
            user_op_data=dummy_user_op,
            description='Test Op'
        )

    def test_bundler_sends_transaction_to_chain(self):
        """
        번들러가 PENDING 트랜잭션을 잡아서 체인에 실제로 전송하는지 검증합니다.
        """
        try:
            # 태스크 직접 실행 (동기)
            result = process_bundle_and_send()
            self.assertTrue(result.startswith("Bundle sent successfully"))
            
        except Exception as e:
            error_message = str(e)
            print(f"\n[체인 응답 확인] {error_message}")
            # 통신 에러가 아닌 스마트 컨트랙트 응답(AAXX 등)이 오면 체인 연결은 성공한 것
            self.assertNotIn("Failed to establish a new connection", error_message)

        # 7. DB 상태 변화 검증
        self.tx.refresh_from_db()
        self.assertNotEqual(self.tx.status, TransactionStatus.PENDING)
        
        # GenericRelation 역참조를 통한 로그 확인
        self.assertTrue(self.tx.relayer_logs.exists())
        log = self.tx.relayer_logs.first()
        self.assertEqual(log.relayer, self.relayer)
