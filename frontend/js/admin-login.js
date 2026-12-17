import { api } from "./api.js";
import { handleSubmit } from "./forms.js";

const form = document.querySelector("#login-form");

handleSubmit(form, "Logging in…", async () => {
  await api("/admin/login", { method: "POST", body: Object.fromEntries(new FormData(form)) });
  location.replace("admin.html");
});
