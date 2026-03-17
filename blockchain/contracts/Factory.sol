// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@account-abstraction/contracts/samples/SimpleAccountFactory.sol";
import "./Account.sol";
import "@account-abstraction/contracts/core/EntryPoint.sol";

/**
 * @title AccountFactory
 * @dev Account(CA)를 안전하고 저렴하게(CREATE2, Proxy) 배포하는 공장입니다.
 */
contract AccountFactory is SimpleAccountFactory {

    constructor(IEntryPoint _entryPoint) SimpleAccountFactory(_entryPoint) {}

}