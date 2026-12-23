// Starts the admin panel, switches between its pages and keeps the counts up to date.
import { clearOrders, getIngredients, getOrders, loadSampleData, onDataChange } from "../api.js";
import { loadMenu } from "../catalog.js";
import { html } from "../html.js";
import { showMenuPage } from "./menu-page.js";
import { showOrdersPage } from "./orders-page.js";
import { openForm } from "./panel.js";
import { showSalesPage } from "./sales-page.js";
import { showStockPage } from "./stock-page.js";

const find = (selector) => document.querySelector(selector);

// Each page draws itself and returns a function that redraws only what can change
const pages = { orders: showOrdersPage, menu: showMenuPage, sales: showSalesPage, stock: showStockPage };
let refreshPage = () => {};

async function openPage() {
  const name = pages[location.hash.slice(1)] ? location.hash.slice(1) : "orders";
  document.querySelectorAll("#side-nav a").forEach((link) => {
    if (link.hash === `#${name}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  find("#view").className = `view view-${name}`;
  refreshPage = await pages[name](find("#view"));
  scrollTo(0, 0);
}

function showCount(selector, count, meaning) {
  find(selector).hidden = count === 0;
  find(selector).innerHTML = html`${count}<span class="visually-hidden"> ${meaning}</span>`;
}

async function showCounts() {
  const newOrders = (await getOrders()).filter((order) => order.status === "new").length;
  const low = (await getIngredients()).filter((ingredient) => ingredient.stock <= ingredient.low).length;
  showCount("#new-count", newOrders, "new");
  showCount("#low-count", low, "running low");
  document.title = `${newOrders ? `(${newOrders}) ` : ""}Admin, Pizza 21 Bar`;
}

find("#clear-orders").addEventListener("click", () => openForm({
  title: "Remove all orders?",
  fields: html`<p>Every order, the sales figures and the stock history will be deleted from this browser. The menu and the ingredients stay. This cannot be undone.</p>`,
  save: "Remove all orders",
  danger: true,
  onSave: clearOrders,
}));
find("#load-sample").addEventListener("click", () => openForm({
  title: "Reset to sample data?",
  fields: html`<p>Your orders, menu changes and stock will be replaced with the sample shop. This cannot be undone.</p>`,
  save: "Reset everything",
  danger: true,
  onSave: loadSampleData,
}));

await loadMenu();
await openPage();
await showCounts();

addEventListener("hashchange", openPage);
onDataChange(async () => {
  await loadMenu();
  refreshPage();
  showCounts();
});
setInterval(() => location.hash.slice(1) !== "menu" && refreshPage(), 60000); // keeps "5 min ago" right
