// How dates, times and kitchen amounts are written in the admin panel.
const DAY = 86400000;

export const units = {
  kg: { small: "g", factor: 1000 },
  litre: { small: "ml", factor: 1000 },
  piece: { small: "pieces", factor: 1 },
};

// 2600 g of cheese reads "2.6 kg", 34 buns read "34 pieces"
export function amountText({ unit }, amount) {
  const { small, factor } = units[unit];
  if (unit === "piece") return `${Math.round(amount)} ${Math.round(amount) === 1 ? "piece" : "pieces"}`;
  if (amount !== 0 && Math.abs(amount) < factor) return `${Math.round(amount)} ${small}`;
  return `${(amount / factor).toLocaleString("en-PK", { maximumFractionDigits: 1 })} ${unit}`;
}

export function startOfDay(time = Date.now()) {
  return new Date(time).setHours(0, 0, 0, 0);
}

// Midnight a number of days before today, safe across clock changes
export function daysAgo(count) {
  const day = new Date(startOfDay());
  return day.setDate(day.getDate() - count);
}

export const clock = (time) => new Date(time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();
export const shortDate = (time) => new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const hourName = (hour) => `${hour % 12 || 12} ${hour < 12 ? "am" : "pm"}`;

export function dayAndTime(time) {
  const days = Math.round((startOfDay() - startOfDay(time)) / DAY);
  return `${days === 0 ? "Today" : days === 1 ? "Yesterday" : shortDate(time)}, ${clock(time)}`;
}

export function waitingTime(since) {
  const minutes = Math.floor((Date.now() - since) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  return dayAndTime(since);
}
