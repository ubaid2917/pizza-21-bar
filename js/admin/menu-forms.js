// The forms for items, deals, categories and extras.
import { getIngredients, saveCategory, saveChoice, saveDeal, saveItem } from "../api.js";
import { getCatalog, getProducts } from "../catalog.js";
import { html } from "../html.js";
import { rupees, separatePrice } from "../pricing.js";
import { units } from "./format.js";
import { fieldError, openForm, readNumber, readText, say } from "./panel.js";

const NO_PICTURE = "images/no-picture.svg";

const option = (value, label, current) => html`<option value="${value}" ${value === current && "selected"}>${label}</option>`;

const textField = (name, label, value = "", extra = "") => html`<label class="field">${label} <input name="${name}" value="${value}" placeholder="${extra}" autocomplete="off"></label>`;
const moneyField = (name, label, value = "") => html`<label class="field">${label} <input name="${name}" value="${value}" inputmode="numeric" autocomplete="off"></label>`;

/* ---------- Picture ---------- */

const pictureField = (image = NO_PICTURE) => html`
  <div class="picture-field">
    <img src="${image}" alt="">
    <label class="button">Choose a picture <input type="file" name="picture" accept="image/*" class="visually-hidden"></label>
  </div>`;

// Cuts the picture to the shape of the menu cards and makes it small enough to store
async function shrinkPicture(file, width, height) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("This file is not a picture the browser can open. Use a JPG or PNG.");
  });
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const [w, h] = [bitmap.width * scale, bitmap.height * scale];
  canvas.getContext("2d").drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h);
  return canvas.toDataURL("image/webp", 0.8);
}

function watchPicture(form, width, height) {
  form.elements.picture.addEventListener("change", async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    try {
      form.querySelector(".picture-field img").src = await shrinkPicture(file, width, height);
    } catch (error) {
      form.querySelector(".form-error").textContent = error.message;
    }
  });
}
const chosenPicture = (form) => form.querySelector(".picture-field img").getAttribute("src");

/* ---------- Rows that can be added and removed ---------- */

