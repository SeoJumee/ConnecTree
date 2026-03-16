// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title OffChainGatekeeper
 * @dev 머클 루트와 마스터 CID를 관리하고 사용자의 접근 권한을 수학적으로 검증합니다.
 */
contract OffChainGatekeeper is Ownable {
    bytes32 public merkleRoot;
    string public masterCid;

    event DataUpdated(bytes32 indexed newRoot, string newCid);
    event AccessVerified(address indexed user, string cid);

    constructor(bytes32 _initialRoot, string memory _initialCid) Ownable(msg.sender) {
        merkleRoot = _initialRoot;
        masterCid = _initialCid;
    }

    /**
     * @notice 관리자가 새로운 권한 목록(루트)과 데이터 목록(CID)을 업데이트합니다.
     * @param _newRoot 새로운 머클 루트
     * @param _newCid 새로운 마스터 CID
     */
    function updateMetadata(bytes32 _newRoot, string memory _newCid) external onlyOwner {
        merkleRoot = _newRoot;
        masterCid = _newCid;
        emit DataUpdated(_newRoot, _newCid);
    }

    /**
     * @notice 사용자가 머클 프루프를 제출하여 권한을 검증받고 마스터 CID를 획득합니다.
     * @param proof 사용자가 서버로부터 받아온 머클 프루프(형제 노드 해시 리스트)
     * @return string 검증 성공 시 마스터 CID 반환
     */
    function verifyAndGetMasterCid(bytes32[] calldata proof) external view returns (string memory) {
        bytes32 leaf = keccak256(abi.encodePacked(msg.sender));

        bool isValid = MerkleProof.verify(proof, merkleRoot, leaf);
        
        require(isValid, "Gatekeeper: Access denied. Invalid proof.");

        return masterCid;
    }
}