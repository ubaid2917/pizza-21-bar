// Kitchen: what is in stock, what is running low, deliveries and waste.
import { changeStock, deleteIngredient, getIngredients, getOrders, getStockLog, saveIngredient } from "../api.js";
import { getCatalog } from "../catalog.js";
import { html } from "../html.js";
import { rupees } from "../pricing.js";
import { amountText, dayAndTime, daysAgo, units } from "./format.js";
import { openForm, readNumber, readText, say } from "./panel.js";

const USAGE_DAYS = 7;
const state = { search: "", show: "all" };

const levelOf = ({ stock, low }) => (stock <= 0 ? "out" : stock <= low ? "low" : "ok");
const levelNames = { out: "Out of stock", low: "Running low", ok: "Enough" };
const inBigUnit = ({ unit }, amount) => Number((amount / units[unit].factor).toFixed(3));
const bigUnitName = ({ unit }) => (unit === "piece" ? "pieces" : unit);

// Average amount used per day, from the orders cooked in the last full week
function dailyUse(orders) {
  const [from, to] = [daysAgo(USAGE_DAYS), daysAgo(0)];
  const recent = orders.filter((order) => order.used && order.placedAt >= from && order.placedAt < to);
  return (id) => recent.reduce((total, order) => total + (order.used[id] ?? 0), 0) / USAGE_DAYS;
}

function lastsText({ stock }, perDay) {
  if (stock <= 0 || !perDay) return "";
  const days = stock / perDay;
  if (days < 1) return "Lasts less than a day";
  return days > 30 ? "Lasts over a month" : `Lasts about ${Math.round(days)} ${Math.round(days) === 1 ? "day" : "days"}`;
}

function usedIn(id) {
  const { items } = getCatalog();
  const names = items.filter((item) => item.uses?.[id]).map((item) => item.name);
  return names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : names.join(", ");
}

const actionButton = (action, { id, name }, label, style = "text-button") => html`<button type="button" class="${style}" data-action="${action}" data-id="${id}" aria-label="${label}: ${name}">${label}</button>`;

const lowCard = (ingredient, perDay) => html`
  <li>
    <div><h3>${ingredient.name}</h3><p>${amountText(ingredient, ingredient.stock)} left. ${lastsText(ingredient, perDay)}</p></div>
    ${actionButton("add", ingredient, "Add stock", "button")}
  </li>`;

const row = (ingredient, perDay) => html`
  <tr>
    <td><b>${ingredient.name}</b><small>${usedIn(ingredient.id)}</small></td>
    <td><b>${amountText(ingredient, ingredient.stock)}</b><small>${lastsText(ingredient, perDay)}</small></td>
    <td><span class="level level-${levelOf(ingredient)}">${levelNames[levelOf(ingredient)]}</span><small>Warn at ${amountText(ingredient, ingredient.low)}</small></td>
    <td class="number">${rupees(ingredient.cost)}<small>per ${ingredient.unit}</small></td>
    <td><div class="row-actions">${actionButton("add", ingredient, "Add stock")}${actionButton("remove", ingredient, "Record waste")}${actionButton("edit", ingredient, "Edit")}${actionButton("delete", ingredient, "Delete")}</div></td>
  </tr>`;

function logRow(entry, ingredients) {
  const amounts = Object.entries(entry.amounts).map(([id, amount]) => {
    const ingredient = ingredients.find((current) => current.id === id);
    return ingredient && `${ingredient.name} ${amountText(ingredient, amount)}`;
  }).filter(Boolean).join(", ");
  const title = entry.kind === "order" ? `Order ${entry.order} ${entry.sign < 0 ? "used" : "put back"}` : entry.reason;
  return html`<li><span>${dayAndTime(entry.at)}</span><p><b>${title}</b> ${amounts}</p></li>`;
}

/* ---------- Forms ---------- */

function changeForm(ingredient, isAdding) {
  const unit = bigUnitName(ingredient);
  openForm({
    title: isAdding ? `Add stock: ${ingredient.name}` : `Record waste: ${ingredient.name}`,
    save: isAdding ? "Add stock" : "Record waste",
    fields: html`
      <p>In stock now: ${amountText(ingredient, ingredient.stock)}</p>
      <label class="field">${isAdding ? "How much came in" : "How much was thrown away or used elsewhere"}, ${unit} <input name="amount" inputmode="decimal" autocomplete="off"></label>
      ${isAdding
        ? html`<label class="field">Price per ${ingredient.unit}, rupees <input name="cost" value="${ingredient.cost}" inputmode="decimal" autocomplete="off"></label>`
        : html`<label class="field">Reason <input name="reason" placeholder="Went bad, dropped, staff meal" autocomplete="off"></label>`}`,
    onSave: async (form) => {
      const amount = readNumber(form, "amount", `Enter the amount in ${unit}.`, { min: 0.001 }) * units[ingredient.unit].factor;
      if (!isAdding && amount > ingredient.stock) throw new Error(`There is only ${amountText(ingredient, ingredient.stock)} in stock.`);
      if (isAdding) {
        const cost = readNumber(form, "cost", "Enter the price as a number.");
        await changeStock(ingredient.id, amount, "Stock came in");
        if (cost !== ingredient.cost) await saveIngredient({ id: ingredient.id, cost });
      } else {
        await changeStock(ingredient.id, -amount, readText(form, "reason") || "Waste");
      }
      say(`${ingredient.name}: ${amountText(ingredient, amount)} ${isAdding ? "added" : "taken out"}`);
    },
  });
}