function watchRows(form, name, newRow) {
  const box = form.querySelector(`[data-rows="${name}"]`);
  form.addEventListener("click", (event) => {
    if (event.target.closest(`[data-add-row="${name}"]`)) {
      box.insertAdjacentHTML("beforeend", newRow());
      box.lastElementChild.querySelector("select").focus();
      box.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const remove = event.target.closest("[data-remove-row]");
    if (remove && box.contains(remove)) {
      remove.closest(".form-row").remove();
      box.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
}
const removeButton = html`<button type="button" class="icon-button" data-remove-row aria-label="Remove this row">&times;</button>`;

/* ---------- What it takes from the kitchen ---------- */

function ingredientRow(ingredients, id = ingredients[0]?.id, amount = "") {
  const unit = ingredients.find((ingredient) => ingredient.id === id)?.unit;
  return html`
    <div class="form-row">
      <select name="usesId" aria-label="Ingredient">${ingredients.map((ingredient) => option(ingredient.id, ingredient.name, id))}</select>
      <label class="amount"><input name="usesAmount" value="${amount}" inputmode="decimal" aria-label="Amount" autocomplete="off"><span>${units[unit]?.small}</span></label>
      ${removeButton}
    </div>`;
}

const usesField = (ingredients, uses = {}, help) => html`
  <fieldset class="rows-field">
    <legend>Taken from the kitchen</legend>
    <p>${help}</p>
    <div data-rows="uses">${Object.entries(uses).map(([id, amount]) => ingredientRow(ingredients, id, amount))}</div>
    <button type="button" class="text-button" data-add-row="uses">Add an ingredient</button>
  </fieldset>`;

function watchUses(form, ingredients) {
  watchRows(form, "uses", () => ingredientRow(ingredients));
  form.addEventListener("change", (event) => {
    if (event.target.name !== "usesId") return;
    const { unit } = ingredients.find(({ id }) => id === event.target.value);
    event.target.closest(".form-row").querySelector(".amount span").textContent = units[unit].small;
  });
}

function readUses(form) {
  const uses = {};
  for (const row of form.querySelectorAll('[data-rows="uses"] .form-row')) {
    const amount = Number(row.querySelector('[name="usesAmount"]').value);
    if (!(amount > 0)) {
      row.querySelector("input").focus();
      throw new Error("Enter an amount for every ingredient, or remove the row.");
    }
    const id = row.querySelector("select").value;
    uses[id] = (uses[id] ?? 0) + amount;
  }
  return uses;
}

/* ---------- Item ---------- */

const sizesOf = (categoryId) => {
  const { categories, options } = getCatalog();
  const kind = categories.find((category) => category.id === categoryId)?.options;
  return options[kind]?.find((group) => group.setsPrice)?.choices;
};

function priceFields(categoryId, price) {
  const sizes = sizesOf(categoryId);
  if (!sizes) return moneyField("price", "Price in rupees", typeof price === "number" ? price : "");
  return html`
    <fieldset class="rows-field">
      <legend>Price in rupees</legend>
      <div class="field-group">${sizes.map((size) => moneyField(`price-${size.id}`, size.name.split(",")[0], price?.[size.id] ?? ""))}</div>
    </fieldset>`;
}

const usesHelp = (categoryId) => {
  const sizes = sizesOf(categoryId);
  const others = sizes?.filter((size) => size.portion !== 1).map((size) => `${size.name.split(",")[0].toLowerCase()} takes ${size.portion} times as much`);
  return sizes ? `Amounts for a medium. A ${others.join(", a ")}.` : "Amounts for one. Stock goes down by itself when cooking starts.";
};

export async function editItem(item) {
  const isNew = !item.id;
  const { categories } = getCatalog();
  const ingredients = await getIngredients();
  const category = item.category ?? categories[0]?.id;

  const form = openForm({
    title: isNew ? "Add item" : `Edit ${item.name}`,
    save: isNew ? "Add item" : "Save item",
    fields: html`
      ${pictureField(item.image)}
      ${textField("name", "Name", item.name)}
      ${textField("about", "Description", item.about, "What is in it, or how much")}
      <label class="field">Category <select name="category">${categories.map(({ id, name }) => option(id, name, category))}</select></label>
      <div data-prices>${priceFields(category, item.price)}</div>
      ${usesField(ingredients, item.uses, html`<span data-uses-help>${usesHelp(category)}</span>`)}`,
    onSave: async () => {
      const chosen = readText(form, "category", "Add a category first.");
      const price = sizesOf(chosen)
        ? Object.fromEntries(sizesOf(chosen).map((size) => [size.id, readNumber(form, `price-${size.id}`, `Enter a price for ${size.name}.`, { min: 1 })]))
        : null;
      const saved = {
        id: item.id,
        onMenu: item.onMenu ?? true,
        name: readText(form, "name", "Enter a name."),
        about: readText(form, "about"),
        category: chosen,
        price: price ?? readNumber(form, "price", "Enter the price as a number, such as 450.", { min: 1 }),
        image: chosenPicture(form),
        uses: readUses(form),
      };
      checkDeals(saved);
      await saveItem(saved);
      say(isNew ? `${saved.name} added to the menu` : `${saved.name} saved`);
    },
  });
  watchPicture(form, 720, 600);
  watchUses(form, ingredients);
  form.elements.category.addEventListener("change", (event) => {
    form.querySelector("[data-prices]").innerHTML = priceFields(event.target.value, item.price);
    form.querySelector("[data-uses-help]").textContent = usesHelp(event.target.value);
  });
}

// A deal names a pizza's size, so an item cannot move between sized and one-price categories while a deal has it
function checkDeals(item) {
  const deal = getCatalog().deals.find(({ items }) => items.some((part) => part.id === item.id && Boolean(part.size) !== (typeof item.price !== "number")));
  if (deal) throw fieldError("category", `The deal "${deal.name}" has this item. Take it out of the deal before moving it to that category.`);
}

/* ---------- Deal ---------- */

// "Soft Drink (1 litre)" when several items share a name, otherwise just the name
function fullName(item) {
  const isShared = getCatalog().items.filter(({ name }) => name === item.name).length > 1;
  return isShared ? `${item.name} (${item.about})` : item.name;
}

const sizesOfItem = (id) => getProducts().get(id)?.groups.find((group) => group.setsPrice)?.choices;

function dealRow(part = { id: getCatalog().items[0]?.id, qty: 1 }) {
  const { categories, items } = getCatalog();
  const sizes = sizesOfItem(part.id);
  return html`
    <div class="form-row deal-row">
      <input name="qty" value="${part.qty}" inputmode="numeric" aria-label="How many" autocomplete="off">
      <select name="part" aria-label="Item">
        ${categories.map((category) => html`<optgroup label="${category.name}">
          ${items.filter((item) => item.category === category.id).map((item) => option(item.id, fullName(item), part.id))}
        </optgroup>`)}
      </select>
      <select name="size" aria-label="Size" ${!sizes && "hidden"}>${(sizes ?? []).map((size) => option(size.id, size.name.split(",")[0], part.size ?? "medium"))}</select>
      ${removeButton}
    </div>`;
}

const readParts = (form) => [...form.querySelectorAll(".deal-row")].map((row) => {
  const [id, size] = ["part", "size"].map((name) => row.querySelector(`[name="${name}"]`).value);
  return { id, qty: Number(row.querySelector('[name="qty"]').value), ...(sizesOfItem(id) && { size }) };
});

// "Medium Chicken Fajita, 2 Zinger Burger, Soft Drink (1 litre)"
function describeParts(parts) {
  return parts.map(({ id, qty, size }) => {
    const sizeName = sizesOfItem(id)?.find((choice) => choice.id === size)?.name.split(",")[0];
    return [qty > 1 && qty, sizeName, fullName(getProducts().get(id))].filter(Boolean).join(" ");
  }).join(", ");
}

export async function editDeal(deal) {
  const form = openForm({
    title: deal ? `Edit ${deal.name}` : "Add deal",
    save: deal ? "Save deal" : "Add deal",
    fields: html`
      ${pictureField(deal?.image)}
      ${textField("name", "Name", deal?.name)}
      <fieldset class="rows-field">
        <legend>What is in it</legend>
        <div data-rows="parts">${(deal?.items ?? [undefined]).map((part) => dealRow(part))}</div>
        <button type="button" class="text-button" data-add-row="parts">Add another item</button>
      </fieldset>
      ${textField("about", "Description for customers", deal?.about, "Leave empty to write it from the items")}
      <div class="field-group">
        ${moneyField("price", "Deal price in rupees", deal?.price)}
        <label class="field">Serves how many <input name="serves" value="${deal?.serves ?? ""}" inputmode="numeric" autocomplete="off"></label>
      </div>
      <p class="deal-saving" id="deal-saving"></p>`,
    onSave: async () => {
      const parts = readParts(form);
      if (!parts.length) throw new Error("Add at least one item to the deal.");
      if (parts.some(({ qty }) => !Number.isInteger(qty) || qty < 1)) throw fieldError("qty", "Quantities must be whole numbers, 1 or more.");
      const saved = {
        id: deal?.id,
        onMenu: deal?.onMenu ?? true,
        name: readText(form, "name", "Enter a name."),
        about: readText(form, "about") || describeParts(parts),
        price: readNumber(form, "price", "Enter the deal price as a number, such as 1299.", { min: 1 }),
        serves: readNumber(form, "serves", "Enter how many people it serves.", { min: 1 }),
        image: chosenPicture(form),
        items: parts,
      };
      await saveDeal(saved);
      say(deal ? `${saved.name} saved` : `${saved.name} added to the deals`);
    },
  });

  function showSaving() {
    const parts = readParts(form).filter(({ qty }) => qty > 0);
    const separately = separatePrice(getProducts(), parts);
    const price = Number(form.elements.price.value);
    const saving = separately - price;
    form.querySelector("#deal-saving").textContent = `Bought separately: ${rupees(separately)}.${!price ? "" : saving > 0 ? ` The customer saves ${rupees(saving)}.` : " This deal saves the customer nothing."}`;
  }
  watchPicture(form, 900, 640);
  watchRows(form, "parts", () => dealRow());
  form.addEventListener("change", (event) => {
    if (event.target.name === "part") {
      const row = event.target.closest(".form-row");
      row.outerHTML = dealRow({ id: event.target.value, qty: row.querySelector('[name="qty"]').value });
    }
    showSaving();
  });
  form.addEventListener("input", showSaving);
  showSaving();
}

/* ---------- Category ---------- */

export async function editCategory(category) {
  const form = openForm({
    title: category ? `Rename ${category.name}` : "Add category",
    save: category ? "Save name" : "Add category",
    fields: html`
      ${textField("name", "Name", category?.name)}
      ${!category && html`
        <label class="field">Choices customers get
          <select name="options">
            ${[["", "None, one price"], ["pizza", "Pizza: size, crust and toppings"], ["burger", "Burgers: spice and extras"]].map(([value, label]) => option(value, label, ""))}
          </select>
        </label>`}`,
    onSave: async () => {
      const name = readText(form, "name", "Enter a name.");
      await saveCategory(category ? { id: category.id, name } : { name, options: form.elements.options.value || undefined });
      say(category ? `Renamed to ${name}` : `${name} added. Now add items to it.`);
    },
  });
}

/* ---------- Size, crust or extra ---------- */

export async function editChoice(kind, group, choice) {
  const ingredients = await getIngredients();
  const form = openForm({
    title: choice ? `Edit ${choice.name}` : `Add to ${group.name.toLowerCase()}`,
    fields: html`
      ${textField("name", "Name", choice?.name)}
      ${group.setsPrice
        ? html`<label class="field">Ingredients compared with a medium <input name="portion" value="${choice.portion}" inputmode="decimal" autocomplete="off"></label>
            <p class="field-help">1.6 means it takes 1.6 times as much. Prices for each size are set on the pizza itself.</p>`
        : html`${moneyField("extra", "Added to the price, in rupees", choice?.extra ?? 0)}
            ${usesField(ingredients, choice?.uses, "Leave empty if it takes nothing extra.")}`}`,
    onSave: async () => {
      const name = readText(form, "name", "Enter a name.");
      const details = group.setsPrice
        ? { portion: readNumber(form, "portion", "Enter a number, such as 1.6.", { min: 0.1 }) }
        : { extra: readNumber(form, "extra", "Enter a number. Use 0 if it is free."), uses: readUses(form) };
      await saveChoice(kind, group.id, { id: choice?.id, name, ...details });
      say(`${name} saved`);
    },
  });
  if (!group.setsPrice) watchUses(form, ingredients);
}
