// Orders: the ones being made now, and the full list.
import { getIngredients, getOrders, setOrderStatus } from "../api.js";
import { html } from "../html.js";
import { rupees, shortages } from "../pricing.js";
import { clock, dayAndTime, daysAgo, waitingTime } from "./format.js";
import { closePanel, openForm, openPanel, say } from "./panel.js";

const statuses = { new: "New", kitchen: "In the kitchen", ready: "Ready", done: "Completed", cancelled: "Cancelled" };
const isDelivery = (order) => order.type === "Delivery";

const columns = [
  { status: "new", next: "kitchen", action: () => "Start cooking", empty: "New orders from the website show up here." },
  { status: "kitchen", next: "ready", action: () => "Mark ready", empty: "Nothing is being cooked." },
  { status: "ready", next: "done", action: (order) => (isDelivery(order) ? "Delivered and paid" : "Picked up and paid"), empty: "Nothing is waiting to go out." },
];

const PAGE_SIZE = 25;
const filters = { tab: "now", search: "", period: "7", status: "all", shown: PAGE_SIZE };

const orderLines = (order) => html`
  <ul class="order-lines">
    ${order.lines.map((line) => html`<li><b>${line.qty} ×</b><div>${line.name}<small>${line.detail}</small></div></li>`)}
  </ul>
  ${order.customer.note && html`<p class="order-note">${order.customer.note}</p>`}`;

function orderCard(order, column, ingredients) {
  const isLate = order.status === "new" && Date.now() - order.placedAt > 10 * 60000;
  const missing = order.status === "new" ? shortages(order.needs, ingredients) : [];
  return html`
    <li class="order-card">
      <div class="order-top">
        <button type="button" class="order-number" data-open="${order.id}" aria-label="Order ${order.id}, open details">${order.id}</button>
        <span class="${isLate && "is-late"}">${waitingTime(order.placedAt)}</span>
      </div>
      ${orderLines(order)}
      ${missing.length > 0 && html`<p class="order-missing">Not enough stock: ${missing.join(", ")}</p>`}
      <div class="order-customer">
        <p><b>${order.type}</b> for ${order.customer.name}</p>
        <p>${order.customer.phone}</p>
        ${isDelivery(order) && html`<p>${order.customer.address}</p>`}
      </div>
      <div class="order-foot">
        <strong>${rupees(order.total)}</strong>
        <button type="button" class="button button-red" data-move="${order.id}" data-to="${column.next}">${column.action(order)}</button>
      </div>
    </li>`;
}

function board(orders, ingredients) {
  return html`
    <div class="board">
      ${columns.map((column) => {
        const cards = orders.filter((order) => order.status === column.status);
        return html`
          <section class="column column-${column.status}">
            <h2>${statuses[column.status]} <span>${cards.length}</span></h2>
            ${cards.length ? html`<ul>${cards.map((order) => orderCard(order, column, ingredients))}</ul>` : html`<p class="column-empty">${column.empty}</p>`}
          </section>`;
      })}
    </div>`;
}

function matching(orders) {
  const since = filters.period === "all" ? 0 : daysAgo(Number(filters.period) - 1);
  const words = filters.search.toLowerCase().split(/\s+/).filter(Boolean);
  return orders.filter((order) => {
    const { name, phone, address } = order.customer;
    const text = `${order.id} ${name} ${phone} ${phone.replace(/\D/g, "")} ${address} ${order.lines.map((line) => line.name).join(" ")}`.toLowerCase();
    return order.placedAt >= since && (filters.status === "all" || order.status === filters.status) && words.every((word) => text.includes(word));
  }).reverse();
}

function list(orders) {
  const found = matching(orders);
  if (!found.length) return html`<p class="nothing">No orders match. Try a longer period or a shorter search.</p>`;
  return html`
    <p class="list-count">${found.length} ${found.length === 1 ? "order" : "orders"}</p>
    <table class="order-table">
      <thead><tr><th>Order</th><th>Time</th><th>Customer</th><th>Items</th><th>Status</th><th class="number">Total</th></tr></thead>
      <tbody>
        ${found.slice(0, filters.shown).map((order) => html`
          <tr>
            <td><button type="button" class="order-number" data-open="${order.id}" aria-label="Order ${order.id}, open details">${order.id}</button></td>
            <td>${dayAndTime(order.placedAt)}</td>
            <td>${order.customer.name}<small>${order.type}</small></td>
            <td>${order.lines.map((line) => `${line.qty} × ${line.name}`).join(", ")}</td>
            <td><span class="status status-${order.status}">${statuses[order.status]}</span></td>
            <td class="number">${rupees(order.total)}</td>
          </tr>`)}
      </tbody>
    </table>
    ${found.length > filters.shown && html`<button type="button" class="button" data-more>Show more orders</button>`}`;
}

async function move(id, status, options) {
  const before = (await getOrders()).find((order) => order.id === id).status;
  await setOrderStatus(id, status, options);
  say(`Order ${id}: ${statuses[status].toLowerCase()}`, () => setOrderStatus(id, before));
}

