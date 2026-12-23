// SAMPLE CHOICES for each kind of item. "extra" is added to the item's price, in rupees.
// "portion" scales what a size takes from the kitchen, and "uses" is what an extra takes.
// type "one": the customer picks one. type "many": as many as they like.
export const options = {
  pizza: [
    {
      id: "size", name: "Size", type: "one", setsPrice: true, start: "medium",
      choices: [{ id: "small", name: "Small, 7 inch", portion: 0.6 }, { id: "medium", name: "Medium, 10 inch", portion: 1 }, { id: "large", name: "Large, 13 inch", portion: 1.6 }],
    },
    {
      id: "crust", name: "Crust", type: "one", start: "regular",
      choices: [{ id: "regular", name: "Regular crust", extra: 0 }, { id: "thin", name: "Thin crust", extra: 0 }, { id: "stuffed", name: "Cheese stuffed crust", extra: 200, uses: { mozzarella: 60 } }],
    },
    {
      id: "extras", name: "Extra toppings", type: "many",
      choices: [{ id: "cheese", name: "Extra cheese", extra: 150, uses: { mozzarella: 60 } }, { id: "chicken", name: "Extra chicken", extra: 180, uses: { chicken: 70 } }, { id: "olives", name: "Olives", extra: 80, uses: { olives: 25 } }],
    },
  ],
  burger: [
    {
      id: "spice", name: "Spice", type: "one", start: "normal",
      choices: [{ id: "normal", name: "Normal", extra: 0 }, { id: "hot", name: "Extra spicy", extra: 0 }],
    },
    {
      id: "extras", name: "Make it bigger", type: "many",
      choices: [{ id: "slice", name: "Cheese slice", extra: 60, uses: { "cheese-slice": 1 } }, { id: "meal", name: "Add fries and a 345 ml drink", extra: 270, uses: { fries: 180, "drink-345": 1 } }],
    },
  ],
};
