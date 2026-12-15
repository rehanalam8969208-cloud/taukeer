const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbyROpduTAIVtYiju_429vsdeNUjaRorfNw0TiGuP7FPv9h1IAuBXn5F5IXzlVxY2OVp3A/exec";

let rowsData = [];
let manualNet = false;

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__toastT);
  window.__toastT = setTimeout(() => { el.style.display = "none"; }, 2000);
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute("data-theme") || "light";
  const next = cur === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("kmb_theme", next);
  document.getElementById("themeToggleBtn").textContent = next === "light" ? "Dark Mode" : "Light Mode";
}

function fmtDate(v) {
  if (!v) return "";
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  return s;
}

async function apiGet(q) {
  const res = await fetch(WEB_APP_URL + "?" + q);
  return res.json();
}

async function apiPost(payload) {
  const res = await fetch(WEB_APP_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

async function loadData() {
  try {
    const res = await apiGet("action=entries");
    if (res && res.status === "success") {
      rowsData = res.data || [];
    }
  } catch (e) {
    // Keep table interactive
  }
  renderBook();
}

function computeNetKg(row) {
  if (row.net_wt !== "" && row.net_wt !== undefined && row.net_wt !== null && !isNaN(Number(row.net_wt))) {
    return Number(row.net_wt);
  }
  const gross = Number(row.gross_wt || 0);
  const tare = Number(row.tare_wt || 0);
  return Math.max(0, gross - tare);
}

function renderBook() {
  const q = (document.getElementById("searchBox").value || "").trim().toLowerCase();
  const cat = document.getElementById("catFilter").value || "ALL";

  const filtered = rowsData.filter(r => {
    const mat = String(r.material || "").trim();
    const matchCat = cat === "ALL" || mat.toLowerCase() === cat.toLowerCase();
    const hay = `${fmtDate(r.date)} ${mat} ${r.vehicle_no || ""} ${r.slip_no || ""} ${r.remark || ""}`.toLowerCase();
    const matchQ = !q || hay.includes(q);
    return matchCat && matchQ;
  });

  const chrono = [...filtered].reverse();
  const gapBySlip = {};
  for (let i = 0; i < chrono.length; i++) {
    const curNet = computeNetKg(chrono[i]);
    if (i === 0) {
      gapBySlip[i] = 0;
    } else {
      const prevNet = computeNetKg(chrono[i - 1]);
      gapBySlip[i] = Number(((curNet - prevNet) / 1000).toFixed(3));
    }
  }

  let totalNetKg = 0;
  const matTons = { "12mm": 0, "6mm": 0, "20mm": 0, "M-Sand": 0 };

  filtered.forEach(r => {
    const net = computeNetKg(r);
    totalNetKg += net;
    const tons = net / 1000;
    const mKey = String(r.material || "").trim();
    if (mKey === "12mm") matTons["12mm"] += tons;
    else if (mKey === "6mm") matTons["6mm"] += tons;
    else if (mKey === "20mm") matTons["20mm"] += tons;
    else if (mKey.toLowerCase().includes("sand")) matTons["M-Sand"] += tons;
  });

  document.getElementById("kpiCount").textContent = String(filtered.length);
  document.getElementById("kpiNetKg").textContent = `${Math.round(totalNetKg).toLocaleString("en-IN")} kg`;
  document.getElementById("kpiNetTons").textContent = `${(totalNetKg / 1000).toFixed(3)} Tons`;
  document.getElementById("kpi12_6").textContent = `${matTons["12mm"].toFixed(3)} T / ${matTons["6mm"].toFixed(3)} T`;
  document.getElementById("kpi20_msand").textContent = `${matTons["20mm"].toFixed(3)} T / ${matTons["M-Sand"].toFixed(3)} T`;

  const tbody = document.getElementById("bookTableBody");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">No entries found. Click "+ New Entry" to add Date, Material, Empty &amp; Loaded weight.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((r, idx) => {
    const tare = Number(r.tare_wt || 0);
    const gross = Number(r.gross_wt || 0);
    const net = computeNetKg(r);
    const tons = (net / 1000).toFixed(3);
    const chronoIdx = filtered.length - 1 - idx;
    const gap = gapBySlip[chronoIdx] || 0;
    const gapLabel = (gap > 0 ? "+" : "") + gap.toFixed(3) + " T";

    return `
      <tr onclick="openBill(${idx})">
        <td><strong>${fmtDate(r.date) || "-"}</strong></td>
        <td><span class="mat-pill">${r.material || "-"}</span></td>
        <td>${tare.toLocaleString("en-IN")} kg</td>
        <td>${gross.toLocaleString("en-IN")} kg</td>
        <td><strong>${net.toLocaleString("en-IN")} kg</strong><div class="brand-sub">${tons} T</div></td>
        <td><strong>${gapLabel}</strong></td>
        <td onclick="event.stopPropagation()">
          <button type="button" class="pill-btn" onclick="openBill(${idx})">Bill</button>
        </td>
      </tr>
    `;
  }).join("");

  window.__viewRows = filtered;
  window.__viewGaps = gapBySlip;
}

