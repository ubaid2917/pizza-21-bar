// Everything the website and the admin panel ask of the shop's data.
// For a real server, replace the inside of each function with a fetch() call. Nothing else has to change.
import { shop } from "../data/shop.js";
import { addAmounts, buildProducts, describeChoices, ingredientsFor, missingFor, unitPrice } from "./pricing.js";
import { read, resetEverything, write } from "./store.js";

export { onDataChange } from "./store.js";

const newId = (prefix) => `${prefix}-${Date.now().toString(36)}`;
const productsNow = () => buildProducts({ categories: read("categories"), items: read("items"), deals: read("deals"), options: read("options") });

function saveIn(list, entry, prefix) {
  const saved = entry.id ? entry : { ...entry, id: newId(prefix) };
  const entries = read(list);
  const exists = entries.some(({ id }) => id === saved.id);
  write(list, exists ? entries.map((current) => (current.id === saved.id ? { ...current, ...saved } : current)) : [...entries, saved]);
  return saved;
}
const deleteFrom = (list, id) => write(list, read(list).filter((entry) => entry.id !== id));

/* ---------- Menu ---------- */

// GET /menu
export async function getMenu() {
  const products = productsNow();
  const ingredients = read("ingredients");
  const isOff = (product) => !product.onMenu || (product.items ?? []).some((part) => !products.get(part.id)?.onMenu);
  const withStock = (product) => ({ ...product, isOff: isOff(product), missing: missingFor(products, product.id, ingredients) });
  return {
    categories: read("categories"),
    items: read("items").map(withStock),
    deals: read("deals").map(withStock),
    options: read("options"),
  };
}

// POST /items, PUT /items/:id
export async function saveItem({ isOff, missing, ...item }) {
  return saveIn("items", item, "item");
}

// DELETE /items/:id
export async function deleteItem(id) {
  const usedIn = read("deals").find((deal) => deal.items.some((part) => part.id === id));
  if (usedIn) throw new Error(`This is part of the deal "${usedIn.name}". Change or delete that deal first.`);
  deleteFrom("items", id);
}

// POST /deals, PUT /deals/:id
export async function saveDeal({ isOff, missing, ...deal }) {
  return saveIn("deals", deal, "deal");
}

// DELETE /deals/:id
export async function deleteDeal(id) {
  deleteFrom("deals", id);
}

// POST /categories, PUT /categories/:id
export async function saveCategory(category) {
  return saveIn("categories", category, "category");
}

// DELETE /categories/:id
export async function deleteCategory(id) {
  if (read("items").some((item) => item.category === id)) throw new Error("Move or delete the items in this category first.");
  deleteFrom("categories", id);
}

const changeGroup = (kind, groupId, change) => {
  const options = structuredClone(read("options"));
  change(options[kind].find((group) => group.id === groupId));
  write("options", options);
};

// POST /options/:kind/:group/choices, PUT .../:id
export async function saveChoice(kind, groupId, choice) {
  changeGroup(kind, groupId, (group) => {
    const current = group.choices.find(({ id }) => id === choice.id);
    if (current) Object.assign(current, choice);
    else group.choices.push({ ...choice, id: newId("choice") });
  });
}

// DELETE /options/:kind/:group/choices/:id
export async function deleteChoice(kind, groupId, id) {
  changeGroup(kind, groupId, (group) => {
    if (group.type === "one" && group.choices.length === 1) throw new Error("Customers need at least one choice here.");
    group.choices = group.choices.filter((choice) => choice.id !== id);
    if (group.start === id) group.start = group.choices[0].id;
  });
}

/* ---------- Orders ---------- */

// GET /orders
export async function getOrders() {
  return read("orders");
}

