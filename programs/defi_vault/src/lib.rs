
use anchor_lang::prelude::*;

declare_id!("VaU1t11111111111111111111111111111111111111");

#[program]
pub mod defi_vault {
    use super::*;

    pub fn initialize_vault(
        ctx: Context<InitializeVault>,
        performance_fee_bps: u16,
        management_fee_bps: u16,
    ) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        vault.authority = ctx.accounts.authority.key();
        vault.total_assets = 0;
        vault.total_shares = 0;
        vault.performance_fee_bps = performance_fee_bps;
        vault.management_fee_bps = management_fee_bps;
        Ok(())
    }

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        let vault = &mut ctx.accounts.vault;
        // Simple but realistic vault accounting:
        // - first depositor mints 1:1 shares for assets
        // - subsequent depositors receive shares proportional to existing NAV
        let shares_to_mint = if vault.total_shares == 0 || vault.total_assets == 0 {
            amount
        } else {
            // shares = amount * total_shares / total_assets
            amount
                .checked_mul(vault.total_shares)
                .and_then(|v| v.checked_div(vault.total_assets))
                .ok_or(ErrorCode::MathOverflow)?
        };

        let new_total_assets = vault
            .total_assets
            .checked_add(amount)
            .ok_or(ErrorCode::MathOverflow)?;
        let new_total_shares = vault
            .total_shares
            .checked_add(shares_to_mint)
            .ok_or(ErrorCode::MathOverflow)?;

        vault.total_assets = new_total_assets;
        vault.total_shares = new_total_shares;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitializeVault<'info> {
    #[account(init, payer = authority, space = 8 + Vault::LEN)]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)]
    pub vault: Account<'info, Vault>,
}

#[account]
pub struct Vault {
    pub authority: Pubkey,
    pub total_assets: u64,
    pub total_shares: u64,
    /// Performance fee expressed in basis points (e.g. 200 = 2%)
    pub performance_fee_bps: u16,
    /// Annual management fee in basis points (e.g. 100 = 1%)
    pub management_fee_bps: u16,
}

impl Vault {
    pub const LEN: usize = 32  // authority
        + 8 // total_assets
        + 8 // total_shares
        + 2 // performance_fee_bps
        + 2; // management_fee_bps
}

#[error_code]
pub enum ErrorCode {
    #[msg("Math overflow while updating vault accounting")]
    MathOverflow,
}
