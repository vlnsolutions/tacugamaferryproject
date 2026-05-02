import type { Currency } from "./types";

/**
 * Formats a numeric amount into a currency string based on the provided currency type.
 * Default currency is SLL (Leone).
 */
export function formatCurrency(amount: number, currency: Currency = "SLL"): string {
  if (currency === "USD") {
    return "$" + amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return "Le " + amount.toLocaleString("en-US");
}

/**
 * Standard product categories used across the application for classification and filtering.
 */
export const productCategories = [
  "Building Materials",
  "Food & Provisions",
  "Hardware",
  "Electronics",
  "Plumbing",
  "Household",
] as const;

/**
 * Standard units of measurement for products in the inventory.
 */
export const productUnits = [
  "Bag",
  "Bundle",
  "Box",
  "Piece",
  "Jerrycan",
  "Bucket",
  "Carton",
  "Roll",
  "Set",
] as const;

