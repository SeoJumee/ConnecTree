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

  // 0. 기존 배포 데이터 로드
  const filePath = path.join(process.cwd(), "deployed-addresses.json");
  let deployedData: any = { contracts: {} };
  if (fs.existsSync(filePath)) {
    deployedData = JSON.parse(fs.readFileSync(filePath, "utf8"));
    console.log("📄 기존 배포 기록을 불러왔습니다.");
  }

  const ssfTokenAddress = (process.env.SSF_TOKEN_ADDRESS || deployer.account.address) as `0x${string}`;
  const STANDARD_ENTRYPOINT_V06 = "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789";
  let entryPointAddress: `0x${string}`;

  async function isDeployed(address: string | undefined): Promise<boolean> {
    console.log('어드레스 주소: ${address}')
    if (!address || address === "0x0000000000000000000000000000000000000000") return false;
    try {
      const code = await publicClient.getBytecode({ address: address as `0x${string}` });
      return code !== undefined && code !== "0x";
    } catch (e) {
      return false;
    }
  }

  // 1. EntryPoint 배포 시도
  console.log("1. EntryPoint 배포 시도...");
  const existingEP = deployedData.contracts?.EntryPoint;
  if (await isDeployed(existingEP)) {
      entryPointAddress = getAddress(existingEP);
      console.log(`✅ EntryPoint 이미 배포됨: ${entryPointAddress}`);
  } else {
    try {
        const entryPoint = await viem.deployContract("EntryPoint" as any, []);
        entryPointAddress = entryPoint.address;
        console.log(`✅ EntryPoint 배포 성공: ${entryPointAddress}`);
    } catch (e) {
        console.log("⚠️ EntryPoint 직접 배포 실패. 표준 주소 사용 시도...");
        entryPointAddress = STANDARD_ENTRYPOINT_V06;
    }
  }

  // 2. AccountFactory 배포
  let factoryAddress: `0x${string}`;
  console.log("2. AccountFactory 배포 시도...");
  const existingFactory = deployedData.contracts?.AccountFactory;
  if (await isDeployed(existingFactory)) {
      factoryAddress = getAddress(existingFactory);
      console.log(`✅ AccountFactory 이미 배포됨: ${factoryAddress}`);
  } else {
      const factory = await viem.deployContract("AccountFactory", [entryPointAddress]);
      factoryAddress = factory.address;
      console.log(`✅ AccountFactory 배포 성공: ${factoryAddress}`);
  }

  // 3. ServicePaymaster 배포
  let paymasterAddress: `0x${string}`;
  console.log("3. ServicePaymaster 배포 시도...");
  const existingPaymaster = deployedData.contracts?.ServicePaymaster;
  if (await isDeployed(existingPaymaster)) {
      paymasterAddress = getAddress(existingPaymaster);
      console.log(`✅ ServicePaymaster 이미 배포됨: ${paymasterAddress}`);
  } else {
      const paymaster = await viem.deployContract("ServicePaymaster", [
        entryPointAddress,
        ssfTokenAddress
      ]);
      paymasterAddress = paymaster.address;
      console.log(`✅ ServicePaymaster 배포 성공: ${paymasterAddress}`);
      
      console.log("3-1. 페이마스터 예치금 설정 시도...");
      try {
        await (paymaster as any).write.deposit({ value: parseEther("0.1") });
        console.log("✅ 예치 성공 (0.1 ETH)");
      } catch (e) {
        console.log("⚠️ 예치 실패 (무시하고 진행)");
      }
  }

  // 4. OffChainGatekeeper 배포
  let gatekeeperAddress: `0x${string}`;
  console.log("4. OffChainGatekeeper 배포 시도...");
  const existingGatekeeper = deployedData.contracts?.OffChainGatekeeper;
  if (await isDeployed(existingGatekeeper)) {
      gatekeeperAddress = getAddress(existingGatekeeper);
      console.log(`✅ OffChainGatekeeper 이미 배포됨: ${gatekeeperAddress}`);
  } else {
      const initialRoot = "0x0000000000000000000000000000000000000000000000000000000000000000" as Hex;
      const initialCid = "QmDefaultCID";
      const gatekeeper = await viem.deployContract("OffChainGatekeeper", [initialRoot, initialCid]);
      gatekeeperAddress = gatekeeper.address;
      console.log(`✅ OffChainGatekeeper 배포 성공: ${gatekeeperAddress}`);
  }

  // 5. ConnectreeNFT 배포
  let nftAddress: `0x${string}`;
    console.log("5. ConnectreeNFT 배포 시도...");
    const existingNFT = deployedData.contracts?.ConnectreeNFT;
    if (await isDeployed(existingNFT)) {
        nftAddress = getAddress(existingNFT);
        console.log(`✅ ConnectreeNFT 이미 배포됨: ${nftAddress}`);
    } else {
        const nft = await viem.deployContract("ConnectreeNFT" as any);
        nftAddress = nft.address;
        deployedData.contracts.ConnectreeNFT = nftAddress;
        console.log(`✅ ConnectreeNFT 배포 성공: ${nftAddress}`);
  }


  // 최종 데이터 업데이트 및 저장
  const finalDeploymentData = {
    network: hre.network.name,
    chainId: chainId.toString(),
    deployer: deployer.account.address,
    contracts: {
      EntryPoint: entryPointAddress,
      AccountFactory: factoryAddress,
      ServicePaymaster: paymasterAddress,
      OffChainGatekeeper: gatekeeperAddress,
      ConnectreeNFT: nftAddress
    },
    deployedAt: new Date().toISOString()
  };

  fs.writeFileSync(filePath, JSON.stringify(finalDeploymentData, null, 2));
  console.log(`\n📄 배포 주소가 업데이트되었습니다: ${filePath}`);

  console.log("\n--- 배포 결과 ---");
  console.log(`EntryPoint: ${entryPointAddress}`);
  console.log(`Factory: ${factoryAddress}`);
  console.log(`Paymaster: ${paymasterAddress}`);
  console.log(`Gatekeeper: ${gatekeeperAddress}`);
  console.log(`ConnectreeNFT: ${nftAddress}`);
  console.log("------------------\n");
}

main().catch((error) => {
  console.error("\n❌ 배포 중 치명적 오류 발생:");
  console.error(error.message);
  process.exit(1);
});
