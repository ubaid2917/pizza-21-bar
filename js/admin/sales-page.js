// Sales: totals, a chart, best sellers and when orders come in. Only completed orders count.
import { getOrders } from "../api.js";
import { html } from "../html.js";
import { rupees } from "../pricing.js";
import { daysAgo, hourName, shortDate, startOfDay } from "./format.js";

const DAY = 86400000;
const periods = [
  { id: "1", name: "Today", before: "yesterday by this time" },
  { id: "7", name: "Last 7 days", before: "the 7 days before" },
  { id: "30", name: "Last 30 days", before: "the 30 days before" },
];
let periodId = "7";

const sum = (list, value) => list.reduce((total, entry) => total + value(entry), 0);
const completedBetween = (orders, from, to) => orders.filter((order) => order.status === "done" && order.placedAt >= from && order.placedAt < to);
const share = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

function comparison(now, before, name) {
  if (!before) return "";
  const change = Math.round(((now - before) / before) * 100);
  if (change === 0) return `Same as ${name}`;
  return `${Math.abs(change)}% ${change > 0 ? "more" : "less"} than ${name}`;
}

/* ---------- Chart ---------- */

// A round number for the top of the chart, and the lines below it
function scaleFor(highest) {
  if (!highest) return [0, 1];
  const rough = highest / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((size) => size >= rough && (size >= 1));
  return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, index) => index * step);
}

const shortNumber = (value) => (value >= 1000 ? `${(value / 1000).toLocaleString("en-PK", { maximumFractionDigits: 1 })}k` : value);

// bars: { label, tick, value, text }. "tick" is written under the bar, "text" in the box that follows the pointer.
function barChart({ title, bars, columns }) {
  const lines = scaleFor(Math.max(...bars.map((bar) => bar.value)));
  const top = lines.at(-1);
  return html`
    <figure class="chart">
      <figcaption>${title}</figcaption>
      <div class="plot">
        <div class="grid-lines" aria-hidden="true">${lines.map((line) => html`<span style="bottom:${(line / top) * 100}%">${shortNumber(line)}</span>`)}</div>
        <ul class="bars">
          ${bars.map((bar, index) => html`
            <li tabindex="0" aria-label="${bar.label}: ${bar.text.join(", ")}" class="${index > bars.length * 0.6 && "is-right"}">
              <i style="height:${(bar.value / top) * 100}%"></i>
              <span class="tip" aria-hidden="true"><b>${bar.text[0]}</b>${bar.text.slice(1).map((line) => html`<br>${line}`)}<br>${bar.label}</span>
              <small aria-hidden="true">${bar.tick}</small>
            </li>`)}
        </ul>
      </div>
      <details>
        <summary>Show as a table</summary>
        <table class="small-table">
          <thead><tr>${columns.map((column) => html`<th>${column}</th>`)}</tr></thead>
          <tbody>${bars.map((bar) => html`<tr><td>${bar.label}</td>${bar.text.map((text) => html`<td>${text}</td>`)}</tr>`)}</tbody>
        </table>
      </details>
    </figure>`;
}

const orderCount = (count) => `${count} ${count === 1 ? "order" : "orders"}`;

function salesByDay(orders, days) {
  const bars = Array.from({ length: days }, (_, index) => {
    const from = daysAgo(days - 1 - index);
    const inDay = orders.filter((order) => startOfDay(order.placedAt) === from);
    const value = sum(inDay, (order) => order.total);
    const weekday = new Date(from).toLocaleDateString("en-GB", { weekday: "short" });
    const showDate = days <= 7 || (days - 1 - index) % 7 === 0;
    return { label: `${weekday} ${shortDate(from)}`, tick: days <= 7 ? weekday : showDate ? shortDate(from) : "", value, text: [rupees(value), orderCount(inDay.length)] };
  });
  return barChart({ title: "Sales each day, in rupees", bars, columns: ["Day", "Sales", "Orders"] });
}

function byHour(orders, { title, value, columns, text }) {
  const hours = orders.map((order) => new Date(order.placedAt).getHours());
  const [first, last] = [Math.min(12, ...hours), Math.max(23, ...hours)];
  const bars = Array.from({ length: last - first + 1 }, (_, index) => {
    const hour = first + index;
    const inHour = orders.filter((order) => new Date(order.placedAt).getHours() === hour);
    return { label: `${hourName(hour)} to ${hourName((hour + 1) % 24)}`, tick: index % 3 === 0 ? hourName(hour) : "", value: value(inHour), text: text(inHour) };
  });
  return barChart({ title, bars, columns });
}

/* ---------- Lists with bars ---------- */

