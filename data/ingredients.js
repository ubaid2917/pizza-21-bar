// SAMPLE KITCHEN STOCK: amounts and costs are placeholders.
// Stock and "low" are kept in the small unit: grams, millilitres or pieces.
// "cost" is in rupees for one kg, one litre or one piece.
export const ingredients = [
  { id: "dough", name: "Pizza dough", unit: "kg", stock: 14000, low: 6000, cost: 120 },
  { id: "sauce", name: "Pizza sauce", unit: "kg", stock: 5200, low: 2000, cost: 350 },
  { id: "mozzarella", name: "Mozzarella cheese", unit: "kg", stock: 2600, low: 4000, cost: 1600 },
  { id: "chicken", name: "Boneless chicken", unit: "kg", stock: 7400, low: 3000, cost: 780 },
  { id: "pepperoni", name: "Beef pepperoni", unit: "kg", stock: 2100, low: 800, cost: 2400 },
  { id: "capsicum", name: "Capsicum", unit: "kg", stock: 2800, low: 1000, cost: 250 },
  { id: "onion", name: "Onion", unit: "kg", stock: 4500, low: 1500, cost: 120 },
  { id: "tomato", name: "Tomato", unit: "kg", stock: 3900, low: 1500, cost: 150 },
  { id: "olives", name: "Olives", unit: "kg", stock: 900, low: 400, cost: 1400 },
  { id: "chilli", name: "Green chilli", unit: "kg", stock: 600, low: 200, cost: 300 },
  { id: "lettuce", name: "Lettuce", unit: "kg", stock: 1400, low: 800, cost: 300 },
  { id: "bun", name: "Burger buns", unit: "piece", stock: 34, low: 40, cost: 35 },
  { id: "zinger-fillet", name: "Zinger fillets", unit: "piece", stock: 72, low: 40, cost: 110 },
  { id: "chicken-patty", name: "Chicken patties", unit: "piece", stock: 38, low: 15, cost: 90 },
  { id: "beef-patty", name: "Beef patties", unit: "piece", stock: 31, low: 15, cost: 170 },
  { id: "cheese-slice", name: "Cheese slices", unit: "piece", stock: 86, low: 40, cost: 35 },
  { id: "mayo", name: "Mayo", unit: "kg", stock: 3600, low: 1500, cost: 700 },
  { id: "fries", name: "Frozen fries", unit: "kg", stock: 11500, low: 5000, cost: 420 },
  { id: "cheese-sauce", name: "Cheese sauce", unit: "litre", stock: 1800, low: 800, cost: 1100 },
  { id: "wings", name: "Chicken wings", unit: "piece", stock: 96, low: 48, cost: 45 },
  { id: "nuggets", name: "Nuggets", unit: "piece", stock: 120, low: 48, cost: 30 },
  { id: "drink-345", name: "Soft drink 345 ml", unit: "piece", stock: 58, low: 36, cost: 65 },
  { id: "drink-1l", name: "Soft drink 1 litre", unit: "piece", stock: 11, low: 12, cost: 120 },
  { id: "drink-15l", name: "Soft drink 1.5 litre", unit: "piece", stock: 16, low: 8, cost: 160 },
];
