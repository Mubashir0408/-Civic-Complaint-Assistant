/** Shows one message per field, e.g. { title: "Title is required" }, and clears the other fields. */
export function showFieldErrors(form, errors) {
  for (const input of form.querySelectorAll("input, select, textarea")) {
    const message = errors[input.name] ?? "";
    const place = document.getElementById(`${input.id}-error`);
    if (place) place.textContent = message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
  }
  form.querySelector('[aria-invalid="true"]')?.focus();
}

/** Checks the required, minlength and maxlength rules written in the HTML. */
export function findFieldErrors(form) {
  const errors = {};
  for (const input of form.querySelectorAll("input, select, textarea")) {
    const length = input.value.trim().length;
    if (input.required && length === 0) errors[input.name] = "This field is required.";
    else if (input.minLength > 0 && length < input.minLength) errors[input.name] = `Use at least ${input.minLength} characters.`;
    else if (input.maxLength > 0 && length > input.maxLength) errors[input.name] = `Use ${input.maxLength} characters or fewer.`;
  }
  return errors;
}

/**
 * Connects a form to an action. It validates first, disables the button while waiting,
 * and shows any error the server returns.
 */
export function handleSubmit(form, busyText, action) {
  const button = form.querySelector('[type="submit"]');
  const idleText = button.textContent;
  const formError = form.querySelector("#form-error");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    formError.hidden = true;
    const errors = findFieldErrors(form);
    showFieldErrors(form, errors);
    if (Object.keys(errors).length > 0) return;

    button.disabled = true;
    button.textContent = busyText;
    try {
      await action();
    } catch (error) {
      formError.textContent = error.message;
      formError.hidden = false;
      if (error.fields) showFieldErrors(form, error.fields);
    } finally {
      button.disabled = false;
      button.textContent = idleText;
    }
  });
}