// 0300 1234567 becomes 923001234567, which WhatsApp needs
const whatsappNumber = (phone) => phone.replace(/\D/g, "").replace(/^0/, "92");

async function openOrder(id) {
  const order = (await getOrders()).find((entry) => entry.id === id);
  const { name, phone, address } = order.customer;
  const steps = Object.entries(order.times).sort((a, b) => a[1] - b[1]);
  const panel = openPanel(`Order ${id}`, html`
    <p class="order-meta"><span class="status status-${order.status}">${statuses[order.status]}</span> ${dayAndTime(order.placedAt)}</p>
    ${orderLines(order)}
    <dl class="order-sums">
      <div><dt>Items</dt><dd>${rupees(order.items)}</dd></div>
      ${order.delivery > 0 && html`<div><dt>Delivery</dt><dd>${rupees(order.delivery)}</dd></div>`}
      <div><dt>Total, cash</dt><dd>${rupees(order.total)}</dd></div>
    </dl>
    <div class="order-customer">
      <p><b>${order.type}</b> for ${name}</p>
      <p>${phone}</p>
      ${isDelivery(order) && html`<p>${address}</p>`}
    </div>
    <p class="order-steps">${steps.map(([status, time]) => `${statuses[status]} ${clock(time)}`).join(", ")}</p>
    <label class="field">Change status
      <select id="order-status">
        ${Object.entries(statuses).filter(([status]) => status !== "cancelled" || order.status === "cancelled").map(([status, label]) => html`
          <option value="${status}" ${status === order.status && "selected"}>${label}</option>`)}
      </select>
    </label>
    <div class="form-foot">
      ${order.status !== "cancelled" && html`<button type="button" class="button" data-cancel-order>Cancel order</button>`}
      <a class="button" href="https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(`Pizza 21 Bar, about your order ${id}: `)}" target="_blank" rel="noopener">Message on WhatsApp</a>
    </div>`);

  panel.querySelector("#order-status").addEventListener("change", (event) => {
    closePanel();
    move(id, event.target.value);
  });
  panel.querySelector("[data-cancel-order]")?.addEventListener("click", () => openForm({
    title: `Cancel order ${id}?`,
    fields: html`
      <p>It will be left out of your sales.</p>
      ${order.used && html`<label class="check"><input type="checkbox" name="putBack"> <span>The food was not cooked. Put the ingredients back in stock.</span></label>`}`,
    save: "Cancel order",
    danger: true,
    onSave: (form) => move(id, "cancelled", { putBack: Boolean(form.elements.putBack?.checked) }),
  }));
}

export async function showOrdersPage(view) {
  const option = (value, label, current) => html`<option value="${value}" ${value === current && "selected"}>${label}</option>`;
  view.innerHTML = html`
    <header class="page-head">
      <h1>Orders</h1>
      <div class="tabs" role="group" aria-label="Which orders">
        <button type="button" data-tab="now">Now</button>
        <button type="button" data-tab="all">All orders</button>
      </div>
    </header>
    <div class="filters" id="order-filters">
      <input type="search" id="order-search" placeholder="Search order, name, phone or item" aria-label="Search orders" value="${filters.search}">
      <select id="order-period" aria-label="Period">
        ${[["1", "Today"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["all", "All time"]].map(([value, label]) => option(value, label, filters.period))}
      </select>
      <select id="order-state" aria-label="Status">
        ${[["all", "Any status"], ...Object.entries(statuses)].map(([value, label]) => option(value, label, filters.status))}
      </select>
    </div>
    <div id="order-results"></div>`;

  async function refresh() {
    const orders = await getOrders();
    view.querySelectorAll("[data-tab]").forEach((tab) => tab.setAttribute("aria-pressed", tab.dataset.tab === filters.tab));
    view.querySelector("#order-filters").hidden = filters.tab === "now";
    view.querySelector("#order-results").innerHTML = filters.tab === "now" ? board(orders, await getIngredients()) : list(orders);
  }

  view.querySelector(".tabs").addEventListener("click", (event) => {
    if (!event.target.dataset.tab) return;
    filters.tab = event.target.dataset.tab;
    refresh();
  });
  view.querySelector("#order-filters").addEventListener("input", () => {
    filters.search = view.querySelector("#order-search").value;
    filters.period = view.querySelector("#order-period").value;
    filters.status = view.querySelector("#order-state").value;
    filters.shown = PAGE_SIZE;
    refresh();
  });
  view.querySelector("#order-results").addEventListener("click", (event) => {
    const { move: orderId, to, open } = event.target.closest("button")?.dataset ?? {};
    if (orderId) move(Number(orderId), to);
    if (open) openOrder(Number(open));
    if (event.target.closest("[data-more]")) {
      filters.shown += PAGE_SIZE;
      refresh();
    }
  });

  await refresh();
  return refresh;
}
