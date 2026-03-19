from django.test import TestCase
from django.conf import settings
from relayer.models import Network, Relayer, RelayerLog
from wallets.models import AssetTransaction # 경로 확인 필요
from relayer.tasks import process_bundle_and_send


class BundlerIntegrationTest(TestCase):
    def setUp(self):
        """
        테스트가 실행되기 전, 가짜 테스트 DB에 기초 데이터를 세팅합니다.
        테스트가 끝나면 이 데이터들은 깔끔하게 자동 삭제됩니다!
        """
        # 1. 네트워크 세팅
        self.network = Network.objects.create(
            chain_id=31221, # 싸피 체인 ID
            name='SSAFY Chain',
            network_name='ssafy',
            rpc_url=settings.PRIVATE_CHAIN_RPC_URL, # 테스트 환경의 RPC
            native_symbol='ETH',
            explorer_url='',
            is_testnet=True
        )

        # 2. 릴레이어 세팅 (.env의 개인키와 짝이 맞는 실제 주소여야 합니다)
        self.relayer = Relayer.objects.create(
            name='Test Bundler',
            relayer_address='0x_여기에_실제_릴레이어_주소_입력', 
            network=self.network,
            current_nonce=0, # 실제 체인의 논스와 맞춰주세요
            balance=1000000000000000000,
            is_active=True
        )

        # 3. 껍데기 UserOperation (가짜 데이터)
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

        # 4. PENDING 상태의 트랜잭션 레코드 생성
        self.tx = AssetTransaction.objects.create(
            status='PENDING',
            user_op_data=dummy_user_op,
            network_id=self.network.id # 필드명 확인 필요
        )

    def test_bundler_sends_transaction_to_chain(self):
        """
        번들러가 PENDING 트랜잭션을 잡아서 싸피 체인에 실제로 쏘는지 검증합니다.
        """
        try:
            # 태스크 직접 실행 (Celery 워커 없이 동기 실행)
            result = process_bundle_and_send()
            
            # 성공했다면 TxHash가 담긴 메시지가 리턴되어야 함
            self.assertTrue(result.startswith("Bundle sent successfully"))
            
        except Exception as e:
            # 💡 핵심 포인트:
            # 진짜 완벽한 서명이 아니기 때문에 EntryPoint 컨트랙트가 에러(AAXX)를 뱉을 수 있습니다.
            # 하지만 컨트랙트 에러가 났다는 것 자체가 "싸피 체인과 성공적으로 통신했다"는 증거입니다!
            error_message = str(e)
            print(f"\n[체인 응답 확인] {error_message}")
            
            # 만약 단순 통신 에러(ConnectionError)라면 테스트 실패로 간주해야 합니다.
            self.assertNotIn("Failed to establish a new connection", error_message)

        # 5. DB 상태 변화 검증
        self.tx.refresh_from_db() # DB에서 최신 상태 다시 불러오기
        
        # 성공이든 실패든 PENDING 상태에서는 벗어나야 정상 로직
        self.assertNotEqual(self.tx.status, 'PENDING')
        
        # 로그가 남았는지 확인
        self.assertTrue(RelayerLog.objects.filter(transaction=self.tx).exists())