# relayer/tasks.py
from celery import shared_task
from django.db import transaction
from django.conf import settings
from django.utils import timezone
from web3 import Web3
from relayer.models import Relayer, Network, RelayerLog
from vaults.models import AssetTransaction, TransactionStatus
from utils.utils import get_abi

@shared_task
def process_bundle_and_send():
    # 1. Web3 및 컨트랙트 세팅
    w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
    entry_point = w3.eth.contract(
        address=Web3.to_checksum_address(settings.ENTRY_POINT_ADDRESS), 
        abi=get_abi(settings.ENTRY_POINT_ABI_PATH)
    )

    # 2. 릴레이어 DB Lock (동시성 제어)
    with transaction.atomic():
        relayer = Relayer.objects.select_for_update().filter(is_active=True).first()
        
        if not relayer:
            return "활성화된 릴레이어가 없습니다."

        # 3. PENDING 상태의 트랜잭션 최대 10개 수집
        pending_txs = AssetTransaction.objects.filter(
            status=TransactionStatus.PENDING
        ).order_by('created_at')[:10]

        if not pending_txs:
            return "대기 중인 트랜잭션이 없습니다."

        # UserOperation 배열 추출
        user_ops = [tx.user_op_data for tx in pending_txs]
        
        # 릴레이어 논스 동기화 (Chain과 DB 정합성 체크)
        chain_nonce = w3.eth.get_transaction_count(relayer.relayer_address)
        if relayer.current_nonce < chain_nonce:
            relayer.current_nonce = chain_nonce
            relayer.save()

        try:
            # 4. 가스비 설정 (Dynamic Gas Price)
            try:
                gas_price = w3.eth.gas_price
            except:
                gas_price = 0

            # 5. 전송 전 시뮬레이션 (Simulation)
            # eth_call을 통해 handleOps가 성공할지 미리 확인합니다.
            try:
                entry_point.functions.handleOps(
                    user_ops, 
                    relayer.relayer_address
                ).call({'from': relayer.relayer_address})
            except Exception as sim_e:
                error_msg = f"Simulation Failed: {str(sim_e)}"
                print(error_msg)
                # 시뮬레이션 실패 시, 전체를 실패 처리하거나 
                # 나중에 개별 트랜잭션 검증 로직을 추가할 수 있습니다.
                # 여기서는 일단 안전을 위해 중단하고 로그를 남깁니다.
                for tx in pending_txs:
                    tx.status = TransactionStatus.FAILED
                    tx.save()
                    RelayerLog.objects.create(
                        content_object=tx,
                        relayer=relayer,
                        relayer_nonce=relayer.current_nonce,
                        gas_used=0,
                        error_msg=error_msg,
                        sent_at=timezone.now()
                    )
                return error_msg

            # 6. handleOps 트랜잭션 빌드
            raw_tx = entry_point.functions.handleOps(
                user_ops, 
                relayer.relayer_address
            ).build_transaction({
                'from': relayer.relayer_address,
                'nonce': relayer.current_nonce,
                'gas': 5000000, # TODO: estimate_gas로 변경 가능
                'gasPrice': gas_price,
                'chainId': relayer.network.chain_id
            })

            # 7. 서명 및 전송
            signed_tx = w3.eth.account.sign_transaction(raw_tx, settings.RELAYER_PRIVATE_KEY)
            tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
            
            # 8. 트랜잭션 전송 중 상태로 우선 변경 (Atomic 블록 밖에서 영수증 대기 가능하게)
            for tx in pending_txs:
                tx.status = TransactionStatus.RELAYING
                tx.tx_hash = tx_hash.hex()
                tx.save()

            # 영수증 대기 (Timeout 설정 가능)
            receipt = w3.eth.wait_for_transaction_receipt(tx_hash)

            # 9. 결과 반영
            relayer.current_nonce += 1
            relayer.save()

            for tx in pending_txs:
                tx.status = TransactionStatus.SUCCESS
                tx.save()
                
                RelayerLog.objects.create(
                    content_object=tx,
                    relayer=relayer,
                    tx_hash=tx_hash.hex(),
                    relayer_nonce=relayer.current_nonce - 1,
                    gas_used=receipt.gasUsed,
                    sent_at=timezone.now()
                )
                
            return f"Bundle sent successfully. TxHash: {tx_hash.hex()}"

        except Exception as e:
            error_msg = str(e)
            print(f"Bundler Error: {error_msg}")
            
            for tx in pending_txs:
                tx.status = TransactionStatus.FAILED
                tx.save()
                
                RelayerLog.objects.create(
                    content_object=tx,
                    relayer=relayer,
                    relayer_nonce=relayer.current_nonce,
                    gas_used=0,
                    error_msg=error_msg,
                    sent_at=timezone.now()
                )
            raise e