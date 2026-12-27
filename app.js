const FILES = [
  "data/markalar_1.json",
  "data/markalar_2.json",
  "data/markalar_3.json",
  "data/markalar_4.json",
  "data/markalar_5.json",
  "data/markalar_6.json"
];

let ALL_ITEMS = [];

function extractItems(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (!parsed || typeof parsed !== "object") return [];
  for (const key of ["markalar", "items", "brands", "data", "records"]) {
    if (Array.isArray(parsed[key])) return parsed[key];
  }
  return [];
}

function repairAndParse(text) {
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];
  try {
    return extractItems(JSON.parse(clean));
  } catch {
    const startArr = clean.indexOf("[");
    const startObj = clean.indexOf("{");
    const start =
      startArr === -1 ? startObj : startObj === -1 ? startArr : Math.min(startArr, startObj);
    if (start === -1) return [];
    const slice = clean.slice(start);
    const lastBrace = slice.lastIndexOf("}");
    if (lastBrace === -1) return [];
    const suffix = slice.trimStart().startsWith("[") ? "]" : "}";
    try {
      return extractItems(JSON.parse(slice.slice(0, lastBrace + 1) + suffix));
    } catch {
      return [];
    }
  }
}

function getBarcodeText(item) {
  const raw = item.barkod ?? item.barcode ?? item.barkodlar ?? item.barcodes ?? "";
  if (Array.isArray(raw)) return raw.join(", ");
  return String(raw || "");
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
        if (!item || typeof item !== "object") continue;
        const key = item.id || getBarcodeText(item) || item.marka_adi || item.ad;
        if (key && !map.has(key)) map.set(key, item);
      }
      if (statusEl) statusEl.textContent = `Yükleniyor... (${map.size} kayıt)`;
    } catch (e) {
      console.warn("Parça atlandı:", url, e);
    }
  }

  ALL_ITEMS = Array.from(map.values());
  if (statusEl) statusEl.textContent = `${ALL_ITEMS.length} kayıt hazır. Arama yapabilirsiniz.`;
  if (inputEl) {
    inputEl.disabled = false;
    inputEl.focus();
  }
}

function render(query) {
  const box = document.getElementById("results");
  if (!box) return;
  const q = query.trim().toLowerCase();
  if (!q) {
    box.innerHTML = "";
    return;
  }

  const matches = [];
  for (const item of ALL_ITEMS) {
    const ad = item.marka_adi || item.ad || "";
    const barkod = getBarcodeText(item);
    const kategori = item.kategori || "";
    const cati = item.cati_sirket || "";
    const hay = `${ad} ${barkod} ${kategori} ${cati}`.toLowerCase();
    if (hay.includes(q)) {
      matches.push(item);
      if (matches.length >= 40) break;
    }
  }

  if (!matches.length) {
    box.innerHTML = "<p>Sonuç bulunamadı.</p>";
    return;
  }

  box.innerHTML = matches
    .map(m => {
      const ad = m.marka_adi || m.ad || "İsimsiz";
      const d = String(m.durum || m.status || "").toUpperCase();
      const cls =
        d.includes("LOCAL") || d.includes("YERL")
          ? "local"
          : d.includes("BOYCOTT") || d.includes("BOYKOT")
            ? "boycott"
            : "other";
      const barkod = getBarcodeText(m);
      const mensei = m.mensei || "";
      const cati = m.cati_sirket || "";
      return `<div class="card">
        <strong>${ad}</strong>
        ${d ? `<span class="badge ${cls}">${d}</span>` : ""}
        <div style="font-size:.85rem;color:#475569;margin-top:4px;">
          ${barkod ? `Barkod: ${barkod}` : ""}
          ${mensei ? ` · Menşei: ${mensei}` : ""}
          ${cati ? ` · Çatı: ${cati}` : ""}
        </div>
      </div>`;
    })
    .join("");
}

const qEl = document.getElementById("q");
if (qEl) qEl.addEventListener("input", e => render(e.target.value));
loadData();
