# relayer/tasks.py
from celery import shared_task
from django.db import transaction
from django.conf import settings
from django.utils import timezone
from web3 import Web3
# 지갑 앱의 트랜잭션 모델 (경로에 맞게 수정 필요)
from wallets.models import Relayer, Network, RelayerLog
from vaults.models import AssetTransaction 
from utils.utils import get_abi

@shared_task
def process_bundle_and_send():
    # 1. Web3 및 컨트랙트 세팅
    w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
    entry_point = w3.eth.contract(
        address=settings.ENTRY_POINT_ADDRESS, 
        abi=get_abi(settings.ENTRY_POINT_ABI_PATH)
    )

    # 2. 릴레이어 DB Lock (동시성 제어)
    with transaction.atomic():
        relayer = Relayer.objects.select_for_update().filter(is_active=True).first()
        
        if not relayer:
            return "활성화된 릴레이어가 없습니다."

        # 3. PENDING 상태의 트랜잭션 최대 10개 수집
        pending_txs = AssetTransaction.objects.filter(
            status='PENDING'
        ).order_by('created_at')[:10]

        if not pending_txs:
            return "대기 중인 트랜잭션이 없습니다."

        # UserOperation 배열 추출 (JSONField로 저장되어 있다고 가정)
        user_ops = [tx.user_op_data for tx in pending_txs]

        try:
            # 4. handleOps 트랜잭션 구성
            raw_tx = entry_point.functions.handleOps(
                user_ops, 
                relayer.relayer_address
            ).build_transaction({
                'from': relayer.relayer_address,
                'nonce': relayer.current_nonce,
                'gas': 5000000, # 여러 건 처리용 넉넉한 가스 리밋
                'gasPrice': 0,  # 프라이빗 체인 가스비 무료 세팅
                'chainId': relayer.network.chain_id
            })

            # 5. 서명 및 전송
            signed_tx = w3.eth.account.sign_transaction(raw_tx, settings.RELAYER_PRIVATE_KEY)
            tx_hash = w3.eth.send_raw_transaction(signed_tx.rawTransaction)
            
            # 영수증 대기
            receipt = w3.eth.wait_for_transaction_receipt(tx_hash)

            # 6. 릴레이어 상태 업데이트
            relayer.current_nonce += 1
            relayer.save()

            # 7. 트랜잭션 결과 및 로그 반영
            for tx in pending_txs:
                tx.status = 'SUCCESS'
                tx.tx_hash = tx_hash.hex()
                tx.save()
                
                RelayerLog.objects.create(
                    transaction=tx,
                    relayer_address=relayer.relayer_address,
                    relayer_nonce=relayer.current_nonce - 1,
                    gas_used=receipt.gasUsed,
                    sent_at=timezone.now()
                )
                
            return f"Bundle sent successfully. TxHash: {tx_hash.hex()}"

        except Exception as e:
            error_msg = str(e)
            print(f"Bundler Error: {error_msg}")
            
            # 실패 처리 로직
            for tx in pending_txs:
                tx.status = 'FAIL'
                tx.save()
                
                RelayerLog.objects.create(
                    transaction=tx,
                    relayer_address=relayer.relayer_address,
                    relayer_nonce=relayer.current_nonce,
                    gas_used=0,
                    error_msg=error_msg,
                    sent_at=timezone.now()
                )
            raise e