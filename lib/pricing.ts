/**
 * Kiki economics — PLACEHOLDER numbers. Confirm the real fee model with the Kiki team
 * and change them here; every page reads from this file.
 */
export const HOST_FEE = 0.1; // Kiki keeps 10% of rent
export const DEPOSIT_NIGHTS = 7; // deposit = one week of rent…
export const DEPOSIT_CAP = 500; // …capped at £500
export const MIN_NIGHTS = 7; // Kiki is for stays of a week or more

export function quote(nightlyRate: number, nights: number) {
  const rent = nightlyRate * nights;
  const deposit = Math.min(DEPOSIT_CAP, nightlyRate * DEPOSIT_NIGHTS);
  const hostFee = Math.round(rent * HOST_FEE);
  return { nights, rent, deposit, guestDueNow: rent + deposit, hostFee, hostPayout: rent - hostFee };
}

/** "Kiki math": what a host earns subletting while away. */
export function earnings(monthlyRent: number, weeksAway: number) {
  const raw = ((monthlyRent * 12) / 52) * weeksAway * (1 - HOST_FEE);
  return Math.max(0, Math.round(raw / 10) * 10);
}

/** Price helper for new hosts: their rent, per night. */
export const suggestedNightly = (monthlyRent: number) => Math.round((monthlyRent * 12) / 365);
