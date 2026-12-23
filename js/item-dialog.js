// The window where a customer picks size, crust and extras.
import { addToCart } from "./cart.js";
import { findProduct } from "./catalog.js";
import { html } from "./html.js";
import { rupees, startingChoices, unitPrice } from "./pricing.js";

const dialog = document.querySelector("#item");
let product, picked, qty;

function optionRow(group, choice) {
  const type = group.type === "many" ? "checkbox" : "radio";
  const checked = [picked[group.id]].flat().includes(choice.id);
  const price = group.setsPrice ? rupees(product.price[choice.id]) : choice.extra ? `+ ${rupees(choice.extra)}` : "";
  return html`
    <label class="option">
      <input type="${type}" name="${group.id}" id="${group.id}-${choice.id}" value="${choice.id}" ${checked ? "checked" : ""}>
      <span>${choice.name}</span><span>${price}</span>
    </label>`;
}

export function openItem(id) {
  product = findProduct(id);
  picked = startingChoices(product);
  qty = 1;
  dialog.innerHTML = html`
    <button class="icon-button" type="button" data-close-dialog aria-label="Close">&times;</button>
    <div class="item-picture"><img src="${product.image}" width="720" height="600" alt=""></div>
    <div class="item-side">
      <div class="item-options">
        <h2 id="item-name">${product.name}</h2>
        <p>${product.about}</p>
        ${product.groups.map((group) => html`
          <fieldset class="option-group">
            <legend>${group.name}</legend>
            ${group.choices.map((choice) => optionRow(group, choice))}
          </fieldset>`)}
      </div>
      <div class="item-foot">
        <div class="stepper">
          <button type="button" data-step="-1" aria-label="One less">&minus;</button>
          <output></output>
          <button type="button" data-step="1" aria-label="One more">+</button>
        </div>
        <button class="button button-red" type="button" data-confirm></button>
      </div>
    </div>`;
  showTotal();
  dialog.showModal();
}

function showTotal() {
  dialog.querySelector("output").textContent = qty;
  dialog.querySelector("[data-confirm]").textContent = `Add for ${rupees(unitPrice(product, picked) * qty)}`;
}

export function startItemDialog() {
  dialog.addEventListener("change", (event) => {
    const { name, type, value } = event.target;
    if (type === "radio") picked[name] = value;
    else picked[name] = [...dialog.querySelectorAll(`[name="${name}"]:checked`)].map((input) => input.value);
    showTotal();
  });
  dialog.addEventListener("click", (event) => {
    const step = event.target.closest("[data-step]");
    if (step) {
      qty = Math.max(1, qty + Number(step.dataset.step));
      showTotal();
    }
    if (event.target.closest("[data-confirm]")) {
      addToCart(product.id, picked, qty);
      dialog.close();
    }
  });
}
