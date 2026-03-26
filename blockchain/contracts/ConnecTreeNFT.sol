// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ConnecTreeNFT
 * @notice ERC-721 NFT for ConnecTree vault milestone achievements.
 *         Only the contract owner (relayer) may mint tokens.
 */
contract ConnecTreeNFT is ERC721URIStorage, Ownable {
    uint256 private _nextTokenId;

    event NFTMinted(uint256 indexed tokenId, address indexed to, string tokenURI);

    constructor() ERC721("ConnecTreeNFT", "CTNFT") Ownable(msg.sender) {}

    /**
     * @notice Mint a new NFT to `to` with the given IPFS URI.
     * @param to          Recipient address (vault address or member wallet)
     * @param tokenURI_   IPFS URI (ipfs://<CID>) pointing to the metadata JSON
     * @return tokenId    The newly minted token ID
     */
    function mint(address to, string calldata tokenURI_) external onlyOwner returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURI_);
        emit NFTMinted(tokenId, to, tokenURI_);
        return tokenId;
    }
}
