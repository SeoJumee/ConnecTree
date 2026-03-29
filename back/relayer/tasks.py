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
                # 번들 시뮬레이션 실패 시, 개별 트랜잭션 단위로 재시뮬레이션하여 문제 식별
                successful_ops = []
                successful_txs = []
                
                for i, tx in enumerate(pending_txs):
                    try:
                        # 개별 시뮬레이션 시도
                        entry_point.functions.handleOps([user_ops[i]], relayer.relayer_address).call({'from': relayer.relayer_address})
                        successful_ops.append(user_ops[i])
                        successful_txs.append(tx)
                    except Exception as individual_e:
                        # 실패한 트랜잭션만 즉시 FAILED 처리하고 로그 남김
                        tx.status = TransactionStatus.FAILED
                        tx.save()
                        error_msg = f"Individual Simulation Failed: {str(individual_e)}"
                        RelayerLog.objects.create(
                            content_object=tx, 
                            relayer=relayer, 
                            error_msg=error_msg,
                            relayer_nonce=relayer.current_nonce,
                            gas_used=0,
                            sent_at=timezone.now()
                        )
                
                # 하나도 성공하지 못한 경우 에러 반환
                if not successful_txs:
                    return f"Bundle Simulation Failed and no individual transactions succeeded: {str(e)}"
                
                # 성공한 트랜잭션들로 번들 재구성
                user_ops = successful_ops
                pending_txs = successful_txs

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
                    content_object=tx, 
                    relayer=relayer, 
                    tx_hash=tx_hash.hex(),
                    relayer_nonce=relayer.current_nonce - 1,
                    gas_used=receipt.gasUsed, 
                    sent_at=timezone.now()
                )
            return f"Bundle sent. Hash: {tx_hash.hex()}"

        except Exception as e:
            for tx in pending_txs:
                tx.status = TransactionStatus.FAILED
                tx.save()
            return f"Relayer Error: {str(e)}"

@shared_task
def fund_welcome_tokens_task(target_wallet_address, amount=100):
    """
    신규 가입 유저에게 웰컴 토큰(SSF)을 지급하는 비동기 작업
    """
    w3 = Web3(Web3.HTTPProvider(settings.PRIVATE_CHAIN_RPC_URL))
    ssf_address = getattr(settings, 'SSF_TOKEN_ADDRESS', None)
    relayer_priv_key = getattr(settings, 'RELAYER_PRIVATE_KEY', None)

    if not ssf_address or not relayer_priv_key:
        return "Config missing: SSF_TOKEN_ADDRESS or RELAYER_PRIVATE_KEY"

    # ERC20 최소 ABI (SSF 토큰 전송용)
    ERC20_ABI = [
        {
            "constant": False,
            "inputs": [{"name": "_to", "type": "address"}, {"name": "_value", "type": "uint256"}],
            "name": "transfer",
            "outputs": [{"name": "", "type": "bool"}],
            "type": "function"
        }
    ]

    try:
        relayer_account = w3.eth.account.from_key(relayer_priv_key)
        token_contract = w3.eth.contract(address=Web3.to_checksum_address(ssf_address), abi=ERC20_ABI)
        
        # 0 소수점 규칙 준수: 정수 그대로 사용 (100 SSF)
        amount_int = int(amount)
        
        tx = token_contract.functions.transfer(
            Web3.to_checksum_address(target_wallet_address), 
            amount_int
        ).build_transaction({
            'from': relayer_account.address,
            'nonce': w3.eth.get_transaction_count(relayer_account.address, 'pending'),
            'gas': 150000, # ERC-20 전송에 넉넉한 가스 한도
            'gasPrice': w3.eth.gas_price,
            'chainId': int(settings.CHAIN_ID) if hasattr(settings, 'CHAIN_ID') and settings.CHAIN_ID else w3.eth.chain_id
        })

        signed_tx = w3.eth.account.sign_transaction(tx, relayer_priv_key)
        tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
        
        return f"Welcome tokens (100 SSF) sent to {target_wallet_address}. Tx: {tx_hash.hex()}"
    except Exception as e:
        return f"Failed to fund welcome tokens: {str(e)}"
