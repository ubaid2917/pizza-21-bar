// Makes 60 days of believable orders, so the admin panel is not empty on a demo.
import { shop } from "../data/shop.js";
import { addAmounts, describeChoices, ingredientsFor, startingChoices, unitPrice } from "./pricing.js";

const DAYS = 60;
const MINUTE = 60000;
const names = ["Ali", "Sana", "Hamza", "Ayesha", "Usman", "Fatima", "Bilal", "Hira", "Zain", "Maryam", "Omar", "Iqra", "Saad", "Noor", "Danish", "Mahnoor"];
const notes = ["Less spicy please", "Extra ketchup", "Call when you reach the gate", "No onions"];
const busyHours = [12, 13, 13, 14, 15, 17, 18, 19, 19, 20, 20, 20, 21, 21, 21, 22, 22, 23];
const favourites = [
  "zinger", "zinger", "zinger", "tikka", "tikka", "fajita", "fajita", "special", "pepperoni", "malai", "patty", "beef", "tower", "veggie",
  "deal-friends", "deal-friends", "deal-zinger-meal", "deal-zinger-meal", "deal-zinger-meal", "deal-pizza-burger-duo", "deal-burger-pair", "deal-family", "deal-double-pizza",
];
const addOns = ["fries", "fries", "loaded-fries", "wings", "nuggets", "drink-345", "drink-345", "drink-1l", "drink-15l", "dip"];

export function sampleOrders(products, ingredients) {
  let seed = 21;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (min, max) => Math.floor(min + random() * (max - min + 1));
  const pick = (list) => list[between(0, list.length - 1)];
  const costOf = (amounts) => ingredients.reduce((sum, { id, unit, cost }) => sum + ((amounts[id] ?? 0) * cost) / (unit === "piece" ? 1 : 1000), 0);

  function line(id) {
    const product = products.get(id);
    const picked = startingChoices(product);
    if (picked.size) picked.size = pick(["small", "medium", "medium", "large"]);
    if (picked.crust && random() < 0.15) picked.crust = "stuffed";
    if (picked.extras && random() < 0.2) picked.extras = [product.groups.at(-1).choices[0].id];
    if (picked.spice && random() < 0.4) picked.spice = "hot";
    return { id, picked, qty: !product.isDeal && random() < 0.2 ? 2 : 1 };
  }

  function order(placedAt, status) {
    const lines = [line(pick(favourites))];
    if (random() < 0.3) lines.push(line(pick(favourites)));
    if (random() < 0.45) lines.push(line(pick(addOns)));
    const type = random() < 0.68 ? "Delivery" : "Pickup";
    const items = lines.reduce((sum, entry) => sum + unitPrice(products.get(entry.id), entry.picked) * entry.qty, 0);
    const delivery = type === "Delivery" ? shop.deliveryFee : 0;
    const needs = lines.reduce((total, entry) => addAmounts(total, ingredientsFor(products, entry)), {});
    const isCooked = !["new", "cancelled"].includes(status);

    const times = { new: placedAt };
    if (isCooked) times.kitchen = placedAt + between(2, 7) * MINUTE;
    if (status === "ready" || status === "done") times.ready = times.kitchen + between(14, 22) * MINUTE;
    if (status === "done") times.done = times.ready + between(4, 25) * MINUTE;
    if (status === "cancelled") times.cancelled = placedAt + between(2, 9) * MINUTE;

    return {
      placedAt, status, times, type, needs,
      customer: {
        name: pick(names),
        phone: `0300 00000${between(10, 99)}`,
        address: type === "Delivery" ? `House ${between(2, 180)}, Block ${pick(["A", "B", "C", "D", "E"])}` : "",
        note: random() < 0.14 ? pick(notes) : "",
      },
      lines: lines.map(({ id, picked, qty }) => {
        const product = products.get(id);
        return { id, name: product.name, detail: describeChoices(product, picked), qty, price: unitPrice(product, picked) };
      }),
      items, delivery, total: items + delivery,
      used: isCooked ? needs : null,
      cost: isCooked ? Math.round(costOf(needs)) : 0,
    };
  }

  const now = Date.now();
  const orders = [];
  for (let ago = DAYS - 1; ago >= 0; ago--) {
    const day = new Date();
    day.setDate(day.getDate() - ago);
    const isWeekend = [0, 5, 6].includes(day.getDay());
    const count = between(9, 14) + (isWeekend ? 5 : 0) + Math.round((DAYS - ago) / 20);
    for (let i = 0; i < count; i++) {
      const placedAt = day.setHours(pick(busyHours), between(0, 59), 0, 0);
      if (placedAt < now - 70 * MINUTE) orders.push(order(placedAt, random() < 0.04 ? "cancelled" : "done"));
    }
  }
  for (const [minutesAgo, status] of [[34, "ready"], [21, "kitchen"], [16, "kitchen"], [7, "new"], [2, "new"]]) {
    orders.push(order(now - minutesAgo * MINUTE, status));
  }
  return orders.sort((a, b) => a.placedAt - b.placedAt).map((entry, index) => ({ id: 1001 + index, ...entry }));
}
