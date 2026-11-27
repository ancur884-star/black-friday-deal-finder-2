// Rendering: turning deals into page markup. It takes lists and writes them
// into the page; it never filters or sorts anything itself. Every value from
// the data is escaped before it goes into the page.

import { VERDICTS, checkTime, discountPercent, formatPrice, formatSaving, saving } from "./data.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function verdictBadge(verdict) {
  return `<span class="badge badge-${verdict}">${VERDICTS[verdict]}</span>`;
}

function crossStoreStrip(deal) {
  if (!deal.compare || deal.compare.length === 0) {
    return `<p class="cross-store">Single-store verified offer — no other audited store sells this exact item today.</p>`;
  }
  const all = [{ store: deal.store, price: deal.sale }, ...deal.compare];
  const cheapest = all.reduce((a, b) => (b.price < a.price ? b : a));
  const parts = all
    .map(
      (entry) =>
        `<span class="${entry.store === cheapest.store && entry.price === cheapest.price ? "cheapest" : ""}">${escape(entry.store)} ${formatPrice(entry.price)}</span>`,
    )
    .join(" &middot; ");
  const others = all.length - 1;
  return `<p class="cross-store">${parts} &mdash; ${others === 1 ? "2 stores" : `${all.length} stores`} compared; cheapest at ${escape(cheapest.store)}.</p>`;
}

export function dealCard(deal, starred, onStar) {
  const pct = discountPercent(deal);
  return (
    `<article class="card verdict-${deal.verdict}">` +
    `<span class="score">Score ${deal.score}<small>/100</small></span>` +
    `<div class="card-top"><span class="store">${escape(deal.store)}</span>` +
    `<span class="category">${escape(deal.category)}</span></div>` +
    `<h3>${escape(deal.title)}</h3>` +
    (deal.spec ? `<p class="spec">${escape(deal.spec)}</p>` : "") +
    `<div class="prices"><span class="price">${formatPrice(deal.sale)}</span>` +
    `<span class="was">${formatPrice(deal.was)}</span>` +
    `<span class="off">&minus;${pct}%</span>` +
    `<span class="save">Save ${formatSaving(saving(deal))}</span></div>` +
    `<p class="verdict">${verdictBadge(deal.verdict)} ${escape(deal.evidence)}</p>` +
    crossStoreStrip(deal) +
    `<p class="meta">Checked ${checkTime(deal.checked)} &middot; Source: ${escape(deal.source)}</p>` +
    `<div class="card-actions">` +
    `<a class="store-link" href="${escape(deal.url)}" target="_blank" rel="noopener">View at ${escape(deal.store)} &rarr;</a>` +
    `<button type="button" class="ghost-btn${starred ? " starred" : ""}" data-star="${escape(deal.id)}">${starred ? "★ Saved" : "☆ Shortlist"}</button>` +
    `</div>` +
    `</article>`
  );
}

export function renderDeals(container, deals, starredIds) {
  if (deals.length === 0) {
    container.innerHTML =
      `<p class="empty">No deals match that search. Try a different word, or clear a filter.</p>`;
    return;
  }
  container.innerHTML = deals.map((deal) => dealCard(deal, starredIds.has(deal.id))).join("");
}

export function renderCount(element, shown, total) {
  element.textContent = shown === total ? `${total} deals` : `${shown} of ${total} deals`;
}

export function renderTopTen(tbody, top) {
  tbody.innerHTML = top
    .map((deal, i) => {
      const pct = discountPercent(deal);
      return (
        `<tr>` +
        `<td><strong>${i + 1}</strong></td>` +
        `<td><strong>${escape(deal.title)}</strong><span class="sub">${escape(deal.category)} &middot; ${escape(deal.store)}</span></td>` +
        `<td><strong>${formatPrice(deal.sale)}</strong></td>` +
        `<td>${formatPrice(deal.was)}</td>` +
        `<td>Save ${formatSaving(saving(deal))} (&minus;${pct}%)</td>` +
        `<td><strong>${deal.score}</strong></td>` +
        `<td>${verdictBadge(deal.verdict)}</td>` +
        `</tr>`
      );
    })
    .join("");
}

function comparisonCard(comparison) {
  const cheapest = comparison.options.reduce((a, b) => (b.price < a.price ? b : a));
  const option = (entry) => {
    const pct = Math.round(((entry.was - entry.price) / entry.was) * 100);
    const isCheapest = entry.store === cheapest.store && entry.price === cheapest.price;
    const gap = isCheapest
      ? ""
      : `<span class="compare-mark">Cheapest: ${escape(cheapest.store)} ${formatPrice(cheapest.price)}</span>`;
    return (
      `<div class="compare-option${isCheapest ? " cheapest" : ""}">` +
      `<span class="compare-store">${escape(entry.store)}</span>` +
      `<span class="compare-price">${formatPrice(entry.price)}</span>` +
      `<span class="compare-was">${formatPrice(entry.was)} &middot; &minus;${pct}%</span>` +
      `${gap}` +
      `<a class="store-link" href="${escape(entry.url)}" target="_blank" rel="noopener">View at ${escape(entry.store)} &rarr;</a>` +
      `</div>`
    );
  };
  return (
    `<article class="compare-card">` +
    `<h3>${escape(comparison.title)}</h3>` +
    `<p class="compare-note">${escape(comparison.note)}</p>` +
    `<div class="compare-options">${comparison.options.map(option).join("")}</div>` +
    `</article>`
  );
}

export function renderComparisons(container, comparisons) {
  if (comparisons.length === 0) {
    container.innerHTML = `<p class="empty">No product on this board is sold at two audited stores today.</p>`;
    return;
  }
  container.innerHTML = comparisons.map(comparisonCard).join("");
}

export function renderStats(deals) {
  const lows = deals.filter((d) => d.verdict === "all-time-low").length;
  const flagged = deals.filter((d) => d.verdict === "routine" || d.verdict === "inflated").length;
  const avg = Math.round(deals.reduce((sum, d) => sum + discountPercent(d), 0) / deals.length);
  const total = deals.reduce((sum, d) => sum + saving(d), 0);
  // Stores audited counts every store whose price was read, primary or cross-store.
  const stores = new Set(deals.map((d) => d.store));
  for (const deal of deals) for (const c of deal.compare || []) stores.add(c.store);
  document.getElementById("stat-deals").textContent = deals.length;
  document.getElementById("stat-lows").textContent = lows;
  document.getElementById("stat-avg").textContent = avg + "%";
  document.getElementById("stat-saving").textContent = formatSaving(total);
  document.getElementById("stat-stores").textContent = stores.size;
  document.getElementById("stat-flagged").textContent = flagged;
}

export function renderTopTenLine(top) {
  const total = top.reduce((sum, d) => sum + d.sale, 0);
  const saved = top.reduce((sum, d) => sum + saving(d), 0);
  const usual = top.reduce((sum, d) => sum + d.was, 0);
  document.getElementById("top10-line").innerHTML =
    `<strong>Buy the Top 10:</strong> ${formatSaving(total)} total — save ${formatSaving(saved)} vs the usual ${formatSaving(usual)}.`;
}
