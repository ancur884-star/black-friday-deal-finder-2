// Sorting: the orders a shopper can put the deals in. Pure functions over the
// deal list; they know nothing about the page.

import { discountPercent, saving } from "./data.js";

// mode: "score" | "discount" | "saving" | "price-asc" | "price-desc"
// Score is the default: the audit's own ranking, best first.
export function sortDeals(deals, mode) {
  const list = [...deals];
  if (mode === "discount") {
    return list.sort((a, b) => discountPercent(b) - discountPercent(a) || b.score - a.score);
  }
  if (mode === "saving") {
    return list.sort((a, b) => saving(b) - saving(a) || b.score - a.score);
  }
  if (mode === "price-asc") {
    return list.sort((a, b) => a.sale - b.sale);
  }
  if (mode === "price-desc") {
    return list.sort((a, b) => b.sale - a.sale);
  }
  return list.sort((a, b) => b.score - a.score || saving(b) - saving(a));
}

// The Top 10: the ten highest-scored deals, in score order.
export function topTen(deals) {
  // The ten best all-time lows, by score: the table is literally the top 10
  // true lows, and the "Buy the Top 10" line prices exactly these ten.
  return sortDeals(
    deals.filter((d) => d.verdict === "all-time-low"),
    "score",
  ).slice(0, 10);
}
