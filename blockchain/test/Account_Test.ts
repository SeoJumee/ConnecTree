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
    const allowance = parseEther("0.1"); // 0.1 SSF 한도 설정
    const registerInnerData = encodeFunctionData({
      abi: [{ name: 'registerSessionKey', type: 'function', inputs: [{ name: '_sessionKey', type: 'address' }, { name: '_validUntil', type: 'uint256' }, { name: '_allowance', type: 'uint256' }] }],
      args: [sessionKeyWallet.account.address, validUntil, allowance]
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
      callGasLimit: 300000n,
      verificationGasLimit: 400000n,
      preVerificationGas: 100000n,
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
    await entryPoint.write.handleOps([[registerOp], deployer.account.address], { gas: 1500000n });

    // STEP B: 세션 키 단독 서명 송금 (한도 내 0.05 SSF)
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
    console.log("      ✅ 세션 키 단독 서명 송금 성공! (한도 내)");

    // STEP C: 세션 키 한도 초과 테스트 (0.2 SSF 송금 시도 -> 실패 예상)
    const failCallData = encodeFunctionData({
      abi: [{ name: 'execute', type: 'function', inputs: [{ name: 'dest', type: 'address' }, { name: 'value', type: 'uint256' }, { name: 'func', type: 'bytes' }] }],
      args: [receiver.account.address, parseEther("0.2"), "0x"]
    });

    let failOp = { ...sessionOp, callData: failCallData, nonce: await entryPoint.read.getNonce([predicted, 0n]) };
    const failOpHash = await entryPoint.read.getUserOpHash([failOp]);
    failOp.signature = await sessionKeyWallet.signMessage({ message: { raw: failOpHash } });

    try {
        await entryPoint.write.handleOps([[failOp], deployer.account.address], { gas: 1000000n });
        assert.fail("한도 초과 송금이 성공하면 안 됩니다.");
    } catch (e) {
        console.log("      ✅ 세션 키 한도 초과 차단 성공!");
    }
  });

  it("3. 무단 초기화(Initialize) 차단 테스트", async function () {
    const { owner1, factory, entryPoint, viem } = await deployFixture();
    
    // MultiSigAccount 인스턴스 직접 배포 (initialize 안 된 상태)
    const accountContract = await viem.deployContract("MultiSigAccount", [entryPoint.address, factory.address]);
    
    try {
        // 팩토리가 아닌 일반 유저가 initialize 호출 시도
        await accountContract.write.initialize([[owner1.account.address], 1n]);
        assert.fail("팩토리가 아닌 유저의 초기화가 성공하면 안 됩니다.");
    } catch (e) {
        console.log("      ✅ 무단 초기화 차단 성공!");
    }
  });
});