function openNewEntry() {
  manualNet = false;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  document.getElementById("fDate").value = today;
  document.getElementById("fMaterial").value = "12mm";
  document.getElementById("fTare").value = "";
  document.getElementById("fGross").value = "";
  document.getElementById("fNet").value = "";
  document.getElementById("fVehicle").value = "";
  document.getElementById("fRemark").value = "";

  syncNetCalc(false);
  document.getElementById("entryModal").classList.add("open");
}

function closeEntryModal() {
  document.getElementById("entryModal").classList.remove("open");
}

function syncNetCalc(isManualEdit) {
  if (isManualEdit) {
    manualNet = true;
  }
  const tare = Number(document.getElementById("fTare").value || 0);
  const gross = Number(document.getElementById("fGross").value || 0);
  const netInput = document.getElementById("fNet");

  let netVal = Number(netInput.value || 0);
  if (!manualNet) {
    netVal = Math.max(0, gross - tare);
    netInput.value = netVal;
  }

  const prevNet = rowsData.length ? computeNetKg(rowsData[0]) : netVal;
  const gapTons = rowsData.length ? ((netVal - prevNet) / 1000) : 0;

  document.getElementById("prevNet").textContent = `${netVal} kg`;
  document.getElementById("prevTons").textContent = `${(netVal / 1000).toFixed(3)} T`;
  document.getElementById("prevGap").textContent = `${(gapTons > 0 ? "+" : "")}${gapTons.toFixed(3)} T`;
}

async function saveEntry(ev) {
  ev.preventDefault();
  const tare = Number(document.getElementById("fTare").value || 0);
  const gross = Number(document.getElementById("fGross").value || 0);
  const netRaw = document.getElementById("fNet").value;
  const net = (netRaw !== "" && netRaw !== null) ? Number(netRaw) : Math.max(0, gross - tare);
  const tons = Number((net / 1000).toFixed(3));

  const payload = {
    action: "add_entry",
    slip_no: "MAT-" + String(Date.now()).slice(-6),
    date: document.getElementById("fDate").value,
    material: document.getElementById("fMaterial").value,
    tare_wt: tare,
    gross_wt: gross,
    net_wt: net,
    tons: tons,
    rate_per_ton: 0,
    amount: 0,
    vehicle_no: document.getElementById("fVehicle").value.trim().toUpperCase(),
    remark: document.getElementById("fRemark").value.trim()
  };

  await apiPost(payload);
  closeEntryModal();
  showToast("Entry Saved");
  await loadData();
}

function openBill(idx) {
  const list = window.__viewRows || rowsData;
  const r = list[idx];
  if (!r) return;
  const tare = Number(r.tare_wt || 0);
  const gross = Number(r.gross_wt || 0);
  const net = computeNetKg(r);
  const tons = (net / 1000).toFixed(3);
  const chronoIdx = list.length - 1 - idx;
  const gap = (window.__viewGaps && window.__viewGaps[chronoIdx]) || 0;

  document.getElementById("billDate").textContent = fmtDate(r.date) || "-";
  document.getElementById("billMat").textContent = r.material || "-";
  document.getElementById("billVeh").textContent = r.vehicle_no || "-";
  document.getElementById("billMatCell").textContent = r.material || "-";
  document.getElementById("billNote").textContent = r.remark || "";
  document.getElementById("billTare").textContent = tare.toLocaleString("en-IN");
  document.getElementById("billGross").textContent = gross.toLocaleString("en-IN");
  document.getElementById("billNet").textContent = net.toLocaleString("en-IN");
  document.getElementById("billTons").textContent = `${tons} T`;
  document.getElementById("billGap").textContent = `${(gap > 0 ? "+" : "")}${gap.toFixed(3)} T`;

  document.getElementById("billModal").classList.add("open");
}

function closeBillModal() {
  document.getElementById("billModal").classList.remove("open");
}

(function init() {
  const savedTheme = localStorage.getItem("kmb_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  document.getElementById("themeToggleBtn").textContent = savedTheme === "light" ? "Dark Mode" : "Light Mode";
  loadData();
})();
