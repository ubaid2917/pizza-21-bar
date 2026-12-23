// Keeps the shop's data in this browser, until there is a server.
// A list is only saved once something in it changes. Until then it comes straight from the data files.
import { deals } from "../data/deals.js";
import { ingredients } from "../data/ingredients.js";
import { categories } from "../data/menu.js";
import { options } from "../data/options.js";
import { buildProducts } from "./pricing.js";
import { sampleOrders } from "./sample-orders.js";

const PREFIX = "pizza21-db-";
const memory = {};
const listeners = [];
const withPicture = (product) => ({ ...product, image: `images/${product.id}.webp`, onMenu: true });

const startingData = {
  categories: () => categories.map(({ id, name, options: kind }) => ({ id, name, options: kind })),
  items: () => categories.flatMap((category) => category.items.map((item) => ({ ...withPicture(item), category: category.id }))),
  deals: () => deals.map(withPicture),
  options: () => structuredClone(options),
  ingredients: () => ingredients.map((ingredient) => ({ ...ingredient })),
  stockLog: () => [],
  orders: () => sampleOrders(buildProducts({ categories: read("categories"), items: read("items"), deals: read("deals"), options: read("options") }), read("ingredients")),
};

export function read(name) {
  if (memory[name]) return memory[name];
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(PREFIX + name));
  } catch {
    // Storage is blocked or the text is damaged. Start from the data files.
  }
  memory[name] = saved ?? startingData[name]();
  // Sample orders are made relative to now, so both pages must share the same ones
  if (!saved && name === "orders") save(name);
  return memory[name];
}

function save(name) {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(memory[name]));
  } catch (error) {
    if (error.name === "QuotaExceededError") throw new Error("This browser's storage is full. Use smaller pictures or remove some.");
  }
}

export function write(name, value) {
  const before = memory[name];
  memory[name] = value;
  try {
    save(name);
  } catch (error) {
    memory[name] = before;
    throw error;
  }
  announce();
}

// Puts everything back to the data files and fresh sample orders
export function resetEverything() {
  for (const name of Object.keys(startingData)) {
    delete memory[name];
    try {
      localStorage.removeItem(PREFIX + name);
    } catch {
      // Nothing was saved
    }
  }
  announce();
}

// One action can change several lists. Listeners hear about it once.
let isWaiting = false;
function announce() {
  if (isWaiting) return;
  isWaiting = true;
  setTimeout(() => {
    isWaiting = false;
    listeners.forEach((listener) => listener());
  });
}

// Calls back when anything changes, here or in another tab
export function onDataChange(listener) {
  listeners.push(listener);
}

addEventListener("storage", (event) => {
  if (event.key !== null && !event.key.startsWith(PREFIX)) return;
  if (event.key === null) Object.keys(memory).forEach((name) => delete memory[name]);
  else delete memory[event.key.slice(PREFIX.length)];
  announce();
});
