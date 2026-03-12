
import type {AssetSymbol, RebalanceAction, VaultSnapshot, PriceMap} from "./types";

export class RebalanceService {
  /**
   * Based on current vs target allocation, decides which assets to buy/sell.
   * Returns a list of actions expressed in USD.
   */
  calculate(
    vault: VaultSnapshot,
    prices: PriceMap,
    deadband: number = 0.01,
  ): RebalanceAction[] {
    const actions: RebalanceAction[] = [];

    (["USDC", "SOL", "JTO"] as AssetSymbol[]).forEach((asset) => {
      const current = vault.currentAllocation[asset] ?? 0;
      const target = vault.targetAllocation[asset] ?? 0;

      const diff = target - current;
      if (Math.abs(diff) < deadband) {
        // below the deadband threshold we skip rebalancing this asset
        return;
      }

      const amountUsd = Math.abs(diff) * vault.totalAssetsUsd;
      const action: RebalanceAction = {
        asset,
        action: diff > 0 ? "BUY" : "SELL",
        amountUsd,
      };
      actions.push(action);
    });

    return actions;
  }
}
