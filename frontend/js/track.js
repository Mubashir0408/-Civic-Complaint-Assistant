import { api } from "./api.js";
import { handleSubmit } from "./forms.js";
import { CATEGORY_LABELS, el, facts, formatDate, historyList, statusBadge } from "./ui.js";

const form = document.querySelector("#track-form");
const result = document.querySelector("#result");

const AI_MESSAGES = {
  pending: "The AI summary is being prepared. Check again in a minute.",
  failed: "An AI summary is not available for this complaint.",
  not_configured: "An AI summary is not available for this complaint.",
};

handleSubmit(form, "Checking…", async () => {
  result.hidden = true;
  const complaint = await api(`/complaints/track/${encodeURIComponent(form.code.value.trim())}`);

  result.replaceChildren(
    el("h2", {}, complaint.title),
    facts([
      ["Tracking code", complaint.trackingCode],
      ["Status", statusBadge(complaint.status)],
      ["Category", CATEGORY_LABELS[complaint.category] ?? "Not decided yet"],
      ["Submitted", formatDate(complaint.submittedAt)],
    ]),
    el("h3", {}, "Summary written by AI"),
    complaint.aiSummary
      ? el("p", {}, complaint.aiSummary)
      : el("p", { class: "muted" }, AI_MESSAGES[complaint.aiStatus]),
    el("h3", {}, "Status history"),
    historyList(complaint.statusHistory),
  );
  result.hidden = false;
});

// Links such as track.html?code=CF-AB23CD45 show the result straight away.
const codeFromLink = new URLSearchParams(location.search).get("code");
if (codeFromLink) {
  form.code.value = codeFromLink;
  form.requestSubmit();
}
