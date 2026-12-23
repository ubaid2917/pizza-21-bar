// SAMPLE DEALS. The saving is worked out from the prices in menu.js, so it is never typed here.
// The picture for each deal is images/<id>.webp.
export const deals = [
  { id: "deal-friends", name: "Friends Deal", serves: 3, price: 1899, about: "Medium fajita pizza, 2 zinger burgers, 1 litre drink",
    items: [{ id: "fajita", size: "medium", qty: 1 }, { id: "zinger", qty: 2 }, { id: "drink-1l", qty: 1 }] },
  { id: "deal-family", name: "Family Table", serves: 6, price: 3699, about: "Large 21 Special pizza, 4 zinger burgers, 2 fries, 1.5 litre drink",
    items: [{ id: "special", size: "large", qty: 1 }, { id: "zinger", qty: 4 }, { id: "fries", qty: 2 }, { id: "drink-15l", qty: 1 }] },
  { id: "deal-zinger-meal", name: "Zinger Meal", serves: 1, price: 649, about: "Zinger burger, fries, 345 ml drink",
    items: [{ id: "zinger", qty: 1 }, { id: "fries", qty: 1 }, { id: "drink-345", qty: 1 }] },
  { id: "deal-pizza-burger-duo", name: "Pizza Burger Duo", serves: 2, price: 1099, about: "Small tikka pizza, zinger burger, 2 drinks (345 ml)",
    items: [{ id: "tikka", size: "small", qty: 1 }, { id: "zinger", qty: 1 }, { id: "drink-345", qty: 2 }] },
  { id: "deal-burger-pair", name: "Burger Pair", serves: 2, price: 1299, about: "2 zinger burgers, loaded fries, 2 drinks (345 ml)",
    items: [{ id: "zinger", qty: 2 }, { id: "loaded-fries", qty: 1 }, { id: "drink-345", qty: 2 }] },
  { id: "deal-double-pizza", name: "Double Pizza", serves: 4, price: 2699, about: "Medium malai boti and pepperoni pizzas, 6 hot wings, 1 litre drink",
    items: [{ id: "malai", size: "medium", qty: 1 }, { id: "pepperoni", size: "medium", qty: 1 }, { id: "wings", qty: 1 }, { id: "drink-1l", qty: 1 }] },
];
