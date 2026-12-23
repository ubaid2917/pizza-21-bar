// The menu itself: category bar, item cards and search.
import { shop } from "../data/shop.js";
import { addToCart } from "./cart.js";
import { canOrder, findProduct, getCatalog, savingOn } from "./catalog.js";
import { html } from "./html.js";
import { openItem } from "./item-dialog.js";
import { lowestPrice, rupees } from "./pricing.js";

const find = (selector) => document.querySelector(selector);

// Deals first, then each category. Items the shop has switched off are left out.
function getSections() {
  const { categories, items, deals } = getCatalog();
  const isOn = (product) => !product.isOff;
  return [
    { id: "deals", name: "Deals", items: deals.filter(isOn) },
    ...categories.map(({ id, name }) => ({ id, name, items: items.filter((item) => item.category === id && isOn(item)) })),
  ].filter((section) => section.items.length);
}

function card(item, isDeal) {
  const { groups } = findProduct(item.id);
  const hasSizes = typeof item.price !== "number";
  const [width, height] = isDeal ? [900, 640] : [720, 600];
  const saving = isDeal ? savingOn(item) : 0;
  const soldOut = !canOrder(item);
  return html`
    <li class="card ${soldOut && "is-sold-out"}">
      <div class="card-image"><img src="${item.image}" width="${width}" height="${height}" alt="" loading="lazy"></div>
      <h3>${item.name}</h3>
      <p>${item.about}${isDeal && html`<br>Serves ${item.serves}`}</p>
      <div class="card-buy">
        <span class="price">${hasSizes && html`<small>From</small> `}${rupees(lowestPrice(item))}${saving > 0 && html`<small>Saves ${rupees(saving)}</small>`}</span>
        ${soldOut ? html`<span class="sold-out">Sold out</span>` : html`
          <button class="button" type="button" data-product="${item.id}" aria-label="${groups.length ? "Choose options for" : "Add"} ${item.name}, ${item.about}">${groups.length ? "Choose" : "Add"}</button>`}
      </div>
    </li>`;
}

export function showMenu() {
  const sections = getSections();
  const search = find("#search").value;
  find("#categories").innerHTML = html`${sections.map((section) => html`<a href="#${section.id}">${section.name}</a>`)}`;

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (item, section) => {
    const text = `${item.name} ${item.about} ${section.name}`.toLowerCase();
    return words.every((word) => text.includes(word));
  };

  const found = sections.map((section) => {
    const items = section.items.filter((item) => matches(item, section));
    if (!items.length) return "";
    const isDeal = section.id === "deals";
    return html`
      <section id="${section.id}" class="${section.id}">
        <h2>${section.name}</h2>
        <ul class="items">${items.map((item) => card(item, isDeal))}</ul>
      </section>`;
  });

  find("#menu").innerHTML = found.some(Boolean) ? html`${found}` : html`
    <div class="no-results">
      <h2>Nothing on the menu matches that</h2>
      <p>Try a shorter word, such as "tikka" or "fries".</p>
      <button class="button" type="button" id="clear-search">Show the full menu</button>
    </div>`;
  watchSections();
}

// Highlights the category that is on screen
let watcher;
function watchSections() {
  watcher?.disconnect();
  watcher = new IntersectionObserver((entries) => {
    const visible = entries.find((entry) => entry.isIntersecting);
    if (!visible) return;
    document.querySelectorAll("#categories a").forEach((link) => {
      const isCurrent = link.hash === `#${visible.target.id}`;
      link.toggleAttribute("aria-current", isCurrent);
      if (isCurrent) find("#categories").scrollTo({ left: link.offsetLeft - 60 });
    });
  }, { rootMargin: "-30% 0px -65%" });
  document.querySelectorAll("#menu section").forEach((section) => watcher.observe(section));
}

function confirmAdded(button) {
  button.textContent = "Added";
  button.classList.add("is-added");
  setTimeout(() => {
    button.textContent = "Add";
    button.classList.remove("is-added");
  }, 1000);
}

export function startMenu() {
  showMenu();

  const search = find("#search");
  const clearSearch = () => {
    if (!search.value) return;
    search.value = "";
    showMenu();
  };
  search.addEventListener("input", () => {
    showMenu();
    if (search.value) find("#categories").scrollIntoView({ block: "start" });
  });
  // Category links must always have a section to go to
  document.addEventListener("click", (event) => {
    if (event.target.closest('a[href^="#"], #clear-search')) clearSearch();
  }, true);

  find("#menu").addEventListener("click", (event) => {
    const button = event.target.closest("[data-product]");
    if (!button) return;
    const { product } = button.dataset;
    if (findProduct(product).groups.length) openItem(product);
    else {
      addToCart(product);
      confirmAdded(button);
    }
  });

  const details = [["Address", shop.address], ["Open", shop.hours], ["Delivery", `${shop.deliveryArea}. Fee ${rupees(shop.deliveryFee)}`], ["Call or WhatsApp", shop.phone]];
  find("#header-phone").textContent = `Call ${shop.phone}`;
  find("#header-phone").href = `tel:${shop.phone.replace(/\s/g, "")}`;
  find("#shop-details").innerHTML = html`${details.map(([label, value]) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}`;
}
