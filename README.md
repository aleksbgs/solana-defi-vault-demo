
## Solana DeFi Vault Demo

Institutional-style DeFi vault demo built with **Solana + Rust + Anchor** and a small **TypeScript backend automation loop**.

The goal of this repo is to show:
- **Anchor programs** (accounts, instructions, IDL-friendly layout)
- **Vault accounting** (share-based deposits, fees)
- **Backend automation** (off-chain rebalancing logic)
- **System design for DeFi vaults** (on-chain core + off-chain brain)

---

### High-level architecture

- **On-chain program (`defi_vault`)**
  - Owns the persistent **vault account**.
  - Stores:
    - `authority` – vault manager.
    - `total_assets` – total value of assets in the vault.
    - `total_shares` – number of vault shares issued.
    - `performance_fee_bps` – performance fee in basis points (e.g. 200 = 2%).
    - `management_fee_bps` – annual management fee in basis points (e.g. 100 = 1%).
  - Exposes instructions:
    - **`initialize_vault`** – creates the vault and sets parameters (authority + fee configuration).
    - **`deposit`** – updates `total_assets` and `total_shares` using share-based accounting.

- **Off-chain backend (`app/`)**
  - Reads (in this demo: mocks) on-chain vault state and market prices.
  - Computes:
    - current portfolio allocation,
    - desired target allocation,
    - whether and how the vault should **rebalance**.
  - Produces an execution plan (BUY/SELL per asset, sized in USD) that, in a real system, would be sent to a DEX/RFQ router.

---

### On-chain: Anchor vault program

The program lives in `programs/defi_vault` and uses Anchor 0.29.

Key ideas:
- **Vault state**:
  - A single `Vault` account with fields:
    - `authority: Pubkey`
    - `total_assets: u64`
    - `total_shares: u64`
    - `performance_fee_bps: u16`
    - `management_fee_bps: u16`
  - `Vault::LEN` explicitly defines the serialized account size.

- **Initialization (`initialize_vault`)**
  - Initializes the `Vault` account.
  - Sets:
    - `authority`
    - `performance_fee_bps`
    - `management_fee_bps`
  - Other values (assets/shares) start at zero.

- **Deposits (`deposit`)**
  - Implements a simple but realistic logic:
    - The first depositor receives **1:1 shares** for their deposit amount.
    - Subsequent depositors receive shares proportional to the current NAV:
      - `shares = amount * total_shares / total_assets`
  - Uses **checked arithmetic** and a custom `ErrorCode::MathOverflow` to avoid overflows.
  - In a production protocol, this is where you would additionally:
    - move SPL tokens (USDC),
    - enforce access control,
    - emit events for indexers.

This part of the repo serves as a minimal but clear example of **on-chain vault accounting in Anchor**.

---

### Off-chain: TypeScript automation loop

The backend lives in `app/` and represents a simplified “rebalancing daemon”:

- **`types.ts`**
  - `AssetSymbol` (`"USDC" | "SOL" | "JTO"`).
  - `PriceMap` – prices per asset.
  - `VaultSnapshot` – mirrors core on-chain fields plus:
    - `totalAssetsUsd`
    - `currentAllocation` (fractions per asset, 0–1)
    - `targetAllocation`
  - `RebalanceAction`:
    - `asset`
    - `action: "BUY" | "SELL"`
    - `amountUsd`

- **`price-service.ts`**
  - `PriceService.getPrices(): Promise<PriceMap>`:
    - Currently returns mock prices (`USDC`, `SOL`, `JTO`).
    - In production this would call oracles (e.g. Pyth) or aggregators (Jupiter, Orca, etc.).

- **`rebalance-service.ts`**
  - `RebalanceService.calculate(vault: VaultSnapshot, prices: PriceMap, deadband: number): RebalanceAction[]`:
    - Compares `currentAllocation` and `targetAllocation`.
    - If the diff for an asset is smaller than the **deadband**, it is ignored.
    - For larger deviations it generates:
      - `BUY` if the share should increase.
      - `SELL` if the share should decrease.
    - `amountUsd = |diff| * vault.totalAssetsUsd`.
  - This models a simple but realistic **rebalance policy engine**.

