import type {VaultSnapshot} from "./types";

const parseNumberEnv = (key: string, defaultValue: number): number => {
  const raw = process.env[key];
  if (raw === undefined) {
    return defaultValue;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : defaultValue;
};

export const loadRebalanceDeadband = (): number => {
  return parseNumberEnv("REBALANCE_DEADBAND", 0.01);
};

export const loadVaultSnapshot = (): VaultSnapshot => {
  const targetUSDC = parseNumberEnv("TARGET_USDC", 0.5);
  const targetSOL = parseNumberEnv("TARGET_SOL", 0.35);
  const targetJTO = parseNumberEnv("TARGET_JTO", 0.15);

  return {
    vaultPubkey: process.env.VAULT_PROGRAM_ID ?? "VaU1t11111111111111111111111111111111111111",
    totalAssetsUsd: parseNumberEnv("VAULT_TOTAL_ASSETS_USD", 100_000),
    performanceFeeBps: parseNumberEnv("PERFORMANCE_FEE_BPS", 200),
    managementFeeBps: parseNumberEnv("MANAGEMENT_FEE_BPS", 100),
    currentAllocation: {
      USDC: 0.7,
      SOL: 0.2,
      JTO: 0.1,
    },
    targetAllocation: {
      USDC: targetUSDC,
      SOL: targetSOL,
      JTO: targetJTO,
    },
  };
};

