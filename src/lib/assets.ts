import type { Tables } from "./database.types.ts";
import { formatDay, formatRelativeDay } from "./format.ts";

/** Keys match the database's check constraint. */
export const ASSET_CATEGORIES: Record<string, { label: string }> = {
  electronics: { label: "Elektronik" },
  vehicle: { label: "Kendaraan" },
  property: { label: "Properti" },
  investment: { label: "Investasi" },
  jewelry: { label: "Perhiasan dan emas" },
  other: { label: "Lainnya" },
};

/** Keys match the database's check constraint. */
export const ASSET_STATUS: Record<string, { label: string }> = {
  owned: { label: "Dimiliki" },
  sold: { label: "Dijual" },
  gone: { label: "Hilang atau rusak" },
};

export type Asset = Pick<
  Tables<"assets">,
  | "id"
  | "name"
  | "category"
  | "status"
  | "purchased_on"
  | "purchase_price"
  | "current_value"
  | "warranty_until"
  | "location"
  | "notes"
>;

/** What the owner says it is worth now, else what they paid. */
export const worthOf = (asset: Asset) =>
  asset.current_value ?? asset.purchase_price;

const percent = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

/** "turun 27,8%" from the price to the value now, or null without both. */
export function valueChange({ purchase_price, current_value }: Asset) {
  if (!purchase_price || current_value === null) return null;
  const change =
    Math.round(((current_value - purchase_price) / purchase_price) * 1000) / 10;
  if (change === 0) return "sama dengan harga beli";
  return `${change > 0 ? "naik" : "turun"} ${percent.format(Math.abs(change))}%`;
}

/** Totals for the assets still owned. Sold and lost ones keep their history only. */
export function summarize(assets: Asset[]) {
  const owned = assets.filter((asset) => asset.status === "owned");
  const priced = owned.filter((asset) => asset.purchase_price !== null);
  const sum = (values: (number | null)[]) =>
    values.reduce<number>((total, value) => total + (value ?? 0), 0);
  return {
    count: owned.length,
    value: sum(owned.map(worthOf)),
    cost: sum(priced.map((asset) => asset.purchase_price)),
    // Only against a known price: an inherited house is no gain of its whole value.
    gain: sum(priced.map((asset) => worthOf(asset)! - asset.purchase_price!)),
    unvalued: owned.filter((asset) => worthOf(asset) === null).length,
  };
}

/**
 * Rupiah typed as a plain number like "18000000". Empty is null, and
 * anything the database's numeric(14, 2) cannot hold is undefined.
 */
export function parsePrice(value: string) {
  if (!value) return null;
  const price = Number(value);
  return price >= 0 && price < 1e12 ? price : undefined;
}

/** "Sudah habis", "Habis dalam 12 hari" within 30 days, else the date. */
export function warrantyLabel(until: string | null, today: string) {
  if (!until) return null;
  if (until < today) return "Sudah habis";
  const days = (Date.parse(until) - Date.parse(today)) / 86_400_000;
  if (days > 30) return formatDay(until, { dateStyle: "medium" });
  return `Habis ${formatRelativeDay(until, today).toLowerCase()}`;
}
