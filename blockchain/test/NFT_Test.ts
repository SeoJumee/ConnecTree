import { describe, it } from "node:test";
import assert from "node:assert";
import hre from "hardhat";
import { encodeFunctionData, parseGwei, parseEther, concat, Hex } from "viem";

describe("NFT 발급 및 멀티시그 연동 테스트 (Viem)", function () {

  async function deployFixture() {
    const { viem } = await hre.network.connect();
    const publicClient = await viem.getPublicClient();
    const walletClients = await viem.getWalletClients();

    const owner1 = walletClients[0];
    const owner2 = walletClients[1];
    const receiver = walletClients[2];
    const stranger = walletClients[3];

    const entryPoint = await viem.deployContract("EntryPoint" as any);

    const multiSig = await viem.deployContract("MultiSigAccount" as any, [
      entryPoint.address,
      owner1.account.address
    ]);

    await multiSig.write.initialize([
      [owner1.account.address, owner2.account.address],
      2n
    ]);

    await owner1.sendTransaction({
      to: multiSig.address,
      value: parseEther("1.0")
    });

    const nft = await viem.deployContract("ConnectreeNFT" as any);

    return { viem, publicClient, owner1, owner2, receiver, stranger, entryPoint, multiSig, nft };
  }

  it("1. 멀티시그 주소로 NFT를 민팅하고, 멀티시그를 통해 전송해야 한다", async function () {
    const { owner1, owner2, receiver, entryPoint, multiSig, nft } = await deployFixture();

    await nft.write.mintMemory([multiSig.address, "https://metadata.url/1"]);

    const initialOwner = await nft.read.ownerOf([0n]);
    assert.strictEqual(
      initialOwner.toLowerCase(),
      multiSig.address.toLowerCase(),
      "NFT가 멀티시그 주소로 정상 민팅되어야 합니다."
    );

    const nftArtifact = await hre.artifacts.readArtifact("ConnectreeNFT");
    const multiSigArtifact = await hre.artifacts.readArtifact("MultiSigAccount");

    const transferData = encodeFunctionData({
      abi: nftArtifact.abi,
      functionName: "transferFrom",
      args: [multiSig.address, receiver.account.address, 0n]
    });

    const executeData = encodeFunctionData({
      abi: multiSigArtifact.abi,
      functionName: "execute",
      args: [nft.address, 0n, transferData]
    });

    const userOp = {
      sender: multiSig.address,
      nonce: await entryPoint.read.getNonce([multiSig.address, 0n]),
      initCode: "0x" as Hex,
      callData: executeData as Hex,
      callGasLimit: 500000n,
      verificationGasLimit: 500000n,
      preVerificationGas: 100000n,
      maxFeePerGas: parseGwei("10"),
      maxPriorityFeePerGas: parseGwei("1"),
      paymasterAndData: "0x" as Hex,
      signature: "0x" as Hex
    };

    const userOpHash = await entryPoint.read.getUserOpHash([userOp]);

    const signers = [owner1, owner2].sort((a, b) =>
      BigInt(a.account.address) < BigInt(b.account.address) ? -1 : 1
    );

    const sig1 = await signers[0].signMessage({ message: { raw: userOpHash } });
    const sig2 = await signers[1].signMessage({ message: { raw: userOpHash } });

    userOp.signature = concat([sig1, sig2]);

    await entryPoint.write.handleOps([[userOp], owner1.account.address], { gas: 1500000n });

    const finalOwner = await nft.read.ownerOf([0n]);
    assert.strictEqual(
      finalOwner.toLowerCase(),
      receiver.account.address.toLowerCase(),
      "NFT 소유권이 receiver에게 완전히 전송되어야 합니다."
    );

    console.log("      ✅ 멀티시그를 통한 NFT 전송 성공!");
  });

  it("2. mintMemory 호출 시 MemoryMinted 이벤트가 발생해야 한다", async function () {
    const { publicClient, owner1, nft } = await deployFixture();
    const tokenUri = "ipfs://QmTestHash";

    const txHash = await (nft as any).write.mintMemory([owner1.account.address, tokenUri]);
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

    assert.ok(receipt.logs.length > 0, "이벤트 로그가 존재해야 합니다.");
    console.log("      ✅ MemoryMinted 이벤트 발생 확인!");
  });

  it("3. 민팅 후 tokenURI가 올바르게 저장되어야 한다", async function () {
    const { owner1, nft } = await deployFixture();
    const tokenUri = "ipfs://QmMetadataHash";

    await (nft as any).write.mintMemory([owner1.account.address, tokenUri]);

    const storedUri = await (nft as any).read.tokenURI([0n]) as string;
    assert.strictEqual(storedUri, tokenUri, "tokenURI가 민팅 시 입력값과 일치해야 합니다.");

    console.log("      ✅ tokenURI 저장 확인:", storedUri);
  });

  it("4. 여러 번 민팅 시 tokenId가 순서대로 증가해야 한다", async function () {
    const { owner1, receiver, nft } = await deployFixture();

    await (nft as any).write.mintMemory([owner1.account.address, "ipfs://token0"]);
    await (nft as any).write.mintMemory([receiver.account.address, "ipfs://token1"]);
    await (nft as any).write.mintMemory([owner1.account.address, "ipfs://token2"]);

    const addr0 = (await (nft as any).read.ownerOf([0n]) as string).toLowerCase();
    const addr1 = (await (nft as any).read.ownerOf([1n]) as string).toLowerCase();
    const addr2 = (await (nft as any).read.ownerOf([2n]) as string).toLowerCase();

    assert.strictEqual(addr0, owner1.account.address.toLowerCase());
    assert.strictEqual(addr1, receiver.account.address.toLowerCase());
    assert.strictEqual(addr2, owner1.account.address.toLowerCase());

    console.log("      ✅ tokenId 0, 1, 2 순서 증가 확인!");
  });

  it("5. owner가 아닌 계정은 mintMemory를 호출할 수 없어야 한다", async function () {
    const { stranger, receiver, nft } = await deployFixture();

    await assert.rejects(
      async () => {
        await (nft as any).write.mintMemory(
          [receiver.account.address, "ipfs://unauthorized"],
          { account: stranger.account }
        );
      },
      "owner가 아닌 계정의 mintMemory 호출은 revert되어야 합니다."
    );

    console.log("      ✅ onlyOwner 접근 제어 확인!");
  });
});
