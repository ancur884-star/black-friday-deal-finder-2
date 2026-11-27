// Filtering: which deals a search, a verdict, a category, a store and a
// discount tier leave standing. Pure functions over the deal list; they know
// nothing about the page.

import { deals, discountPercent } from "./data.js";

// The stores the board's deals are sold at (derived from the deals, so a
// store with no deal on the board never appears as a filter).
export const STORES = [...new Set(deals.map((deal) => deal.store))].sort();

export const CATEGORIES = [
  "Audio",
  "TVs",
  "Laptops",
  "Phones & tablets",
  "Smart home & wearables",
  "Home & kitchen",
  "Gaming",
  "Accessories",
];

export const VERDICT_ORDER = ["all-time-low", "strong", "good", "routine", "inflated"];

// state: { query, verdict, category, store, tier }
// tier: "all" | "50" | "40" | "25" | "under25"
export function filterDeals(deals, state) {
  const query = state.query.trim().toLowerCase();
  return deals.filter((deal) => {
    if (state.verdict !== "all" && deal.verdict !== state.verdict) return false;
    if (state.category !== "All" && deal.category !== state.category) return false;
    if (state.store !== "All" && deal.store !== state.store) return false;
    const pct = discountPercent(deal);
    if (state.tier === "50" && pct < 50) return false;
    if (state.tier === "40" && pct < 40) return false;
    if (state.tier === "25" && pct < 25) return false;
    if (state.tier === "under25" && pct >= 25) return false;
    if (query) {
      const haystack = (deal.title + " " + (deal.spec || "") + " " + deal.store + " " + deal.category).toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function verdictCounts(deals) {
  const counts = { all: deals.length };
  for (const key of VERDICT_ORDER) counts[key] = 0;
  for (const deal of deals) counts[deal.verdict] = (counts[deal.verdict] || 0) + 1;
  return counts;
}
