import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("ConnectreeNFTModule", (m) => {
  const nft = m.contract("ConnectreeNFT");
  return { nft };
});
