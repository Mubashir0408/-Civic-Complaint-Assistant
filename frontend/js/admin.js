import { api } from "./api.js";
import { openDetails } from "./admin-details.js";
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS, el, formatDate, priorityBadge, statusBadge } from "./ui.js";

const find = (selector) => document.querySelector(selector);
const filters = find("#filters");
const pageError = find("#page-error");
let page = 1;
let latestRequest = 0;

/** Sends logged-out visitors to the login page and shows every other error. */
function showError(error) {
  if (error.status === 401) {
    location.replace("admin-login.html");
    return;
  }
  pageError.textContent = error.message;
  pageError.hidden = false;
}

function showStats(list, entries) {
  list.replaceChildren(...entries.map(([label, count]) => el("div", {}, el("dt", {}, label), el("dd", {}, String(count)))));
}

async function loadStats() {
  const stats = await api("/admin/stats");
  showStats(find("#status-stats"), [
    ["Total", stats.total],
    ...Object.entries(STATUS_LABELS).map(([status, label]) => [label, stats.byStatus[status]]),
  ]);
  showStats(find("#priority-stats"), [
    ...Object.entries(PRIORITY_LABELS).map(([priority, label]) => [label, stats.byPriority[priority]]),
    ["Not assessed", stats.byPriority.unassessed],
  ]);
}

function complaintRow(complaint) {
  const open = el("button", { type: "button", class: "link-button" }, complaint.title);
  open.addEventListener("click", () => showDetails(complaint.trackingCode));
  return el(
    "tr",
    {},
    el(
      "td",
      {},
      open,
      el("small", {}, `${complaint.trackingCode}, ${complaint.location}`),
      complaint.possibleDuplicateCount > 0 ? el("span", { class: "badge duplicate" }, "Possible duplicate") : null,
    ),
    el("td", {}, CATEGORY_LABELS[complaint.category] ?? "Not decided"),
    el("td", {}, priorityBadge(complaint.priority)),
    el("td", {}, statusBadge(complaint.status)),
    el("td", {}, formatDate(complaint.createdAt)),
  );
}

async function loadList() {
  const request = ++latestRequest;
  const query = new URLSearchParams([...new FormData(filters)].filter(([, value]) => value.trim()));
  const isFiltered = query.size > 0;
  query.set("page", page);
  find("#list-status").textContent = "Loading complaints…";

  const { complaints, total, totalPages } = await api(`/admin/complaints?${query}`);
  if (request !== latestRequest) return; // a newer search has started

  find("#rows").replaceChildren(...complaints.map(complaintRow));
  find("#table-area").hidden = complaints.length === 0;
  if (total > 0) find("#list-status").textContent = total === 1 ? "1 complaint" : `${total} complaints`;
  else find("#list-status").textContent = isFiltered ? "No complaints match these filters." : "No complaints have been submitted yet.";

  find("#pager").hidden = totalPages <= 1;
  find("#page-label").textContent = `Page ${page} of ${totalPages}`;
  find("#previous").disabled = page <= 1;
  find("#next").disabled = page >= totalPages;
}

async function refresh() {
  pageError.hidden = true;
  try {
    await Promise.all([loadStats(), loadList()]);
  } catch (error) {
    find("#list-status").textContent = "Complaints could not be loaded.";
    showError(error);
  }
}

async function showDetails(trackingCode) {
  pageError.hidden = true;
  try {
    await openDetails(trackingCode, { onChange: refresh, onError: showError });
  } catch (error) {
    showError(error);
  }
}

function goToPage(newPage) {
  page = newPage;
  refresh();
}

filters.addEventListener("submit", (event) => {
  event.preventDefault();
  goToPage(1);
});
// The fields are cleared just after the reset event, so wait a moment before reading them.
filters.addEventListener("reset", () => setTimeout(() => goToPage(1)));
find("#previous").addEventListener("click", () => goToPage(page - 1));
find("#next").addEventListener("click", () => goToPage(page + 1));

find("#logout").addEventListener("click", async () => {
  try {
    await api("/admin/logout", { method: "POST" });
    location.replace("admin-login.html");
  } catch (error) {
    showError(error);
  }
});

refresh();
