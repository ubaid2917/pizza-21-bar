// SAMPLE MENU: names and prices are placeholders. Prices are in rupees.
// Every item's picture is images/<id>.webp. Swap in real photos using the same file names.
// "uses" is what one portion takes from the kitchen: grams, millilitres or pieces of the
// ingredients in data/ingredients.js. For pizza it is a medium; see "portion" in data/options.js.
export const categories = [
  {
    id: "pizza",
    name: "Pizza",
    options: "pizza", // choices from data/options.js
    items: [
      { id: "tikka", name: "Chicken Tikka", about: "Tikka chunks, onion and capsicum", price: { small: 650, medium: 1150, large: 1650 },
        uses: { dough: 250, sauce: 80, mozzarella: 120, chicken: 110, onion: 30, capsicum: 30 } },
      { id: "fajita", name: "Chicken Fajita", about: "Fajita chicken, capsicum and tomato", price: { small: 650, medium: 1150, large: 1650 },
        uses: { dough: 250, sauce: 80, mozzarella: 120, chicken: 110, capsicum: 40, tomato: 40 } },
      { id: "malai", name: "Malai Boti", about: "Creamy boti, onion and green chilli", price: { small: 700, medium: 1250, large: 1750 },
        uses: { dough: 250, mayo: 40, mozzarella: 120, chicken: 120, onion: 30, chilli: 10 } },
      { id: "pepperoni", name: "Pepperoni", about: "Beef pepperoni on a full cheese base", price: { small: 750, medium: 1300, large: 1850 },
        uses: { dough: 250, sauce: 80, mozzarella: 150, pepperoni: 70 } },
      { id: "veggie", name: "Veggie", about: "Capsicum, olives, tomato and onion", price: { small: 600, medium: 1050, large: 1500 },
        uses: { dough: 250, sauce: 80, mozzarella: 120, capsicum: 50, olives: 30, tomato: 50, onion: 40 } },
      { id: "special", name: "21 Special", about: "Tikka, pepperoni, olives and capsicum", price: { small: 800, medium: 1400, large: 1950 },
        uses: { dough: 250, sauce: 80, mozzarella: 130, chicken: 70, pepperoni: 40, olives: 25, capsicum: 30 } },
    ],
  },
  {
    id: "burgers",
    name: "Burgers",
    options: "burger",
    items: [
      { id: "zinger", name: "Zinger Burger", about: "Crispy fillet, lettuce and mayo", price: 450,
        uses: { bun: 1, "zinger-fillet": 1, lettuce: 20, mayo: 25 } },
      { id: "patty", name: "Chicken Burger", about: "Chicken patty, tomato and lettuce", price: 320,
        uses: { bun: 1, "chicken-patty": 1, tomato: 25, lettuce: 20 } },
      { id: "beef", name: "Beef Cheeseburger", about: "Beef patty, cheese, tomato and onion", price: 550,
        uses: { bun: 1, "beef-patty": 1, "cheese-slice": 1, tomato: 25, onion: 15 } },
      { id: "tower", name: "Tower Burger", about: "Two crispy fillets, double cheese", price: 690,
        uses: { bun: 1, "zinger-fillet": 2, "cheese-slice": 2, tomato: 25, lettuce: 20 } },
    ],
  },
  {
    id: "sides",
    name: "Sides",
    items: [
      { id: "fries", name: "Fries", about: "Salted and crisp", price: 220,
        uses: { fries: 180 } },
      { id: "loaded-fries", name: "Loaded Fries", about: "Cheese sauce, tikka chunks, green chilli", price: 450,
        uses: { fries: 220, "cheese-sauce": 60, chicken: 60, chilli: 8 } },
      { id: "wings", name: "Hot Wings", about: "6 pieces", price: 480,
        uses: { wings: 6 } },
      { id: "nuggets", name: "Nuggets", about: "6 pieces", price: 380,
        uses: { nuggets: 6 } },
    ],
  },
  {
    id: "drinks",
    name: "Drinks and dips",
    items: [
      { id: "drink-345", name: "Soft Drink", about: "345 ml", price: 100,
        uses: { "drink-345": 1 } },
      { id: "drink-1l", name: "Soft Drink", about: "1 litre", price: 180,
        uses: { "drink-1l": 1 } },
      { id: "drink-15l", name: "Soft Drink", about: "1.5 litre", price: 240,
        uses: { "drink-15l": 1 } },
      { id: "dip", name: "Garlic Mayo Dip", about: "One tub", price: 60,
        uses: { mayo: 40 } },
    ],
  },
];
