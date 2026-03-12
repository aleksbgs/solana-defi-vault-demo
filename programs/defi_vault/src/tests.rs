#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_deposit_first_user_1to1_shares() {
        let mut vault = Vault {
            authority: Pubkey::default(),
            total_assets: 0,
            total_shares: 0,
            performance_fee_bps: 200,
            management_fee_bps: 100,
        };

        let amount: u64 = 1_000;

        let shares_to_mint = if vault.total_shares == 0 || vault.total_assets == 0 {
            amount
        } else {
            amount
                .checked_mul(vault.total_shares)
                .and_then(|v| v.checked_div(vault.total_assets))
                .expect("math overflow")
        };

        let new_total_assets = vault
            .total_assets
            .checked_add(amount)
            .expect("math overflow");
        let new_total_shares = vault
            .total_shares
            .checked_add(shares_to_mint)
            .expect("math overflow");

        vault.total_assets = new_total_assets;
        vault.total_shares = new_total_shares;

        assert_eq!(vault.total_assets, 1_000);
        assert_eq!(vault.total_shares, 1_000);
    }

    #[test]
    fn test_deposit_proportional_shares() {
        let mut vault = Vault {
            authority: Pubkey::default(),
            total_assets: 1_000,
            total_shares: 1_000,
            performance_fee_bps: 200,
            management_fee_bps: 100,
        };

        let amount: u64 = 500;

        let shares_to_mint = if vault.total_shares == 0 || vault.total_assets == 0 {
            amount
        } else {
            amount
                .checked_mul(vault.total_shares)
                .and_then(|v| v.checked_div(vault.total_assets))
                .expect("math overflow")
        };

        let new_total_assets = vault
            .total_assets
            .checked_add(amount)
            .expect("math overflow");
        let new_total_shares = vault
            .total_shares
            .checked_add(shares_to_mint)
            .expect("math overflow");

        vault.total_assets = new_total_assets;
        vault.total_shares = new_total_shares;

        assert_eq!(vault.total_assets, 1_500);
        assert_eq!(vault.total_shares, 1_500);
    }
}

