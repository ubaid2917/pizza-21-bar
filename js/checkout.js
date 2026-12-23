// Customer details. The order is saved for the admin panel and opened as a WhatsApp message.
import { shop } from "../data/shop.js";
import { placeOrder } from "./api.js";
import { cart, emptyCart, lineTotal, onCartChange, totals } from "./cart.js";
import { findProduct } from "./catalog.js";
import { describeChoices, rupees } from "./pricing.js";

const STORAGE_KEY = "pizza21-customer";
const find = (selector) => document.querySelector(selector);
const fields = { name: "#customer-name", phone: "#customer-phone", address: "#customer-address", note: "#customer-note" };

const customer = () => Object.fromEntries(Object.entries(fields).map(([key, selector]) => [key, find(selector).value.trim()]));

function orderText() {
  const { name, phone, address, note } = customer();
  const { delivery, total } = totals();
  return [
    `*Order for ${shop.name}*`,
    ...cart.lines.map((line) => {
      const product = findProduct(line.id);
      return `${line.qty} x ${product.name} (${describeChoices(product, line.picked)}): ${rupees(lineTotal(line))}`;
    }),
    delivery ? `Delivery: ${rupees(delivery)}` : null,
    `*Total: ${rupees(total)}*, cash`,
    "",
    `Name: ${name}`,
    `Mobile: ${phone}`,
    cart.type === "Delivery" ? `Deliver to: ${address}` : "Pickup from the shop",
    note ? `Note: ${note}` : null,
  ].filter((line) => line !== null).join("\n");
}

function firstProblem() {
  const { name, phone, address } = customer();
  if (!name) return ["name", "Enter your name."];
  if (phone.replace(/\D/g, "").length < 10) return ["phone", "Enter a full mobile number, such as 0300 1234567."];
  if (cart.type === "Delivery" && !address) return ["address", "Enter your address, or switch to Pickup in the cart."];
  return null;
}

function isReady() {
  const problem = firstProblem();
  find("#checkout-error").textContent = problem ? problem[1] : "";
  if (problem) find(fields[problem[0]]).focus();
  return !problem;
}

function refresh() {
  find("#address-field").hidden = cart.type === "Pickup";
  find("#checkout-total").textContent = rupees(totals().total);
  find("#send-order").href = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(orderText())}`;
}

function showStep(isSent) {
  find("#checkout-form").hidden = isSent;
  find("#checkout-sent").hidden = !isSent;
  find("#checkout-title").textContent = isSent ? "One last tap" : "Checkout";
}

export function openCheckout() {
  showStep(false);
  find("#checkout").showModal();
}

// WhatsApp opens from the link itself. Meanwhile the order is saved and the cart is emptied.
async function finishOrder(whatsappLink) {
  const order = await placeOrder({ type: cart.type, customer: customer(), lines: cart.lines });
  find("#sent-number").textContent = order.id;
  find("#open-again").href = whatsappLink;
  find("#customer-note").value = "";
  saveCustomer();
  emptyCart();
  showStep(true);
}

function saveCustomer() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customer()));
  } catch {
    // Storage is blocked. The order can still be sent.
  }
}

export function startCheckout() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
    for (const [key, selector] of Object.entries(fields)) find(selector).value = saved[key] ?? "";
  } catch {
    // Nothing saved, or storage is blocked. The form starts empty.
  }
  onCartChange(refresh);

  find("#checkout").addEventListener("input", () => {
    find("#checkout-error").textContent = "";
    refresh();
    saveCustomer();
  });
  find("#send-order").addEventListener("click", (event) => {
    if (!isReady()) {
      event.preventDefault();
      return;
    }
    const link = event.currentTarget.href;
    setTimeout(() => finishOrder(link)); // after the browser has followed the link, since finishing changes it
  });
  find("#copy-order").addEventListener("click", async (event) => {
    if (!isReady()) return;
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText(orderText());
      button.textContent = "Copied";
      setTimeout(() => (button.textContent = "Copy order text"), 1500);
    } catch {
      find("#checkout-error").textContent = "Copying is blocked here. Use the WhatsApp button instead.";
    }
  });
}
