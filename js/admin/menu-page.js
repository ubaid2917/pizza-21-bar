// Menu: add, change, switch off and delete items, deals, categories and extras.
import { deleteCategory, deleteChoice, deleteDeal, deleteItem, saveCategory, saveDeal, saveItem } from "../api.js";
import { getCatalog, savingOn } from "../catalog.js";
import { html } from "../html.js";
import { rupees } from "../pricing.js";
import { editCategory, editChoice, editDeal, editItem } from "./menu-forms.js";
import { openForm, say } from "./panel.js";

const state = { tab: "items", search: "" };
const kindNames = { pizza: "Pizza", burger: "Burgers" };

function priceText({ price }) {
  if (typeof price === "number") return rupees(price);
  const prices = Object.values(price);
  return `${rupees(Math.min(...prices))} to ${rupees(Math.max(...prices))}`;
}

function productRow(product, type) {
  const isDeal = type === "deal";
  const partIsOff = isDeal && product.onMenu && product.isOff;
  return html`
    <li class="product ${!product.onMenu && "is-off"}">
      <img src="${product.image}" alt="" loading="lazy">
      <div class="product-name">
        <h3>${product.name}</h3>
        <p>${product.about}</p>
        ${product.missing.length > 0 && html`<p class="product-warning">Sold out on the website. Not enough: ${product.missing.join(", ")}</p>`}
        ${partIsOff && html`<p class="product-warning">Hidden, because something in this deal is switched off</p>`}
      </div>
      <p class="product-price">${priceText(product)}${isDeal && html`<small>Saves ${rupees(savingOn(product))}</small>`}</p>
      <label class="switch-row"><input type="checkbox" role="switch" data-toggle="${type}" data-id="${product.id}" ${product.onMenu && "checked"} aria-label="${product.name} is on the menu"><span>${product.onMenu ? "On menu" : "Off"}</span></label>
      <div class="row-actions">
        <button type="button" class="text-button" data-edit="${type}" data-id="${product.id}" aria-label="Edit ${product.name}">Edit</button>
        <button type="button" class="text-button" data-delete="${type}" data-id="${product.id}" aria-label="Delete ${product.name}">Delete</button>
      </div>
    </li>`;
}

const matches = (product) => `${product.name} ${product.about}`.toLowerCase().includes(state.search.trim().toLowerCase());

function itemsTab() {
  const { categories, items } = getCatalog();
  const groups = categories.map((category) => {
    const found = items.filter((item) => item.category === category.id && matches(item));
    if (state.search && !found.length) return "";
    return html`
      <section class="group">
        <div class="group-head">
          <h2>${category.name}</h2>
          <button type="button" class="text-button" data-edit="category" data-id="${category.id}" aria-label="Rename ${category.name}">Rename</button>
          <button type="button" class="text-button" data-delete="category" data-id="${category.id}" aria-label="Delete category ${category.name}">Delete</button>
          <button type="button" class="text-button group-add" data-add="item" data-category="${category.id}" aria-label="Add an item to ${category.name}">Add item</button>
        </div>
        ${found.length ? html`<ul>${found.map((item) => productRow(item, "item"))}</ul>` : html`<p class="nothing">No items yet, so customers do not see this category.</p>`}
      </section>`;
  });
  if (!groups.some(Boolean)) return html`<p class="nothing">Nothing on the menu matches that.</p>`;
  return html`${groups}${!state.search && html`<button type="button" class="button" data-add="category">Add a category</button>`}`;
}

function dealsTab() {
  const deals = getCatalog().deals.filter(matches);
  return deals.length ? html`<ul>${deals.map((deal) => productRow(deal, "deal"))}</ul>` : html`<p class="nothing">No deals here. Use "Add deal" to make one.</p>`;
}

function extrasTab() {
  return html`
    <div class="extras-grid">
      ${Object.entries(getCatalog().options).map(([kind, groups]) => groups.map((group) => html`
        <section class="group">
          <div class="group-head">
            <h2>${kindNames[kind] ?? kind}: ${group.name.toLowerCase()}</h2>
            ${!group.setsPrice && html`<button type="button" class="text-button group-add" data-add="choice" data-kind="${kind}" data-group="${group.id}" aria-label="Add to ${group.name}">Add</button>`}
          </div>
          <ul>
            ${group.choices.map((choice) => html`
              <li class="choice">
                <span>${choice.name}</span>
                <b>${group.setsPrice ? "" : choice.extra ? `+ ${rupees(choice.extra)}` : "Free"}</b>
                <button type="button" class="text-button" data-edit="choice" data-kind="${kind}" data-group="${group.id}" data-id="${choice.id}" aria-label="Edit ${choice.name}">Edit</button>
                ${!group.setsPrice && html`<button type="button" class="text-button" data-delete="choice" data-kind="${kind}" data-group="${group.id}" data-id="${choice.id}" aria-label="Delete ${choice.name}">Delete</button>`}
              </li>`)}
          </ul>
        </section>`))}
    </div>`;
}

