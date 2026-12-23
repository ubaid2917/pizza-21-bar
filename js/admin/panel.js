// The one dialog of the admin panel, used for forms, questions and order details. Also the short message at the bottom.
import { html } from "../html.js";

const panel = document.querySelector("#panel");
const toast = document.querySelector("#toast");

export function openPanel(title, content) {
  panel.innerHTML = html`
    <div class="panel-head">
      <h2 id="panel-title">${title}</h2>
      <button class="icon-button" type="button" data-close aria-label="Close">&times;</button>
    </div>
    ${content}`;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  return panel;
}

export const closePanel = () => panel.close();

// onSave gets the form. If it throws, the message is shown and the form stays open.
export function openForm({ title, fields, save = "Save", danger = false, onSave }) {
  openPanel(title, html`
    <form novalidate>
      ${fields}
      <div class="form-foot">
        <p class="form-error" role="alert"></p>
        <button class="button" type="button" data-close>${danger ? "Keep it" : "Cancel"}</button>
        <button class="button button-red" type="submit">${save}</button>
      </div>
    </form>`);
  const form = panel.querySelector("form");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await onSave(form);
      closePanel();
    } catch (error) {
      form.querySelector(".form-error").textContent = error.message;
      form.querySelector(`[name="${error.field}"]`)?.focus();
    }
  });
  form.addEventListener("input", () => (form.querySelector(".form-error").textContent = ""));
  return form;
}

// An error that also puts the cursor in the field it is about
export function fieldError(field, message) {
  return Object.assign(new Error(message), { field });
}

export function readText(form, name, message) {
  const value = form.elements[name].value.trim();
  if (!value && message) throw fieldError(name, message);
  return value;
}

export function readNumber(form, name, message, { min = 0 } = {}) {
  const text = form.elements[name].value.trim();
  const value = Number(text);
  if (text === "" || !Number.isFinite(value) || value < min) throw fieldError(name, message);
  return value;
}

panel.addEventListener("click", (event) => {
  if (event.target.closest("[data-close]")) closePanel();
});

let hideToast;
export function say(message, undo) {
  clearTimeout(hideToast);
  toast.innerHTML = html`<span>${message}</span>${undo && html`<button type="button">Undo</button>`}`;
  toast.querySelector("button")?.addEventListener("click", () => {
    toast.hidden = true;
    undo();
  });
  toast.hidden = false;
  hideToast = setTimeout(() => (toast.hidden = true), 6000);
}
