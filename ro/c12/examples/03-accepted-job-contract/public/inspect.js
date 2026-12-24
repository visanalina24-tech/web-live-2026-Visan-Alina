// Măsoară durata unei cereri HTTP. Afișează antetele și corpul real doar când răspunde serverul.
const form = document.querySelector("form");
const controls = document.querySelector("fieldset");
const status = document.querySelector("strong");
const duration = document.querySelector("output");
const headers = document.querySelector("#headers");
const body = document.querySelector("#body");
const link = document.querySelector("a");
const timeline = document.querySelector("ol");

function log(event) {
  const item = document.createElement("li");
  item.textContent = new Date().toISOString().slice(11, 23) + " UTC · " + event;
  timeline.prepend(item);
}

form.onsubmit = async (event) => {
  event.preventDefault();
  const format = document.querySelector("#format").value;
  const fail = document.querySelector("#fail").checked;
  controls.disabled = true;
  link.hidden = true;
  link.removeAttribute("href");
  headers.textContent = body.textContent = "—";
  status.dataset.state = "pending";
  status.textContent = "În așteptarea răspunsului";
  log(`POST /exports · ${format} · fail=${fail}`);

  const start = performance.now();
  duration.textContent = "—";
  try {
    const response = await fetch("/exports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format, simulation: { fail } }),
    });
    const data = await response.json();
    status.dataset.state = response.status === 202 ? "success" : "error";
    status.textContent = `${response.status} ${response.statusText}`;
    headers.textContent = Array.from(
      response.headers,
      ([name, value]) => `${name}: ${value}`,
    ).join("\n");
    body.textContent = JSON.stringify(data, null, 2);
    if (response.status === 202 && response.headers.has("Location")) {
      link.href = response.headers.get("Location");
      link.hidden = false;
    }
  } catch {
    status.dataset.state = "error";
    status.textContent = "Răspuns indisponibil";
  } finally {
    duration.textContent = Math.round(performance.now() - start) + " ms";
    log(status.textContent + " · " + duration.textContent);
    controls.disabled = false;
  }
};
