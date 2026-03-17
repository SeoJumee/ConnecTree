// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@account-abstraction/contracts/samples/SimpleAccount.sol";
import "@account-abstraction/contracts/core/EntryPoint.sol";

/**
 * @title Account
 * @dev 사용자의 자산을 보관하고, EOA의 서명을 검증하여 트랜잭션을 실행하는 CA입니다.
 */
contract Account is SimpleAccount {
    
    constructor(IEntryPoint anEntryPoint) SimpleAccount(anEntryPoint) {}

}