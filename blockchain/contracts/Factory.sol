// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import "@openzeppelin/contracts/utils/Create2.sol";
import "./MultiSigAccount.sol";

/**
 * @title AccountFactory
 * @dev MultiSigAccount를 안전하고 저렴하게(CREATE2, Proxy) 배포하는 공장입니다.
 */
contract AccountFactory {
    MultiSigAccount public immutable accountImplementation;

    constructor(IEntryPoint _entryPoint) {
        accountImplementation = new MultiSigAccount(_entryPoint, address(this));
    }

    /**
     * @dev 새로운 멀티시그 계정을 생성합니다.
     */
    function createAccount(address[] memory owners, uint256 threshold, uint256 salt) public returns (MultiSigAccount proxy) {
        address addr = getAddress(owners, threshold, salt);
        uint256 codeSize = addr.code.length;
        if (codeSize > 0) {
            return MultiSigAccount(payable(addr));
        }
        proxy = MultiSigAccount(payable(new ERC1967Proxy{salt: bytes32(salt)}(
            address(accountImplementation),
            abi.encodeCall(MultiSigAccount.initialize, (owners, threshold))
        )));
    }

    /**
     * @dev 생성될 계정의 주소를 예측합니다.
     */
    function getAddress(address[] memory owners, uint256 threshold, uint256 salt) public view returns (address) {
        return Create2.computeAddress(bytes32(salt), keccak256(abi.encodePacked(
            type(ERC1967Proxy).creationCode,
            abi.encode(address(accountImplementation), abi.encodeCall(MultiSigAccount.initialize, (owners, threshold)))
        )));
    }
}
