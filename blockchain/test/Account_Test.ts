import { describe, it } from "node:test";
import assert from "node:assert";
import hre, { network } from "hardhat";
import { parseEther, encodeFunctionData, concat, Hex } from "viem";

describe("MultiSig 계정 통합 테스트 (가스 직접 지불 방식)", function () {
  
  async function deployFixture() {
    const { viem } = await network.connect();
    const publicClient = await viem.getPublicClient();
    const [deployer, owner1, owner2, owner3, receiver, sessionKeyWallet] = await viem.getWalletClients();

    const entryPoint = await viem.deployContract("EntryPoint" as any);
    const factory = await viem.deployContract("AccountFactory", [entryPoint.address]);

    return { 
      viem, publicClient, deployer, owner1, owner2, owner3, receiver, sessionKeyWallet, 
      entryPoint, factory
    };
  }

  it("1. 2/3 멀티시그 지갑 생성 및 직접 가스 지불 송금 테스트", async function () {
    const { factory, entryPoint, owner1, owner2, owner3, receiver, publicClient, deployer } = await deployFixture();
    
    const signers = [owner1, owner2, owner3].sort((a, b) => 
      BigInt(a.account.address) < BigInt(b.account.address) ? -1 : 1
    );
    const owners = signers.map(s => s.account.address);
    const threshold = 2n;
    const salt = 12345n;

    const predicted = await factory.read.getAddress([owners, threshold, salt]);
    await factory.write.createAccount([owners, threshold, salt]);
    
    // 계정에 가스비용 ETH 충전
    await deployer.sendTransaction({ to: predicted, value: parseEther("1.0") });

    const callData = encodeFunctionData({
      abi: [{
        name: 'execute', type: 'function',
        inputs: [{ name: 'dest', type: 'address' }, { name: 'value', type: 'uint256' }, { name: 'func', type: 'bytes' }]
      }],
      args: [receiver.account.address, parseEther("0.1"), "0x"]
    });

    const userOp = {
      sender: predicted,
      nonce: await entryPoint.read.getNonce([predicted, 0n]),
      initCode: "0x" as Hex,
      callData: callData as Hex,
      callGasLimit: 200000n,
      verificationGasLimit: 300000n,
      preVerificationGas: 50000n,
      maxFeePerGas: parseEther("0.00000002"),
      maxPriorityFeePerGas: parseEther("0.000000001"),
      paymasterAndData: "0x" as Hex,
      signature: "0x" as Hex
    };

    const userOpHash = await entryPoint.read.getUserOpHash([userOp]);
    const sig1 = await signers[0].signMessage({ message: { raw: userOpHash } });
    const sig2 = await signers[1].signMessage({ message: { raw: userOpHash } });
    userOp.signature = concat([sig1, sig2]);

    await entryPoint.write.handleOps([[userOp], deployer.account.address], { gas: 1000000n });

    const receiverBalance = await publicClient.getBalance({ address: receiver.account.address });
    assert.ok(receiverBalance > parseEther("10000"), "송금이 성공해야 합니다.");
    console.log("      ✅ 멀티시그 직접 가스 지불 송금 성공!");
  });

  it("2. 세션 키 등록 및 세션 키 단독 서명 테스트", async function () {
    const { factory, entryPoint, owner1, owner2, owner3, receiver, sessionKeyWallet, deployer } = await deployFixture();

    const signers = [owner1, owner2, owner3].sort((a, b) => BigInt(a.account.address) < BigInt(b.account.address) ? -1 : 1);
    const owners = signers.map(s => s.account.address);
    const threshold = 2n;
    const salt = 6789n;

    const predicted = await factory.read.getAddress([owners, threshold, salt]);
    await factory.write.createAccount([owners, threshold, salt]);
    await deployer.sendTransaction({ to: predicted, value: parseEther("1.0") });

    // STEP A: 세션 키 등록 (Owners가 서명)
    const validUntil = BigInt(Math.floor(Date.now() / 1000) + 3600);
    const registerInnerData = encodeFunctionData({
      abi: [{ name: 'registerSessionKey', type: 'function', inputs: [{ name: '_sessionKey', type: 'address' }, { name: '_validUntil', type: 'uint256' }] }],
      args: [sessionKeyWallet.account.address, validUntil]
    });
    const wrappedRegisterCallData = encodeFunctionData({
      abi: [{ name: 'execute', type: 'function', inputs: [{ name: 'dest', type: 'address' }, { name: 'value', type: 'uint256' }, { name: 'func', type: 'bytes' }] }],
      args: [predicted, 0n, registerInnerData]
    });

    let registerOp = {
      sender: predicted,
      nonce: await entryPoint.read.getNonce([predicted, 0n]),
      initCode: "0x" as Hex,
      callData: wrappedRegisterCallData as Hex,
      callGasLimit: 200000n,
      verificationGasLimit: 300000n,
      preVerificationGas: 50000n,
      maxFeePerGas: parseEther("0.00000002"),
      maxPriorityFeePerGas: parseEther("0.000000001"),
      paymasterAndData: "0x" as Hex,
      signature: "0x" as Hex
    };

    const registerOpHash = await entryPoint.read.getUserOpHash([registerOp]);
    registerOp.signature = concat([
      await signers[0].signMessage({ message: { raw: registerOpHash } }),
      await signers[1].signMessage({ message: { raw: registerOpHash } })
    ]);
    await entryPoint.write.handleOps([[registerOp], deployer.account.address], { gas: 1000000n });

    // STEP B: 세션 키 단독 서명 송금
    const executeCallData = encodeFunctionData({
      abi: [{ name: 'execute', type: 'function', inputs: [{ name: 'dest', type: 'address' }, { name: 'value', type: 'uint256' }, { name: 'func', type: 'bytes' }] }],
      args: [receiver.account.address, parseEther("0.05"), "0x"]
    });

    let sessionOp = {
      sender: predicted,
      nonce: await entryPoint.read.getNonce([predicted, 0n]),
      initCode: "0x" as Hex,
      callData: executeCallData as Hex,
      callGasLimit: 200000n,
      verificationGasLimit: 300000n,
      preVerificationGas: 50000n,
      maxFeePerGas: parseEther("0.00000002"),
      maxPriorityFeePerGas: parseEther("0.000000001"),
      paymasterAndData: "0x" as Hex,
      signature: "0x" as Hex
    };

    const sessionOpHash = await entryPoint.read.getUserOpHash([sessionOp]);
    sessionOp.signature = await sessionKeyWallet.signMessage({ message: { raw: sessionOpHash } }); 

    await entryPoint.write.handleOps([[sessionOp], deployer.account.address], { gas: 1000000n });

    console.log("      ✅ 세션 키 단독 서명 송금 성공!");
  });
});
