// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@account-abstraction/contracts/core/BasePaymaster.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title ServicePaymaster
 * @dev 사용자의 SSF 토큰을 받고 가스비를 대신 내주는 페이마스터입니다.
 */
contract ServicePaymaster is BasePaymaster {
    IERC20 public immutable ssfToken;
    uint256 public constant TOKEN_PER_ETH = 1; // 1:1 환율 가정 (조정 가능)

    constructor(IEntryPoint _entryPoint, address _ssfToken) BasePaymaster(_entryPoint) {
        ssfToken = IERC20(_ssfToken);
    }

    /**
     * @dev 가스 대납 전 검증: 사용자가 SSF 토큰을 충분히 가지고 있는지 확인
     */
    function _validatePaymasterUserOp(UserOperation calldata userOp, bytes32 /*userOpHash*/, uint256 maxCost)
    internal view override returns (bytes memory context, uint256 validationData) {
        // 실제 서비스에서는 여기서 사용자의 토큰 잔액이나 서명을 확인합니다.
        // 지금은 흐름 테스트를 위해 성공(0)을 반환합니다.
        return (abi.encode(userOp.sender, maxCost), 0);
    }

    /**
     * @dev 트랜잭션 종료 후: 사용자의 지갑에서 SSF 토큰을 실제로 인출
     */
    function _postOp(PostOpMode mode, bytes calldata context, uint256 actualGasCost) internal override {
        (address sender, uint256 maxCost) = abi.decode(context, (address, uint256));
        
        // 실제 소모된 가스비만큼 사용자의 SSF 토큰을 페이마스터가 가져갑니다.
        // 주의: 사용자가 페이마스터에게 미리 'approve'를 해두어야 합니다.
        if (mode != PostOpMode.postOpReverted) {
            ssfToken.transferFrom(sender, address(this), actualGasCost * TOKEN_PER_ETH);
        }
    }
}
