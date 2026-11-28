// Lightweight imperative toast — no extra library needed
let container: HTMLDivElement | null = null;

function getContainer() {
  if (!container) {
    container = document.createElement("div");
    container.style.cssText =
      "position:fixed;bottom:80px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;";
    document.body.appendChild(container);
  }
  return container;
}

export default function toast(message: string, duration = 3000) {
  const el = document.createElement("div");
  el.style.cssText =
    "background:#1f2937;color:#f9fafb;padding:10px 18px;border-radius:999px;font-size:14px;box-shadow:0 4px 24px rgba(0,0,0,.4);opacity:0;transition:opacity .2s;";
  el.textContent = message;
  getContainer().appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = "1";
    setTimeout(() => {
      el.style.opacity = "0";
      setTimeout(() => el.remove(), 200);
    }, duration);
  });
}