const rankRows = (rows) => {
  const highest = Math.max(...rows.map((row) => row.value));
  return html`<ul class="rank">${rows.map((row) => html`
    <li><span>${row.name}<small>${row.note}</small></span><b>${rupees(row.value)}</b><i style="width:${share(row.value, highest)}%"></i></li>`)}</ul>`;
};

function bestSellers(orders) {
  const sold = new Map();
  for (const line of orders.flatMap((order) => order.lines)) {
    const entry = sold.get(line.id) ?? { name: line.name, qty: 0, value: 0 };
    entry.qty += line.qty;
    entry.value += line.qty * line.price;
    // Drinks share a name, so the size is part of it
    entry.name = line.id.startsWith("drink") ? `${line.name}, ${line.detail}` : line.name;
    sold.set(line.id, entry);
  }
  return [...sold.values()].sort((a, b) => b.value - a.value).slice(0, 8).map((entry) => ({ ...entry, note: `${entry.qty} sold` }));
}

const typeRows = (orders) => ["Delivery", "Pickup"].map((name) => {
  const ofType = orders.filter((order) => order.type === name);
  return { name, value: sum(ofType, (order) => order.total), note: orderCount(ofType.length) };
});

/* ---------- Page ---------- */

function report(orders) {
  const period = periods.find(({ id }) => id === periodId);
  const days = Number(period.id);
  const from = daysAgo(days - 1);
  const now = Date.now();
  const done = completedBetween(orders, from, now);
  const before = completedBetween(orders, from - days * DAY, now - days * DAY);
  const open = orders.filter((order) => ["new", "kitchen", "ready"].includes(order.status) && order.placedAt >= from);
  const cancelled = orders.filter((order) => order.status === "cancelled" && order.placedAt >= from).length;

  const sales = sum(done, (order) => order.total);
  const itemSales = sum(done, (order) => order.items);
  const cost = sum(done, (order) => order.cost);
  const leftOut = [open.length && `${orderCount(open.length)} still open (${rupees(sum(open, (order) => order.total))})`, cancelled && `${cancelled} cancelled`].filter(Boolean);
  const note = leftOut.length > 0 && html`<p class="sales-note">Completed orders only. Not counted: ${leftOut.join(" and ")}.</p>`;

  if (!done.length) return html`<p class="nothing">No completed orders in this period yet. Sales appear here once an order is marked delivered or picked up.</p>${note}`;

  return html`
    <dl class="figures">
      <div class="figure-main"><dt>Sales</dt><dd>${rupees(sales)}</dd><p>${comparison(sales, sum(before, (order) => order.total), period.before)}</p></div>
      <div><dt>Orders</dt><dd>${done.length}</dd><p>${comparison(done.length, before.length, period.before)}</p></div>
      <div><dt>Average order</dt><dd>${rupees(sales / done.length)}</dd></div>
      <div><dt>Ingredients used, estimate</dt><dd>${rupees(cost)}</dd><p>${share(cost, itemSales)}% of item sales, before rent, wages and bills</p></div>
    </dl>
    ${note}
    ${days === 1
      ? byHour(done, { title: "Sales today by hour, in rupees", value: (list) => sum(list, (order) => order.total), columns: ["Hour", "Sales", "Orders"], text: (list) => [rupees(sum(list, (order) => order.total)), orderCount(list.length)] })
      : salesByDay(done, days)}
    <div class="sales-columns">
      <section><h2>Best sellers</h2>${rankRows(bestSellers(done))}</section>
      <div>
        <section><h2>Delivery and pickup</h2>${rankRows(typeRows(done))}</section>
        ${days > 1 && html`<section><h2>Busy hours</h2>${byHour(done, { title: `Orders by hour, ${period.name.toLowerCase()} together`, value: (list) => list.length, columns: ["Hour", "Orders"], text: (list) => [orderCount(list.length)] })}</section>`}
      </div>
    </div>`;
}

export async function showSalesPage(view) {
  view.innerHTML = html`
    <header class="page-head">
      <h1>Sales</h1>
      <div class="tabs" role="group" aria-label="Period">
        ${periods.map(({ id, name }) => html`<button type="button" data-period="${id}">${name}</button>`)}
      </div>
    </header>
    <div id="sales-report"></div>`;

  async function refresh() {
    view.querySelectorAll("[data-period]").forEach((button) => button.setAttribute("aria-pressed", button.dataset.period === periodId));
    view.querySelector("#sales-report").innerHTML = report(await getOrders());
  }
  view.querySelector(".tabs").addEventListener("click", (event) => {
    if (!event.target.dataset.period) return;
    periodId = event.target.dataset.period;
    refresh();
  });
  await refresh();
  return refresh;
}
