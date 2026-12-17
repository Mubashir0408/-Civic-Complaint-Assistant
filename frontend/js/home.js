const statusText = document.querySelector("#status");

try {
  const response = await fetch("/api/health");
  const health = await response.json();
  statusText.textContent =
    health.status === "ok" ? "The service is running." : "The service has a problem right now. Please try again later.";
} catch {
  statusText.textContent = "The server could not be reached.";
}
