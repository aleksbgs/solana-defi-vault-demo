
import "dotenv/config";
import {PriceService} from "./price-service";
import {RebalanceService} from "./rebalance-service";
import {loadRebalanceDeadband, loadVaultSnapshot} from "./config";

async function main() {
  const priceService = new PriceService();
  const rebalanceService = new RebalanceService();

  const vault = loadVaultSnapshot();
  const deadband = loadRebalanceDeadband();

  const prices = await priceService.getPrices();
  const actions = rebalanceService.calculate(vault, prices, deadband);

  console.log("Vault snapshot:", vault);
  console.log("Prices:", prices);
  console.log("Rebalance plan:", actions);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