function ingredientForm(ingredient) {
  const isNew = !ingredient;
  const current = ingredient ?? { unit: "kg" };
  const form = openForm({
    title: isNew ? "Add ingredient" : `Edit ${ingredient.name}`,
    save: isNew ? "Add ingredient" : "Save ingredient",
    fields: html`
      <label class="field">Name <input name="name" value="${current.name}" autocomplete="off"></label>
      ${isNew && html`<label class="field">Counted in
        <select name="unit"><option value="kg">Kilograms</option><option value="litre">Litres</option><option value="piece">Pieces</option></select>
      </label>`}
      <div class="field-group">
        <label class="field">In stock, <span data-unit>${bigUnitName(current)}</span> <input name="stock" value="${isNew ? "" : inBigUnit(current, current.stock)}" inputmode="decimal" autocomplete="off"></label>
        <label class="field">Warn me at, <span data-unit>${bigUnitName(current)}</span> <input name="low" value="${isNew ? "" : inBigUnit(current, current.low)}" inputmode="decimal" autocomplete="off"></label>
      </div>
      <label class="field">Price per <span data-one>${current.unit}</span>, rupees <input name="cost" value="${current.cost}" inputmode="decimal" autocomplete="off"></label>`,
    onSave: async () => {
      const unit = form.elements.unit?.value ?? current.unit;
      const { factor } = units[unit];
      const stock = readNumber(form, "stock", "Enter how much there is. Use 0 if there is none.") * factor;
      const saved = {
        id: ingredient?.id, unit,
        name: readText(form, "name", "Enter a name."),
        low: readNumber(form, "low", "Enter the amount at which you want a warning.") * factor,
        cost: readNumber(form, "cost", "Enter the price as a number."),
        stock: isNew ? stock : ingredient.stock,
      };
      await saveIngredient(saved);
      const difference = isNew ? 0 : stock - ingredient.stock;
      if (Math.abs(difference) >= 1) await changeStock(ingredient.id, difference, difference > 0 ? "Count corrected up" : "Count corrected down");
      say(isNew ? `${saved.name} added` : `${saved.name} saved`);
    },
  });
  form.elements.unit?.addEventListener("change", (event) => {
    form.querySelectorAll("[data-unit]").forEach((label) => (label.textContent = bigUnitName({ unit: event.target.value })));
    form.querySelector("[data-one]").textContent = event.target.value;
  });
}

const actions = {
  add: (ingredient) => changeForm(ingredient, true),
  remove: (ingredient) => changeForm(ingredient, false),
  edit: (ingredient) => ingredientForm(ingredient),
  delete: (ingredient) => openForm({
    title: `Delete ${ingredient.name}?`,
    fields: html`<p>It will be removed from the kitchen list.</p>`,
    save: "Delete",
    danger: true,
    onSave: async () => {
      await deleteIngredient(ingredient.id);
      say(`${ingredient.name} deleted`);
    },
  }),
};

/* ---------- Page ---------- */

export async function showStockPage(view) {
  view.innerHTML = html`
    <header class="page-head">
      <h1>Kitchen stock</h1>
      <button type="button" class="button button-red page-add" id="add-ingredient">Add ingredient</button>
    </header>
    <div id="low-list"></div>
    <div class="filters">
      <input type="search" id="stock-search" placeholder="Search ingredients" aria-label="Search ingredients" value="${state.search}">
      <select id="stock-show" aria-label="Which ingredients">
        <option value="all">All ingredients</option>
        <option value="low" ${state.show === "low" && "selected"}>Low or out of stock</option>
      </select>
    </div>
    <div id="stock-results"></div>
    <section class="stock-log" id="stock-log"></section>`;

  async function refresh() {
    const ingredients = await getIngredients();
    const log = await getStockLog();
    const perDay = dailyUse(await getOrders());
    const low = ingredients.filter((ingredient) => levelOf(ingredient) !== "ok");
    const found = (state.show === "low" ? low : ingredients).filter((ingredient) => ingredient.name.toLowerCase().includes(state.search.trim().toLowerCase()));
    const value = ingredients.reduce((sum, ingredient) => sum + (ingredient.stock / units[ingredient.unit].factor) * ingredient.cost, 0);

    view.querySelector("#low-list").innerHTML = html`${low.length > 0 && html`
      <section class="low"><h2>Buy soon</h2><ul>${low.map((ingredient) => lowCard(ingredient, perDay(ingredient.id)))}</ul></section>`}`;
    view.querySelector("#stock-results").innerHTML = !found.length ? html`<p class="nothing">No ingredients match.</p>` : html`
      <p class="list-count">${found.length} ${found.length === 1 ? "ingredient" : "ingredients"}. Everything in the kitchen is worth about ${rupees(value)}.</p>
      <table class="stock-table">
        <thead><tr><th>Ingredient</th><th>In stock</th><th>Level</th><th class="number">Price</th><th><span class="visually-hidden">Actions</span></th></tr></thead>
        <tbody>${found.map((ingredient) => row(ingredient, perDay(ingredient.id)))}</tbody>
      </table>`;
    view.querySelector("#stock-log").innerHTML = html`
      <h2>Latest changes</h2>
      ${log.length ? html`<ul>${log.slice(0, 15).map((entry) => logRow(entry, ingredients))}</ul>` : html`<p class="nothing">Nothing yet. Press "Start cooking" on an order, or add stock, and it is written down here.</p>`}`;
  }

  view.querySelector("#add-ingredient").addEventListener("click", () => ingredientForm());
  view.querySelector(".filters").addEventListener("input", () => {
    state.search = view.querySelector("#stock-search").value;
    state.show = view.querySelector("#stock-show").value;
    refresh();
  });
  for (const area of ["#low-list", "#stock-results"]) {
    view.querySelector(area).addEventListener("click", async (event) => {
      const button = event.target.closest("[data-action]");
      if (!button) return;
      actions[button.dataset.action]((await getIngredients()).find(({ id }) => id === button.dataset.id));
    });
  }
  await refresh();
  return refresh;
}
