const FILES = [
  "data/markalar_1.json",
  "data/markalar_2.json",
  "data/markalar_3.json",
  "data/markalar_4.json",
  "data/markalar_5.json",
  "data/markalar_6.json"
];

let ALL_ITEMS = [];

function repairAndParse(text) {
  let s = text.trim();
  const start = s.indexOf("[");
  if (start === -1) return [];
  s = s.slice(start);
  try {
    const parsed = JSON.parse(s);
    return Array.isArray(parsed) ? parsed : (parsed.markalar || []);
  } catch {
    const lastBrace = s.lastIndexOf("}");
    if (lastBrace !== -1) {
      const fixed = s.slice(0, lastBrace + 1) + "]";
      try { return JSON.parse(fixed); } catch { return []; }
    }
    return [];
  }
}

async function loadData() {
  const statusEl = document.getElementById("status");
  const inputEl = document.getElementById("q");
  const map = new Map();

  for (const url of FILES) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const text = await res.text();
      const items = repairAndParse(text);
      for (const item of items) {
        if (!item) continue;
        const key = item.id || item.barkod || item.ad;
        if (key && !map.has(key)) map.set(key, item);
      }
      if (statusEl) statusEl.textContent = `Yükleniyor... (${map.size} kayıt)`;
    } catch (e) {
      console.warn("Parça atlandı:", url, e);
    }
  }

  ALL_ITEMS = Array.from(map.values());
  if (statusEl) statusEl.textContent = `${ALL_ITEMS.length} kayıt hazır. Arama yapabilirsiniz.`;
  if (inputEl) { inputEl.disabled = false; inputEl.focus(); }
}

function render(query) {
  const box = document.getElementById("results");
  if (!box) return;
  const q = query.trim().toLowerCase();
  if (!q) { box.innerHTML = ""; return; }

  const matches = [];
  for (const item of ALL_ITEMS) {
    const hay = `${item.ad || ""} ${item.barkod || ""} ${item.kategori || ""}`.toLowerCase();
    if (hay.includes(q)) {
      matches.push(item);
      if (matches.length >= 40) break;
    }
  }

  if (!matches.length) {
    box.innerHTML = "<p>Sonuç bulunamadı.</p>";
    return;
  }

  box.innerHTML = matches.map(m => {
    const d = (m.durum || m.status || "").toUpperCase();
    const cls = d.includes("LOCAL") || d.includes("YERL") ? "local"
              : d.includes("BOYCOTT") || d.includes("BOYKOT") ? "boycott" : "other";
    return `<div class="card">
      <strong>${m.ad || "İsimsiz"}</strong>
      ${d ? `<span class="badge ${cls}">${d}</span>` : ""}
      <div style="font-size:.85rem;color:#475569;margin-top:4px;">
        ${m.barkod ? `Barkod: ${m.barkod}` : ""}
        ${m.mensei ? ` · Menşei: ${m.mensei}` : ""}
      </div>
    </div>`;
  }).join("");
}

const qEl = document.getElementById("q");
if (qEl) qEl.addEventListener("input", e => render(e.target.value));
loadData();