// The cart's contents. Other files read it and are told when it changes.
import { shop } from "../data/shop.js";
import { canOrder, findProduct } from "./catalog.js";
import { startingChoices, unitPrice } from "./pricing.js";

const STORAGE_KEY = "pizza21-cart";
const listeners = [];

// A line is { id, picked, qty }. Prices are never saved, so they always match the menu.
export const cart = { lines: [], type: "Delivery" };

export function onCartChange(listener) {
  listeners.push(listener);
  listener();
}

function changed() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Storage can be blocked. The cart still works until the page closes.
  }
  listeners.forEach((listener) => listener());
}

// False when the shop has removed the item, switched it off or run out
const isStillSold = (line) => {
  const product = findProduct(line.id);
  return canOrder(product) && line.qty > 0 && unitPrice(product, line.picked) > 0;
};

// The menu changed while this page was open
export function recheckCart() {
  cart.lines = cart.lines.filter(isStillSold);
  changed();
}

export function emptyCart() {
  cart.lines = [];
  changed();
}

export function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    cart.lines = saved.lines.filter(isStillSold);
    if (saved.type === "Pickup") cart.type = "Pickup";
  } catch {
    cart.lines = [];
  }
}

export function addToCart(id, picked = startingChoices(findProduct(id)), qty = 1) {
  const same = cart.lines.find((line) => line.id === id && JSON.stringify(line.picked) === JSON.stringify(picked));
  if (same) same.qty += qty;
  else cart.lines.push({ id, picked, qty });
  changed();
}

export function changeQuantity(index, amount) {
  cart.lines[index].qty += amount;
  if (cart.lines[index].qty < 1) cart.lines.splice(index, 1);
  changed();
}

export function setOrderType(type) {
  cart.type = type;
  changed();
}

export const lineTotal = (line) => unitPrice(findProduct(line.id), line.picked) * line.qty;

export function totals() {
  const items = cart.lines.reduce((sum, line) => sum + lineTotal(line), 0);
  const delivery = cart.type === "Delivery" ? shop.deliveryFee : 0;
  return { count: cart.lines.reduce((sum, line) => sum + line.qty, 0), items, delivery, total: items + delivery };
}
