import { parseEther, getAddress, type Hex } from "viem";
import hre, { network } from "hardhat";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

dotenv.config();

async function main() {
  const { viem } = await network.connect();
  const [deployer] = await viem.getWalletClients();
  const publicClient = await viem.getPublicClient();
  const chainId = await publicClient.getChainId();
  
  console.log(`\n🚀 [Hardhat 3] 배포 시도 시작! (Chain ID: ${chainId})`);
  console.log(`📍 배포자 주소: ${deployer.account.address}`);

  const ssfTokenAddress = process.env.SSF_TOKEN_ADDRESS as `0x${string}`;
  const STANDARD_ENTRYPOINT_V06 = "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789";
  let entryPointAddress: `0x${string}`;

  async function isDeployed(address: string | undefined): Promise<boolean> {
    if (!address) return false;
    try {
      const code = await publicClient.getBytecode({ address: address as `0x${string}` });
      return code !== undefined && code !== "0x";
    } catch (e) {
      return false;
    }
  }

  // 1. EntryPoint 배포 시도
  console.log("1. EntryPoint 배포 시도...");
  if (await isDeployed(process.env.ENTRYPOINT_ADDRESS)) {
      entryPointAddress = getAddress(process.env.ENTRYPOINT_ADDRESS!);
      console.log(`✅ EntryPoint 이미 배포됨: ${entryPointAddress}`);
  } else {
    try {
        const entryPoint = await viem.deployContract("EntryPoint" as any, []);
        entryPointAddress = entryPoint.address;
        console.log(`✅ EntryPoint 배포 성공: ${entryPointAddress}`);
    } catch (e) {
        console.log("⚠️ EntryPoint 직접 배포 실패 (이미 있거나 권한 부족). 표준 주소 사용 시도...");
        entryPointAddress = STANDARD_ENTRYPOINT_V06;
    }
  }

  // 2. AccountFactory 배포
  let factoryAddress: `0x${string}`;
  console.log("2. AccountFactory 배포 시도...");
  if (await isDeployed(process.env.FACTORY_ADDRESS)) {
      factoryAddress = getAddress(process.env.FACTORY_ADDRESS!);
      console.log(`✅ AccountFactory 이미 배포됨: ${factoryAddress}`);
  } else {
      const factory = await viem.deployContract("AccountFactory", [entryPointAddress]);
      factoryAddress = factory.address;
      console.log(`✅ AccountFactory 배포 성공: ${factoryAddress}`);
  }

  // 3. ServicePaymaster 배포
  let paymasterAddress: `0x${string}`;
  console.log("3. ServicePaymaster 배포 시도...");
  if (await isDeployed(process.env.PAYMASTER_ADDRESS)) {
      paymasterAddress = getAddress(process.env.PAYMASTER_ADDRESS!);
      console.log(`✅ ServicePaymaster 이미 배포됨: ${paymasterAddress}`);
  } else {
      const paymaster = await viem.deployContract("ServicePaymaster", [
        entryPointAddress,
        ssfTokenAddress
      ]);
      paymasterAddress = paymaster.address;
      console.log(`✅ ServicePaymaster 배포 성공: ${paymasterAddress}`);
      
      // 가스비 예치 (신규 배포시에만 시도)
      console.log("3-1. 페이마스터 예치금 설정 시도...");
      try {
        await (paymaster as any).write.deposit({ value: parseEther("0.1") });
        console.log("✅ 예치 로직 통과 (0.1 ETH)");
      } catch (e) {
        console.log("⚠️ 예치 실패 (무시하고 진행)");
      }
  }

  // 4. OffChainGatekeeper 배포
  let gatekeeperAddress: `0x${string}`;
  console.log("4. OffChainGatekeeper 배포 시도...");
  if (await isDeployed(process.env.GATEKEEPER_ADDRESS)) {
      gatekeeperAddress = getAddress(process.env.GATEKEEPER_ADDRESS!);
      console.log(`✅ OffChainGatekeeper 이미 배포됨: ${gatekeeperAddress}`);
  } else {
      // 초기 머클 루트(empty tree root)와 CID
      const initialRoot = "0x0000000000000000000000000000000000000000000000000000000000000000" as Hex;
      const initialCid = "QmDefaultCID";
      const gatekeeper = await viem.deployContract("OffChainGatekeeper", [initialRoot, initialCid]);
      gatekeeperAddress = gatekeeper.address;
      console.log(`✅ OffChainGatekeeper 배포 성공: ${gatekeeperAddress}`);
  }

  const deploymentData = {
    network: hre.network.name,
    chainId: chainId.toString(),
    deployer: deployer.account.address,
    contracts: {
      EntryPoint: entryPointAddress,
      AccountFactory: factoryAddress,
      ServicePaymaster: paymasterAddress,
      OffChainGatekeeper: gatekeeperAddress
    },
    deployedAt: new Date().toISOString()
  };

  const filePath = path.join(process.cwd(), "deployed-addresses.json");
  fs.writeFileSync(filePath, JSON.stringify(deploymentData, null, 2));
  console.log(`\n📄 배포 주소가 저장되었습니다: ${filePath}`);

  console.log("\n--- 배포 결과 ---");
  console.log(`EntryPoint: ${entryPointAddress}`);
  console.log(`Factory: ${factoryAddress}`);
  console.log(`Paymaster: ${paymasterAddress}`);
  console.log(`Gatekeeper: ${gatekeeperAddress}`);
  console.log("------------------\n");
}

main().catch((error) => {
  console.error("\n❌ 결국 실패:");
  console.error(error.message);
  process.exit(1);
});
