import { onDataChange } from "./api.js";
import { loadCart, recheckCart } from "./cart.js";
import { startCartView } from "./cart-view.js";
import { loadMenu } from "./catalog.js";
import { startCheckout } from "./checkout.js";
import { startItemDialog } from "./item-dialog.js";
import { showMenu, startMenu } from "./menu-view.js";

await loadMenu();
loadCart();
startMenu();
startItemDialog();
startCartView();
startCheckout();

// The admin panel changed the menu or the stock ran out
onDataChange(async () => {
  await loadMenu();
  showMenu();
  recheckCart();
});

// Every dialog closes from its × button or a click outside its box
document.addEventListener("click", (event) => {
  const dialog = event.target.closest("dialog");
  if (!dialog) return;
  const box = dialog.getBoundingClientRect();
  const isOutside = event.target === dialog && (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right);
  if (isOutside || event.target.closest("[data-close-dialog]")) dialog.close();
});
