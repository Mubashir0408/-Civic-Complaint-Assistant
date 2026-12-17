export const CATEGORY_LABELS = {
  garbage: "Garbage or waste",
  road_damage: "Road damage",
  streetlight: "Streetlight",
  water_leakage: "Water leakage",
  drainage: "Drainage or sewerage",
  other: "Other",
};

export const PRIORITY_LABELS = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };

export const STATUS_LABELS = {
  submitted: "Submitted",
  in_review: "In review",
  in_progress: "In progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

/**
 * Creates an HTML element. Text is added as plain text, never as HTML,
 * so a complaint containing code cannot run in the page.
 */
export function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined) element.setAttribute(name, value);
  }
  element.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return element;
}

export function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function statusBadge(status) {
  return el("span", { class: `badge ${status}` }, STATUS_LABELS[status]);
}

export function priorityBadge(priority) {
  return priority
    ? el("span", { class: `badge ${priority}` }, PRIORITY_LABELS[priority])
    : el("span", { class: "muted" }, "Not assessed");
}

/** Turns [["Label", value], ...] into a description list. */
export function facts(pairs) {
  return el("dl", { class: "facts" }, pairs.flatMap(([label, value]) => [el("dt", {}, label), el("dd", {}, value)]));
}

export function historyList(history) {
  return el(
    "ol",
    { class: "history" },
    history.map((entry) => el("li", {}, `${STATUS_LABELS[entry.status]} on ${formatDate(entry.changedAt)}`)),
  );
}
