import { api } from "./api.js";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  el,
  facts,
  formatDate,
  historyList,
  priorityBadge,
  statusBadge,
} from "./ui.js";

const dialog = document.querySelector("#details");

/** Loads one complaint and shows it in the dialog. */
export async function openDetails(trackingCode, handlers) {
  const complaint = await api(`/admin/complaints/${trackingCode}`);
  render(complaint, handlers);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function selectField(label, name, options, current) {
  const select = el("select", { id: `edit-${name}`, name });
  if (!current) select.append(el("option", { value: "" }, "Not decided"));
  for (const [value, text] of Object.entries(options)) select.append(el("option", { value }, text));
  select.value = current ?? "";
  return el("div", { class: "field" }, el("label", { for: `edit-${name}` }, label), select);
}

function aiSection(complaint, runAnalysis) {
  const { aiAnalysis } = complaint;
  const heading = el("h3", {}, "AI analysis");
  if (aiAnalysis.status === "completed") {
    return [
      heading,
      el(
        "div",
        { class: "ai-box" },
        el("p", { class: "muted" }, `Suggestion from ${aiAnalysis.model}. It can be wrong, so check it against the description.`),
        facts([
          ["Summary", aiAnalysis.summary],
          ["Category", CATEGORY_LABELS[aiAnalysis.category]],
          ["Priority", priorityBadge(aiAnalysis.priority)],
          ["Reason", aiAnalysis.priorityReason],
          ["Key details", el("ul", { class: "history" }, aiAnalysis.keyDetails.map((detail) => el("li", {}, detail)))],
          ["Suggested department", aiAnalysis.suggestedDepartment],
        ]),
      ),
    ];
  }

  const explanation = {
    pending: "The analysis has not finished yet. Close this and open it again in a minute, or run it again if it seems stuck.",
    failed: "The analysis failed. The complaint itself was saved normally.",
    not_configured: "No AI service was set up when this complaint arrived.",
  }[aiAnalysis.status];
  const button = el("button", { type: "button", class: "button secondary" }, "Run AI analysis");
  button.addEventListener("click", () => runAnalysis(button));
  return [heading, el("div", { class: "ai-box" }, el("p", {}, explanation), button)];
}

function duplicateSection(complaint, handlers) {
  if (complaint.possibleDuplicates.length === 0) return [];
  const items = complaint.possibleDuplicates.map((other) => {
    const open = el("button", { type: "button", class: "link-button" }, `${other.trackingCode}: ${other.title}`);
    open.addEventListener("click", () => openDetails(other.trackingCode, handlers).catch(handlers.onError));
    return el(
      "li",
      {},
      open,
      ` ${other.location}. ${Math.round(other.similarity * 100)}% similar. `,
      statusBadge(other.status),
    );
  });
  return [
    el("h3", {}, "Possible duplicates"),
    el("p", { class: "muted" }, "Earlier open complaints with similar wording and location. Please check them yourself."),
    el("ul", { class: "history" }, items),
  ];
}

/** `result` is the outcome of the last action, such as { ok: true, text: "Changes saved." }. */
function render(complaint, handlers, result) {
  const message = el("p", { class: result?.ok ? "message ok" : "message error", role: "status" }, result?.text ?? "");
  message.hidden = !result;

  /** Sends a change, then redraws the dialog with what the server actually stored. */
  async function send(button, busyText, request, describeResult) {
    const idleText = button.textContent;
    button.disabled = true;
    button.textContent = busyText;
    message.hidden = true;
    try {
      const updated = await request();
      render(updated, handlers, describeResult(updated));
      handlers.onChange();
    } catch (error) {
      if (error.status === 401) return handlers.onError(error);
      message.className = "message error";
      message.textContent = Object.values(error.fields ?? {})[0] ?? error.message;
      message.hidden = false;
      button.disabled = false;
      button.textContent = idleText;
    }
  }

  const close = el("button", { type: "button", class: "button secondary" }, "Close");
  close.addEventListener("click", () => dialog.close());

  const save = el("button", { type: "submit", class: "button" }, "Save changes");
  const form = el(
    "form",
    {},
    el(
      "div",
      { class: "edit-grid" },
      selectField("Status", "status", STATUS_LABELS, complaint.status),
      selectField("Priority", "priority", PRIORITY_LABELS, complaint.priority),
      selectField("Category", "category", CATEGORY_LABELS, complaint.category),
    ),
    el(
      "div",
      { class: "field" },
      el("label", { for: "edit-note" }, "Add a note (only admins can see notes)"),
      el("textarea", { id: "edit-note", name: "note", rows: "3", maxlength: "1000" }),
    ),
    save,
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const entries = [...new FormData(form)].map(([name, value]) => [name, value.trim()]);
    const changes = Object.fromEntries(entries.filter(([name, value]) => value && value !== complaint[name]));
    if (Object.keys(changes).length === 0) {
      message.className = "message error";
      message.textContent = "There are no changes to save.";
      message.hidden = false;
      return;
    }
    const request = () => api(`/admin/complaints/${complaint.trackingCode}`, { method: "PATCH", body: changes });
    send(save, "Saving…", request, () => ({ ok: true, text: "Changes saved." }));
  });

  const runAnalysis = (button) =>
    send(
      button,
      "Analyzing…",
      () => api(`/admin/complaints/${complaint.trackingCode}/analyze`, { method: "POST" }),
      ({ aiAnalysis }) =>
        aiAnalysis.status === "completed"
          ? { ok: true, text: "Analysis finished." }
          : { ok: false, text: "The analysis did not succeed. You can try again." },
    );

  dialog.replaceChildren(
    el("div", { class: "title-row" }, el("h2", { id: "details-title" }, complaint.title), close),
    message,
    facts([
      ["Tracking code", complaint.trackingCode],
      ["Submitted", formatDate(complaint.createdAt)],
      ["Location", complaint.location],
      ["Status", statusBadge(complaint.status)],
      ["Priority", priorityBadge(complaint.priority)],
      ["Category", CATEGORY_LABELS[complaint.category] ?? "Not decided"],
    ]),
    el("h3", {}, "Description"),
    el("p", { class: "prewrap" }, complaint.description),
    ...duplicateSection(complaint, handlers),
    ...aiSection(complaint, runAnalysis),
    el("h3", {}, "Update this complaint"),
    form,
    el("h3", {}, "Notes"),
    complaint.adminNotes.length > 0
      ? el("ul", { class: "history" }, complaint.adminNotes.map((note) => el("li", { class: "prewrap" }, `${formatDate(note.createdAt)}: ${note.text}`)))
      : el("p", { class: "muted" }, "No notes yet."),
    el("h3", {}, "Status history"),
    historyList(complaint.statusHistory),
  );
}
