// The rules for prices, choices and ingredients. Used by the website, the admin panel and js/api.js.

export const rupees = (amount) => `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;

// Every item and deal by id, with the choices a customer gets for it
export function buildProducts({ categories, items, deals, options }) {
  const products = new Map();
  for (const item of items) {
    const kind = categories.find((category) => category.id === item.category)?.options;
    products.set(item.id, { ...item, groups: options[kind] ?? [] });
  }
  for (const deal of deals) products.set(deal.id, { ...deal, groups: [], isDeal: true });
  return products;
}

export const lowestPrice = ({ price }) => (typeof price === "number" ? price : Math.min(...Object.values(price)));

// What is ticked when an item is first opened, such as { size: "medium", extras: [] }
export function startingChoices(product) {
  return Object.fromEntries(product.groups.map((group) => [group.id, group.type === "many" ? [] : group.start]));
}

function pickedChoices(product, picked) {
  return product.groups.flatMap((group) => group.choices.filter((choice) => [picked[group.id]].flat().includes(choice.id)));
}

export function unitPrice(product, picked = {}) {
  const base = typeof product.price === "number" ? product.price : product.price[picked.size];
  return pickedChoices(product, picked).reduce((sum, choice) => sum + (choice.extra ?? 0), base);
}

// "Medium, 10 inch. Regular crust. Extra cheese", or the contents of a deal
export function describeChoices(product, picked = {}) {
  if (!product.groups.length) return product.about;
  return pickedChoices(product, picked).map((choice) => choice.name).join(". ");
}

// What a deal's items cost when bought one by one
export function separatePrice(products, dealItems) {
  return dealItems.reduce((sum, { id, size, qty }) => {
    const { price } = products.get(id);
    return sum + (size ? price[size] : price) * qty;
  }, 0);
}

// Adds amounts together: { mozzarella: 120 } three times becomes { mozzarella: 360 }
export function addAmounts(total, amounts = {}, times = 1) {
  for (const [id, amount] of Object.entries(amounts)) total[id] = (total[id] ?? 0) + amount * times;
  return total;
}

// What one order line takes from the kitchen
export function ingredientsFor(products, { id, picked = {}, qty = 1 }) {
  const product = products.get(id);
  const needs = {};
  if (product.isDeal) {
    for (const part of product.items) {
      addAmounts(needs, ingredientsFor(products, { id: part.id, picked: { size: part.size } }), part.qty * qty);
    }
    return needs;
  }
  const choices = pickedChoices(product, picked);
  const portion = choices.find((choice) => choice.portion)?.portion ?? 1;
  addAmounts(needs, product.uses, portion * qty);
  choices.forEach((choice) => addAmounts(needs, choice.uses, qty));
  return needs;
}

// Names of the ingredients there is not enough of
export function shortages(needs, ingredients) {
  return ingredients.filter(({ id, stock }) => (needs[id] ?? 0) > stock).map(({ name }) => name);
}

// Can the kitchen make one of these right now? Pizzas are checked at their smallest size.
export function missingFor(products, id, ingredients) {
  const product = products.get(id);
  const sizes = product.groups.find((group) => group.setsPrice)?.choices ?? [];
  const smallest = [...sizes].sort((a, b) => a.portion - b.portion)[0];
  return shortages(ingredientsFor(products, { id, picked: { size: smallest?.id } }), ingredients);
}
