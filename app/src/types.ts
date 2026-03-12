
export type AssetSymbol = "USDC" | "SOL" | "JTO";

export type PriceMap = Record<AssetSymbol, number>;

export interface VaultSnapshot {
  vaultPubkey: string;
  totalAssetsUsd: number;
  performanceFeeBps: number;
  managementFeeBps: number;
  currentAllocation: Record<AssetSymbol, number>; // fractions in [0,1]
  targetAllocation: Record<AssetSymbol, number>;
}

export interface RebalanceAction {
  asset: AssetSymbol;
  action: "BUY" | "SELL";
  amountUsd: number;
}