const tabs = {
  items: { name: "Items", show: itemsTab, add: "item", addLabel: "Add item" },
  deals: { name: "Deals", show: dealsTab, add: "deal", addLabel: "Add deal" },
  extras: { name: "Extras", show: extrasTab },
};

function findEntry(type, { id, kind, group }) {
  const { categories, items, deals, options } = getCatalog();
  if (type === "choice") return options[kind].find((entry) => entry.id === group).choices.find((choice) => choice.id === id);
  return { item: items, deal: deals, category: categories }[type].find((entry) => entry.id === id);
}

const editors = {
  item: (entry, { category }) => editItem(entry ?? { category }),
  deal: (entry) => editDeal(entry),
  category: (entry) => editCategory(entry),
  choice: (entry, { kind, group }) => editChoice(kind, getCatalog().options[kind].find(({ id }) => id === group), entry),
};

const deleters = {
  item: ({ id }) => deleteItem(id),
  deal: ({ id }) => deleteDeal(id),
  category: ({ id }) => deleteCategory(id),
  choice: ({ id, kind, group }) => deleteChoice(kind, group, id),
};

function askToDelete(type, data) {
  const { name } = findEntry(type, data);
  openForm({
    title: `Delete ${name}?`,
    fields: html`<p>It will be gone from the website straight away. Past orders keep their record of it.</p>
      ${["item", "deal"].includes(type) && html`<p>To hide it for a while, switch it off instead.</p>`}`,
    save: "Delete",
    danger: true,
    onSave: async () => {
      await deleters[type](data);
      say(`${name} deleted`);
    },
  });
}

async function toggle(input) {
  const { toggle: type, id } = input.dataset;
  const product = { ...findEntry(type, { id }), onMenu: input.checked };
  await (type === "deal" ? saveDeal(product) : saveItem(product));
  say(`${product.name} is ${product.onMenu ? "on the menu" : "off the menu"}`);
}

export async function showMenuPage(view) {
  view.innerHTML = html`
    <header class="page-head">
      <h1>Menu</h1>
      <div class="tabs" role="group" aria-label="Part of the menu">
        ${Object.entries(tabs).map(([id, tab]) => html`<button type="button" data-tab="${id}">${tab.name}</button>`)}
      </div>
      <button type="button" class="button button-red page-add" id="menu-add"></button>
    </header>
    <div class="filters" id="menu-filters">
      <input type="search" id="menu-search" placeholder="Search by name or description" aria-label="Search the menu" value="${state.search}">
    </div>
    <div id="menu-results"></div>`;

  function refresh() {
    const tab = tabs[state.tab];
    view.querySelectorAll("[data-tab]").forEach((button) => button.setAttribute("aria-pressed", button.dataset.tab === state.tab));
    const add = view.querySelector("#menu-add");
    add.hidden = !tab.add;
    add.dataset.add = tab.add ?? "";
    add.textContent = tab.addLabel ?? "";
    view.querySelector("#menu-filters").hidden = state.tab === "extras";
    view.querySelector("#menu-results").innerHTML = tab.show();
  }

  view.querySelector("#menu-search").addEventListener("input", (event) => {
    state.search = event.target.value;
    refresh();
  });
  view.querySelector("#menu-results").addEventListener("change", (event) => {
    if (event.target.dataset.toggle) toggle(event.target);
  });
  view.querySelector(".page-head").addEventListener("click", (event) => {
    if (event.target.dataset.tab) {
      state.tab = event.target.dataset.tab;
      refresh();
    }
    if (event.target.dataset.add) editors[event.target.dataset.add](undefined, {});
  });
  view.querySelector("#menu-results").addEventListener("click", (event) => {
    const data = event.target.closest("button")?.dataset;
    if (!data) return;
    if (data.add) editors[data.add](undefined, data);
    if (data.edit) editors[data.edit](findEntry(data.edit, data), data);
    if (data.delete) askToDelete(data.delete, data);
  });

  refresh();
  return refresh;
}
