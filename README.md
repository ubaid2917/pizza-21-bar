# Pizza 21 Bar

Food ordering site (`index.html`) and admin panel (`admin.html`) in plain HTML, CSS and JavaScript. No build step.

Run it with any local server (the scripts are ES modules, so opening the file directly will not work):

    npx serve .

## How the data works now

There is no server yet. Orders, menu changes and stock are saved in the browser's localStorage, so the website and
the admin panel only see each other **in the same browser**. An order from a customer's phone reaches the shop through WhatsApp only.

- `data/`: the starting menu, deals, extras, ingredients and shop details
- `js/store.js`: saves lists in the browser. After a list is changed in the admin panel, edits to its data file have no effect until "Reset to sample data"
- `js/api.js`: every read and write goes through these functions
- `js/pricing.js`: prices, choices and what each item takes from the kitchen
- `js/sample-orders.js`: 60 days of made-up orders for the demo

## Connecting a server

Replace the inside of each function in `js/api.js` with a `fetch()`. The pages do not change.

| Function | Endpoint |
| --- | --- |
| `getMenu` | `GET /menu` (public, with `isOff` and `missing` worked out on the server) |
| `placeOrder` | `POST /orders` (public, prices worked out on the server) |
| `getOrders`, `setOrderStatus`, `clearOrders` | `GET /orders`, `PATCH /orders/:id`, `DELETE /orders` |
| `saveItem`, `deleteItem` | `POST /items`, `PUT /items/:id`, `DELETE /items/:id` |
| `saveDeal`, `deleteDeal` | `POST /deals`, `PUT /deals/:id`, `DELETE /deals/:id` |
| `saveCategory`, `deleteCategory` | `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id` |
| `saveChoice`, `deleteChoice` | `POST /options/:kind/:group/choices`, `PUT` and `DELETE .../:id` |
| `getIngredients`, `saveIngredient`, `deleteIngredient` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` on `/ingredients` |
| `changeStock`, `getStockLog` | `POST /ingredients/:id/changes`, `GET /stock-log` |
| `onDataChange` | WebSocket, server-sent events or polling |

`setOrderStatus` changes the order and the stock together, so it belongs in one database transaction.

## Before going live

- **The admin panel has no login.** Every endpoint except the two public ones needs one, checked on the server. Do not put real orders in it before that
- `data/shop.js`: WhatsApp number, phone, address, timings, delivery area and fee
- Real menu, prices, ingredients and amounts, in `data/` or through the admin panel
- `images/`: replace the 3D sample pictures with the shop's photos, keeping the file names, or upload them in the admin panel
- `index.html`: remove the "Sample menu" line and the "Admin panel" link in the footer
- `admin.html`: remove the note about sample orders at the bottom
