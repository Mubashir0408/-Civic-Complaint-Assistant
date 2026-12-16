const statusText = document.querySelector("#status");

try {
  const response = await fetch("/api/health");
  const health = await response.json();
  statusText.textContent = `Server: ${health.status}. Database: ${health.database}.`;
} catch {
  statusText.textContent = "The server could not be reached.";
}
