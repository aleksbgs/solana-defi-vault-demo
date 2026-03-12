import {RebalanceService} from "./rebalance-service";
import type {VaultSnapshot, PriceMap} from "./types";

describe("RebalanceService", () => {
  const prices: PriceMap = {
    USDC: 1,
    SOL: 100,
    JTO: 2,
  };

  it("returns empty actions when allocations are within deadband", () => {
    const service = new RebalanceService();
    const vault: VaultSnapshot = {
      vaultPubkey: "VaU1t1111111111111111111111111111111111111",
      totalAssetsUsd: 100_000,
      performanceFeeBps: 200,
      managementFeeBps: 100,
      currentAllocation: {
        USDC: 0.50,
        SOL: 0.30,
        JTO: 0.20,
      },
      targetAllocation: {
        USDC: 0.505,
        SOL: 0.295,
        JTO: 0.20,
      },
    };

    const actions = service.calculate(vault, prices, 0.01);
    expect(actions).toHaveLength(0);
  });

  it("creates BUY and SELL actions when deviation exceeds deadband", () => {
    const service = new RebalanceService();
    const vault: VaultSnapshot = {
      vaultPubkey: "VaU1t1111111111111111111111111111111111111",
      totalAssetsUsd: 100_000,
      performanceFeeBps: 200,
      managementFeeBps: 100,
      currentAllocation: {
        USDC: 0.70,
        SOL: 0.20,
        JTO: 0.10,
      },
      targetAllocation: {
        USDC: 0.50,
        SOL: 0.35,
        JTO: 0.15,
      },
    };

    const actions = service.calculate(vault, prices, 0.01);

    // expect at least one BUY and one SELL action
    expect(actions.some((a) => a.action === "BUY")).toBe(true);
    expect(actions.some((a) => a.action === "SELL")).toBe(true);
  });
});

