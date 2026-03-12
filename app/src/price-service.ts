
import type {AssetSymbol, PriceMap} from "./types";

export class PriceService {
  async getPrices(): Promise<PriceMap> {
    const prices: PriceMap = {
      USDC: 1,
      SOL: 140,
      JTO: 2.5,
    };
    return prices;
  }
}
