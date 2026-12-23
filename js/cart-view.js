// Draws the cart, the cart button and the bar at the bottom of phones.
import { cart, changeQuantity, lineTotal, onCartChange, setOrderType, totals } from "./cart.js";
import { findProduct } from "./catalog.js";
import { openCheckout } from "./checkout.js";
import { html } from "./html.js";
import { describeChoices, rupees } from "./pricing.js";

const find = (selector) => document.querySelector(selector);

const emptyCart = html`
  <div class="cart-empty">
    <img src="images/tower.webp" width="720" height="600" alt="">
    <p>Your cart is empty. Add a deal or pick something from the menu.</p>
  </div>`;

function cartLine(line, index) {
  const product = findProduct(line.id);
  return html`
    <li>
      <img src="${product.image}" alt="">
      <div><h3>${product.name}</h3><small>${describeChoices(product, line.picked)}</small></div>
      <strong>${rupees(lineTotal(line))}</strong>
      <div class="stepper">
        <button type="button" data-line="${index}" data-amount="-1" aria-label="One less ${product.name}">&minus;</button>
        <output>${line.qty}</output>
        <button type="button" data-line="${index}" data-amount="1" aria-label="One more ${product.name}">+</button>
      </div>
    </li>`;
}

function showCart() {
  const { count, items, delivery, total } = totals();
  find("[data-cart-count]").textContent = count;
  find("#cart-bar").hidden = count === 0;
  find("#cart-bar").innerHTML = `<span>View cart (${count})</span><span>${rupees(total)}</span>`;
  find("#cart-body").innerHTML = count === 0 ? emptyCart : html`
    <ul class="cart-lines">${cart.lines.map(cartLine)}</ul>
    <div class="totals">
      <div><span>Items</span><span>${rupees(items)}</span></div>
      ${delivery > 0 && html`<div><span>Delivery</span><span>${rupees(delivery)}</span></div>`}
      <div><span>Total</span><span>${rupees(total)}</span></div>
    </div>
    <button class="button button-red button-wide" type="button" data-checkout>Checkout</button>`;
}

function toggleCart(open) {
  find("#cart").classList.toggle("is-open", open);
  document.body.classList.toggle("no-scroll", open);
  if (open) find(".cart-close").focus();
}

export function startCartView() {
  find(cart.type === "Pickup" ? "#type-pickup" : "#type-delivery").checked = true;
  onCartChange(showCart);

  find("#order-type").addEventListener("change", (event) => setOrderType(event.target.value));
  find("#cart-body").addEventListener("click", (event) => {
    const button = event.target.closest("[data-line]");
    if (button) {
      const { line, amount } = button.dataset;
      changeQuantity(Number(line), Number(amount));
      find(`[data-line="${line}"][data-amount="${amount}"]`)?.focus();
    }
    if (event.target.closest("[data-checkout]")) {
      toggleCart(false);
      openCheckout();
    }
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-cart]")) toggleCart(true);
    else if (event.target.closest("[data-close-cart]")) toggleCart(false);
    // A tap on the dark area lands on the cart's own shadow, outside its box
    else if (find("#cart").classList.contains("is-open") && !event.composedPath().includes(find("#cart"))) toggleCart(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") toggleCart(false);
  });
}
