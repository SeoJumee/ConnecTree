# relayer/tasks.py
from celery import shared_task
from django.db import transaction
from django.conf import settings
from django.utils import timezone
from web3 import Web3
from relayer.models import Relayer, Network, RelayerLog
from vaults.models import AssetTransaction, TransactionStatus
from utils.utils import get_abi

def hex_to_bytes(data):
    if isinstance(data, str) and data.startswith('0x'):
        return Web3.to_bytes(hexstr=data)
    return data

def hex_to_int(data):
    if isinstance(data, str) and data.startswith('0x'):
        return int(data, 16)
    return data

def format_user_op(op_dict):
    """DB에 저장된 hex 문자열 데이터를 컨트랙트 호출용 포맷으로 변환"""
    return {
        'sender': Web3.to_checksum_address(op_dict['sender']),
        'nonce': hex_to_int(op_dict['nonce']),
        'initCode': hex_to_bytes(op_dict['initCode']),
        'callData': hex_to_bytes(op_dict['callData']),
        'callGasLimit': hex_to_int(op_dict['callGasLimit']),
        'verificationGasLimit': hex_to_int(op_dict['verificationGasLimit']),
        'preVerificationGas': hex_to_int(op_dict['preVerificationGas']),
        'maxFeePerGas': hex_to_int(op_dict['maxFeePerGas']),
        'maxPriorityFeePerGas': hex_to_int(op_dict['maxPriorityFeePerGas']),
        'paymasterAndData': hex_to_bytes(op_dict['paymasterAndData']),
        'signature': hex_to_bytes(op_dict['signature'])
    }

@shared_task
def process_bundle_and_send():
    w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
    entry_point_addr = Web3.to_checksum_address(settings.ENTRY_POINT_ADDRESS)
    entry_point = w3.eth.contract(address=entry_point_addr, abi=get_abi(settings.ENTRY_POINT_ABI_PATH))

    with transaction.atomic():
        relayer = Relayer.objects.select_for_update().filter(is_active=True).first()
        if not relayer: return "No active relayer"

        # READY 상태 트랜잭션 수집
        pending_txs = list(AssetTransaction.objects.filter(status=TransactionStatus.READY).order_by('created_at')[:10])
        if not pending_txs: return "No ready transactions"

        # 컨트랙트 규격에 맞게 변환
        user_ops = [format_user_op(tx.user_op_data) for tx in pending_txs]
        
        # 릴레이어 논스 동기화
        chain_nonce = w3.eth.get_transaction_count(relayer.relayer_address, 'pending')
        relayer.current_nonce = max(relayer.current_nonce, chain_nonce)

        try:
            gas_price = w3.eth.gas_price
            
            # 전체 번들 시뮬레이션
            try:
                entry_point.functions.handleOps(user_ops, relayer.relayer_address).call({'from': relayer.relayer_address})
            except Exception as e:
                # 시뮬레이션 실패 시, 개별 트랜잭션 확인 로직 (간소화)
                # 여기서는 우선 로그를 남기고 개별 트랜잭션을 분석할 수 있도록 상태 유지
                error_msg = f"Bundle Simulation Failed: {str(e)}"
                for tx in pending_txs:
                    tx.status = TransactionStatus.FAILED
                    tx.save()
                    RelayerLog.objects.create(content_object=tx, relayer=relayer, error_msg=error_msg)
                return error_msg

            # 실제 전송
            raw_tx = entry_point.functions.handleOps(user_ops, relayer.relayer_address).build_transaction({
                'from': relayer.relayer_address,
                'nonce': relayer.current_nonce,
                'gas': 5000000,
                'gasPrice': gas_price,
                'chainId': relayer.network.chain_id
            })

            signed_tx = w3.eth.account.sign_transaction(raw_tx, settings.RELAYER_PRIVATE_KEY)
            tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
            
            for tx in pending_txs:
                tx.status = TransactionStatus.RELAYING
                tx.tx_hash = tx_hash.hex()
                tx.save()

            receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=60)
            
            relayer.current_nonce += 1
            relayer.save()

            for tx in pending_txs:
                tx.status = TransactionStatus.SUCCESS if receipt.status == 1 else TransactionStatus.FAILED
                tx.save()
                RelayerLog.objects.create(
                    content_object=tx, relayer=relayer, tx_hash=tx_hash.hex(),
                    gas_used=receipt.gasUsed, sent_at=timezone.now()
                )
            return f"Bundle sent. Hash: {tx_hash.hex()}"

        except Exception as e:
            for tx in pending_txs:
                tx.status = TransactionStatus.FAILED
                tx.save()
            return f"Relayer Error: {str(e)}"
