import "dotenv/config";
import express from "express";
import {PriceService} from "./price-service";
import {RebalanceService} from "./rebalance-service";
import {loadRebalanceDeadband, loadVaultSnapshot} from "./config";

const app = express();
const port = Number(process.env.PORT) || 3000;

const priceService = new PriceService();
const rebalanceService = new RebalanceService();

app.get("/health", (_req, res) => {
  res.json({status: "ok"});
});

app.get("/rebalance-preview", async (_req, res) => {
  try {
    const vault = loadVaultSnapshot();
    const deadband = loadRebalanceDeadband();
    const prices = await priceService.getPrices();
    const actions = rebalanceService.calculate(vault, prices, deadband);

    res.json({
      vault,
      prices,
      deadband,
      actions,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({error: "failed_to_compute_rebalance"});
  }
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Vault backend API listening on port ${port}`);
});

