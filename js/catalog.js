// The menu as it is right now, for the page that is open.
import { getMenu } from "./api.js";
import { buildProducts, separatePrice } from "./pricing.js";

let menu = { categories: [], items: [], deals: [], options: {} };
let products = new Map();

export async function loadMenu() {
  menu = await getMenu();
  products = buildProducts(menu);
}

export const getCatalog = () => menu;
export const getProducts = () => products;
export const findProduct = (id) => products.get(id);
export const canOrder = (product) => Boolean(product) && !product.isOff && !product.missing.length;
export const savingOn = (deal) => separatePrice(products, deal.items) - deal.price;