- **`index.ts` (batch mode)**
  - Loads a `VaultSnapshot` and deadband from environment variables (`config.ts`).
  - Fetches prices and computes a rebalance plan once, then exits.

- **`server.ts` (long-running API)**
  - Express HTTP API that:
    - exposes `GET /health` for liveness checks,
    - exposes `GET /rebalance-preview` which:
      - loads config from env,
      - fetches prices,
      - returns the computed actions as JSON.

This part of the repo demonstrates how to build an **off-chain “brain” that manages a DeFi vault**.

---

### Getting started

**Prerequisites**
- Rust + Cargo
- Solana CLI
- Anchor CLI
- Node.js + pnpm/npm/yarn

#### 1. Build Anchor program

```bash
anchor build
```

#### 2. Run TypeScript backend demo (batch mode)

```bash
cd app
npm install
npx ts-node src/index.ts
```

Or, compiled TypeScript:

```bash
cd app
npm install
npx tsc
node dist/index.js
```

The output shows:
- the current vault snapshot,
- mock prices,
- the generated rebalance plan (BUY/SELL per asset, in USD).

#### 3. Run long-lived backend API locally

```bash
make env       # create .env from .env.example if needed
make docker-build
make docker-up
```

This will start the backend API in Docker on `http://localhost:3000`.

You can hit:

- `GET http://localhost:3000/health`
- `GET http://localhost:3000/rebalance-preview`

There is also a `postman_collection.json` in the repo that you can import into Postman.

---

### Example output (screenshot-friendly)

Tipičan output backend-a (batch moda ili `GET /rebalance-preview`) izgleda ovako:

```bash
Vault snapshot: {
  vaultPubkey: 'VaU1t1111111111111111111111111111111111111',
  totalAssetsUsd: 100000,
  performanceFeeBps: 200,
  managementFeeBps: 100,
  currentAllocation: { USDC: 0.7, SOL: 0.2, JTO: 0.1 },
  targetAllocation: { USDC: 0.5, SOL: 0.35, JTO: 0.15 }
}
Prices: { USDC: 1, SOL: 140, JTO: 2.5 }
Rebalance plan: [
  { asset: 'USDC', action: 'SELL', amountUsd: 19999.999999999996 },
  { asset: 'SOL', action: 'BUY', amountUsd: 14999.999999999996 },
  { asset: 'JTO', action: 'BUY', amountUsd: 4999.999999999999 }
]
```

---

### Design decisions

- **Share-based vault accounting**
  - Instead of tracking user balances directly, the vault uses a standard pattern:
    - the vault tracks total `total_assets` and `total_shares`,
    - users own shares that represent a proportional claim on the assets.
  - This is the industry standard for DeFi vaults (Yearn, Enzyme, etc.).

- **Explicit fee parameters**
  - `performance_fee_bps` and `management_fee_bps` live in on-chain state.
  - This cleanly separates:
    - the **economics of the protocol** (how fees are computed),
    - from **off-chain logic** (who calls harvest, when fees are collected).

- **Off-chain rebalancing with deadband**
  - Rebalancing is not triggered for small deviations (< 1% by default).
  - This avoids unnecessary churn and trading costs.
  - In a production system this would typically be driven by a scheduler (cron/keeper) plus an execution layer (DEXs, RFQ).

- **Separation of concerns**
  - On-chain program:
    - minimal, deterministic, focused on **state + rules**.
  - Off-chain backend:
    - flexible, easily evolvable, focused on **policy + orchestration**.

---

### Possible extensions

If you want to extend this demo:
- Add real **SPL token accounts** and token transfer logic.
- Add a **withdraw** instruction with share burning.
- Integrate a real oracle such as **Pyth** in the backend service.
- Extend the HTTP API (Express/Fastify) into a full management/control plane for vault rebalancing.

---

### Tech stack

- **On-chain**
  - Solana
  - Rust
  - Anchor

- **Off-chain**
  - TypeScript
  - Node.js
