// Wiring: page state, the view tabs, the controls, the shortlist stars, and the
// hash a shared link can carry. Everything else lives in filters.js, sort.js
// and render.js.
//
// Views: #/ (all deals), #/top10 (leaderboard), #/compare (matrix),
// #/shortlist (starred deals). A link can also open a filtered view:
// #/search/airpods, #/category/audio, #/store/amazon, #/verdict/strong.
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { comparisons, deals } from "./data.js";
import { CATEGORIES, STORES, VERDICT_ORDER, filterDeals, verdictCounts } from "./filters.js";
import { sortDeals, topTen } from "./sort.js";
import {
  renderComparisons,
  renderCount,
  renderDeals,
  renderStats,
  renderTopTen,
  renderTopTenLine,
} from "./render.js";
import { VERDICTS } from "./data.js";

const state = {
  query: "",
  verdict: "all",
  category: "All",
  store: "All",
  tier: "all",
  sort: "score",
  view: "deals",
};

const starred = new Set(JSON.parse(localStorage.getItem("trueprice-shortlist") || "[]"));

const grid = document.getElementById("deals");
const shortlistGrid = document.getElementById("shortlist");
const count = document.getElementById("count");
const searchBox = document.getElementById("search");
const storeSelect = document.getElementById("store-filter");
const tierSelect = document.getElementById("tier-filter");
const sortSelect = document.getElementById("sort");
const pills = document.getElementById("verdict-pills");
const chips = document.getElementById("category-chips");
const shortlistCount = document.getElementById("shortlist-count");

function saveShortlist() {
  localStorage.setItem("trueprice-shortlist", JSON.stringify([...starred]));
  shortlistCount.textContent = `(${starred.size})`;
}

function applyState() {
  const filtered = filterDeals(deals, state);
  const sorted = sortDeals(filtered, state.sort);
  renderDeals(grid, sorted, starred);
  renderCount(count, filtered.length, deals.length);
  const starredDeals = deals.filter((deal) => starred.has(deal.id));
  renderDeals(shortlistGrid, sortDeals(starredDeals, state.sort), starred);
  if (starredDeals.length === 0) {
    shortlistGrid.innerHTML =
      `<p class="empty">Nothing starred yet. Tap &ldquo;Shortlist&rdquo; on any deal card to keep it here.</p>`;
  }
}

function buildPills() {
  const counts = verdictCounts(deals);
  const items = [{ key: "all", label: "All" }, ...VERDICT_ORDER.map((key) => ({ key, label: VERDICTS[key] }))];
  pills.innerHTML = items
    .map(
      (item) =>
        `<button type="button" class="pill${state.verdict === item.key ? " active" : ""}" ` +
        `data-verdict="${item.key}">${item.label} <span class="n">(${(counts[item.key] || 0)})</span></button>`,
    )
    .join("");
  pills.querySelectorAll(".pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      state.verdict = pill.dataset.verdict;
      buildPills();
      applyState();
    });
  });
}

function buildChips() {
  const names = ["All", ...CATEGORIES];
  chips.innerHTML = names
    .map(
      (name) =>
        `<button type="button" class="chip${name === state.category ? " active" : ""}" ` +
        `data-category="${name}">${name}</button>`,
    )
    .join("");
  chips.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.category = chip.dataset.category;
      buildChips();
      applyState();
    });
  });
}

function buildSelects() {
  storeSelect.innerHTML =
    `<option value="All">All stores</option>` +
    STORES.map((store) => `<option value="${store}">${store}</option>`).join("");
  tierSelect.innerHTML =
    `<option value="all">Any discount</option>` +
    `<option value="50">50% off or more</option>` +
    `<option value="40">40% off or more</option>` +
    `<option value="25">25% off or more</option>` +
    `<option value="under25">Under 25% off</option>`;
  sortSelect.innerHTML =
    `<option value="score">Deal score</option>` +
    `<option value="saving">Biggest saving</option>` +
    `<option value="discount">Biggest discount</option>` +
    `<option value="price-asc">Price: low to high</option>` +
    `<option value="price-desc">Price: high to low</option>`;
}

function setView(view) {
  state.view = ["deals", "top10", "compare", "shortlist"].includes(view) ? view : "deals";
  document.body.dataset.view = state.view;
  document.querySelectorAll(".view-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.view === state.view);
  });
}

function readHash() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  const [kind, ...rest] = hash.split("/");
  const value = decodeURIComponent(rest.join("/"));
  // Slug-tolerant match: "best-buy", "Best Buy" and "bestbuy" are the same.
  const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "");
  if (kind === "top10") setView("top10");
  else if (kind === "compare") setView("compare");
  else if (kind === "shortlist") setView("shortlist");
  else if (kind === "search" && value) {
    state.query = value;
    searchBox.value = value;
    setView("deals");
  } else if (kind === "category") {
    const match = CATEGORIES.find((name) => slug(name) === slug(value));
    if (match) state.category = match;
    setView("deals");
  } else if (kind === "store") {
    const match = STORES.find((name) => slug(name) === slug(value));
    if (match) {
      state.store = match;
      storeSelect.value = match;
    }
    setView("deals");
  } else if (kind === "verdict") {
    const match = VERDICT_ORDER.find((key) => slug(key) === slug(value));
    if (match) state.verdict = match;
    setView("deals");
  } else setView("deals");
}

searchBox.addEventListener("input", () => {
  state.query = searchBox.value;
  applyState();
});
storeSelect.addEventListener("change", () => {
  state.store = storeSelect.value;
  applyState();
});
tierSelect.addEventListener("change", () => {
  state.tier = tierSelect.value;
  applyState();
});
sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  applyState();
});

document.addEventListener("click", (event) => {
  const star = event.target.closest("[data-star]");
  if (!star) return;
  const id = star.dataset.star;
  if (starred.has(id)) starred.delete(id);
  else starred.add(id);
  saveShortlist();
  applyState();
});

window.addEventListener("hashchange", () => {
  window.__shotReady = false;
  readHash();
  buildPills();
  buildChips();
  applyState();
  window.__shotReady = true;
});

buildSelects();
readHash();
buildPills();
buildChips();
renderStats(deals);
renderTopTenLine(topTen(deals));
renderTopTen(document.getElementById("top10-body"), topTen(deals));
renderComparisons(document.getElementById("comparisons"), comparisons);
saveShortlist();
applyState();
window.__shotReady = true;