// POST /orders. Prices are worked out here from the menu, never taken from the customer's page.
export async function placeOrder({ type, customer, lines }) {
  const products = productsNow();
  const orders = read("orders");
  const items = lines.reduce((sum, line) => sum + unitPrice(products.get(line.id), line.picked) * line.qty, 0);
  const delivery = type === "Delivery" ? shop.deliveryFee : 0;
  const placedAt = Date.now();
  const order = {
    id: orders.reduce((highest, { id }) => Math.max(highest, id), 1000) + 1,
    placedAt, status: "new", times: { new: placedAt }, type, customer,
    lines: lines.map(({ id, picked, qty }) => {
      const product = products.get(id);
      return { id, name: product.name, detail: describeChoices(product, picked), qty, price: unitPrice(product, picked) };
    }),
    items, delivery, total: items + delivery,
    needs: lines.reduce((total, line) => addAmounts(total, ingredientsFor(products, line)), {}),
    used: null, cost: 0,
  };
  write("orders", [...orders, order]);
  return order;
}

// PATCH /orders/:id
// Ingredients leave the stock when cooking starts. They go back if the order returns to "new",
// or if it is cancelled with putBack.
export async function setOrderStatus(id, status, { putBack = false } = {}) {
  const order = structuredClone(read("orders").find((entry) => entry.id === id));
  const isCooked = ["kitchen", "ready", "done"].includes(status);

  if (isCooked && !order.used) {
    order.used = takeFromStock(order.needs);
    order.cost = costOf(order.used);
    logStock({ kind: "order", order: id, amounts: order.used, sign: -1 });
  }
  if (order.used && (status === "new" || (status === "cancelled" && putBack))) {
    returnToStock(order.used);
    logStock({ kind: "order", order: id, amounts: order.used, sign: 1 });
    order.used = null;
    order.cost = 0;
  }
  // Going back a step keeps that step's old time and forgets the later ones
  const steps = ["new", "kitchen", "ready", "done", "cancelled"];
  steps.slice(steps.indexOf(status) + 1).forEach((later) => delete order.times[later]);
  order.times[status] ??= Date.now();
  order.status = status;
  write("orders", read("orders").map((entry) => (entry.id === id ? order : entry)));
  return order;
}

// DELETE /orders
export async function clearOrders() {
  write("orders", []);
  write("stockLog", []);
}

/* ---------- Kitchen stock ---------- */

const costOf = (amounts) => Math.round(read("ingredients").reduce((sum, { id, unit, cost }) => sum + ((amounts[id] ?? 0) * cost) / (unit === "piece" ? 1 : 1000), 0));

// Takes what is there and returns what was really taken, because stock cannot go below zero
function takeFromStock(needs) {
  const taken = {};
  write("ingredients", read("ingredients").map((ingredient) => {
    const amount = Math.min(needs[ingredient.id] ?? 0, ingredient.stock);
    if (amount) taken[ingredient.id] = amount;
    return { ...ingredient, stock: ingredient.stock - amount };
  }));
  return taken;
}

function returnToStock(amounts) {
  write("ingredients", read("ingredients").map((ingredient) => ({ ...ingredient, stock: ingredient.stock + (amounts[ingredient.id] ?? 0) })));
}

const logStock = (entry) => write("stockLog", [{ at: Date.now(), ...entry }, ...read("stockLog")].slice(0, 300));

// GET /ingredients
export async function getIngredients() {
  return read("ingredients");
}

// GET /stock-log
export async function getStockLog() {
  return read("stockLog");
}

// POST /ingredients, PUT /ingredients/:id
export async function saveIngredient(ingredient) {
  return saveIn("ingredients", ingredient, "ingredient");
}

// DELETE /ingredients/:id
export async function deleteIngredient(id) {
  const choices = Object.values(read("options")).flatMap((groups) => groups.flatMap((group) => group.choices));
  const user = [...read("items"), ...choices].find((entry) => entry.uses?.[id]);
  if (user) throw new Error(`"${user.name}" uses this. Take it out of that item first.`);
  deleteFrom("ingredients", id);
}

// POST /ingredients/:id/changes. amount is positive for a delivery, negative for waste.
export async function changeStock(id, amount, reason) {
  const ingredient = read("ingredients").find((entry) => entry.id === id);
  const change = Math.max(amount, -ingredient.stock);
  saveIn("ingredients", { id, stock: ingredient.stock + change });
  logStock({ kind: "manual", reason, amounts: { [id]: Math.abs(change) }, sign: Math.sign(change) });
}

/* ---------- Demo ---------- */

export async function loadSampleData() {
  resetEverything();
}
