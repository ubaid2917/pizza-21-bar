// Builds HTML from templates: html`<p>${name}</p>`.
// Everything put in with ${} is escaped, so a customer's name or note can never run as code.
class Markup {
  constructor(text) {
    this.text = text;
  }
  toString() {
    return this.text;
  }
}

const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function toHtml(value) {
  if (value instanceof Markup) return value.text;
  if (Array.isArray(value)) return value.map(toHtml).join("");
  if (value === null || value === undefined || value === false) return "";
  return String(value).replace(/[&<>"']/g, (character) => escapes[character]);
}

export const html = (strings, ...values) =>
  new Markup(strings.reduce((text, part, index) => text + toHtml(values[index - 1]) + part));
