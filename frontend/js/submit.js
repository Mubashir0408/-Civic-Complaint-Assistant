import { api } from "./api.js";
import { handleSubmit } from "./forms.js";

const form = document.querySelector("#complaint-form");
const success = document.querySelector("#success");

handleSubmit(form, "Saving…", async () => {
  const complaint = Object.fromEntries(new FormData(form));
  if (!complaint.category) delete complaint.category;

  // The server replies only after MongoDB has stored the complaint.
  const { trackingCode } = await api("/complaints", { method: "POST", body: complaint });

  document.querySelector("#tracking-code").textContent = trackingCode;
  document.querySelector("#track-link").href = `track.html?code=${encodeURIComponent(trackingCode)}`;
  form.reset();
  form.hidden = true;
  success.hidden = false;
  success.focus();
});

document.querySelector("#another").addEventListener("click", () => {
  success.hidden = true;
  form.hidden = false;
  form.querySelector("#title").focus();
});
