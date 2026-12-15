const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbyROpduTAIVtYiju_429vsdeNUjaRorfNw0TiGuP7FPv9h1IAuBXn5F5IXzlVxY2OVp3A/exec";

let entries = [];
let manualNet = false;

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 2000);
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute("data-theme") || "light";
  const next = cur === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("skd_theme", next);
  document.getElementById("btnTheme").textContent = next === "light" ? "Dark" : "Light";
}

function switchTab(tab) {
  document.getElementById("page-dashboard").classList.toggle("active", tab === "dashboard");
  document.getElementById("page-search").classList.toggle("active", tab === "search");
  document.getElementById("nav-dashboard").classList.toggle("active", tab === "dashboard");
  document.getElementById("nav-search").classList.toggle("active", tab === "search");
  if (tab === "search") renderSearch();
}

function fmtDate(val) {
  if (!val) return "";
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  return s;
}

function netKgOf(row) {
  if (row.net_wt !== "" && row.net_wt !== undefined && row.net_wt !== null && !isNaN(Number(row.net_wt))) {
    return Number(row.net_wt);
  }
  return Math.max(0, Number(row.gross_wt || 0) - Number(row.tare_wt || 0));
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
      entries = res.data || [];
    }
  } catch (e) {
    // Keep UI usable
  }
  renderDashboard();
  renderSearch();
}

function buildRowsHtml(list, gapMap) {
  if (!list.length) {
    return `<tr><td colspan="6" class="empty">No entries found</td></tr>`;
  }
  return list.map((r, idx) => {
    const tare = Number(r.tare_wt || 0);
    const gross = Number(r.gross_wt || 0);
    const net = netKgOf(r);
    const tons = (net / 1000).toFixed(3);
    const chronoIdx = list.length - 1 - idx;
    const gap = gapMap[chronoIdx] || 0;
    const gapTxt = (gap > 0 ? "+" : "") + gap.toFixed(3) + " T";

    return `
      <tr onclick="openBillFromList('${gapMap === window.__searchGaps ? "search" : "dash"}', ${idx})">
        <td><strong>${fmtDate(r.date) || "-"}</strong></td>
        <td><span class="mat-badge">${r.material || "-"}</span></td>
        <td>E: ${tare.toLocaleString("en-IN")} kg<div class="brand-sub">L: ${gross.toLocaleString("en-IN")} kg</div></td>
        <td><strong>${net.toLocaleString("en-IN")} kg</strong><div class="brand-sub">${tons} T</div></td>
        <td><strong>${gapTxt}</strong></td>
        <td onclick="event.stopPropagation()">
          <button type="button" class="pill-btn" onclick="openBillFromList('${gapMap === window.__searchGaps ? "search" : "dash"}', ${idx})">Bill</button>
        </td>
      </tr>
    `;
  }).join("");
}

function computeGaps(list) {
  const chrono = [...list].reverse();
  const map = {};
  for (let i = 0; i < chrono.length; i++) {
    if (i === 0) {
      map[i] = 0;
    } else {
      map[i] = Number(((netKgOf(chrono[i]) - netKgOf(chrono[i - 1])) / 1000).toFixed(3));
    }
  }
  return map;
}

function renderDashboard() {
  let totalKg = 0;
  const mTons = { "12mm": 0, "6mm": 0, "20mm": 0, "M-Sand": 0 };

  entries.forEach(r => {
    const net = netKgOf(r);
    totalKg += net;
    const t = net / 1000;
    const m = String(r.material || "").trim();
    if (m === "12mm") mTons["12mm"] += t;
    else if (m === "6mm") mTons["6mm"] += t;
    else if (m === "20mm") mTons["20mm"] += t;
    else if (m.toLowerCase().includes("sand")) mTons["M-Sand"] += t;
  });

  document.getElementById("kpiTrips").textContent = String(entries.length);
  document.getElementById("kpiNetKg").textContent = `${Math.round(totalKg).toLocaleString("en-IN")} kg`;
  document.getElementById("kpiNetTons").textContent = `${(totalKg / 1000).toFixed(3)} Tons`;
  document.getElementById("kpi12_6").textContent = `${mTons["12mm"].toFixed(3)} T / ${mTons["6mm"].toFixed(3)} T`;
  document.getElementById("kpi20_msand").textContent = `${mTons["20mm"].toFixed(3)} T / ${mTons["M-Sand"].toFixed(3)} T`;

  window.__dashRows = entries;
  window.__dashGaps = computeGaps(entries);
  document.getElementById("dashTableBody").innerHTML = buildRowsHtml(entries, window.__dashGaps);
}

function renderSearch() {
  const q = (document.getElementById("sQuery").value || "").trim().toLowerCase();
  const mat = document.getElementById("sMaterial").value || "ALL";
  const fromD = document.getElementById("sDateFrom").value || "";
  const toD = document.getElementById("sDateTo").value || "";

  const filtered = entries.filter(r => {
    const dStr = fmtDate(r.date);
    const mStr = String(r.material || "").trim();
    if (mat !== "ALL" && mStr.toLowerCase() !== mat.toLowerCase()) return false;
    if (fromD && dStr && dStr < fromD) return false;
    if (toD && dStr && dStr > toD) return false;
    if (q) {
      const hay = `${dStr} ${mStr} ${r.vehicle_no || ""} ${r.slip_no || ""} ${r.remark || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  document.getElementById("searchCount").textContent = String(filtered.length);
  window.__searchRows = filtered;
  window.__searchGaps = computeGaps(filtered);
  document.getElementById("searchTableBody").innerHTML = buildRowsHtml(filtered, window.__searchGaps);
}

function clearFilters() {
  document.getElementById("sQuery").value = "";
  document.getElementById("sMaterial").value = "ALL";
  document.getElementById("sDateFrom").value = "";
  document.getElementById("sDateTo").value = "";
  renderSearch();
}

function openEntryModal() {
  manualNet = false;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  document.getElementById("fDate").value = today;
  document.getElementById("fMaterial").value = "12mm";
  document.getElementById("fTare").value = "";
  document.getElementById("fGross").value = "";
  document.getElementById("fNet").value = "";
  document.getElementById("fMobile").value = "";
  document.getElementById("fNote").value = "";

  calcWeights(false);
  document.getElementById("entryModal").classList.add("open");
}

function closeEntryModal() {
  document.getElementById("entryModal").classList.remove("open");
}

function calcWeights(isManual) {
  if (isManual) manualNet = true;
  const tare = Number(document.getElementById("fTare").value || 0);
  const gross = Number(document.getElementById("fGross").value || 0);
  const netInput = document.getElementById("fNet");

  let netVal = Number(netInput.value || 0);
  if (!manualNet) {
    netVal = Math.max(0, gross - tare);
    netInput.value = netVal;
  }

  const prevNet = entries.length ? netKgOf(entries[0]) : netVal;
  const gapTons = entries.length ? ((netVal - prevNet) / 1000) : 0;

  document.getElementById("calcNet").textContent = `${netVal} kg`;
  document.getElementById("calcTons").textContent = `${(netVal / 1000).toFixed(3)} T`;
  document.getElementById("calcGap").textContent = `${(gapTons > 0 ? "+" : "")}${gapTons.toFixed(3)} T`;
}

async function submitEntry(ev) {
  ev.preventDefault();
  const tare = Number(document.getElementById("fTare").value || 0);
  const gross = Number(document.getElementById("fGross").value || 0);
  const netRaw = document.getElementById("fNet").value;
  const net = (netRaw !== "" && netRaw !== null) ? Number(netRaw) : Math.max(0, gross - tare);
  const tons = Number((net / 1000).toFixed(3));

  const payload = {
    action: "add_entry",
    slip_no: "SKD-" + String(Date.now()).slice(-6),
    date: document.getElementById("fDate").value,
    material: document.getElementById("fMaterial").value,
    tare_wt: tare,
    gross_wt: gross,
    net_wt: net,
    tons: tons,
    rate_per_ton: 0,
    amount: 0,
    vehicle_no: document.getElementById("fMobile").value.trim().toUpperCase(),
    remark: document.getElementById("fNote").value.trim()
  };

  await apiPost(payload);
  closeEntryModal();
  showToast("Saved to SKD ASPHALT");
  await loadData();
}

function openBillFromList(source, idx) {
  const list = source === "search" ? (window.__searchRows || []) : (window.__dashRows || entries);
  const gaps = source === "search" ? (window.__searchGaps || {}) : (window.__dashGaps || {});
  const r = list[idx];
  if (!r) return;

  const tare = Number(r.tare_wt || 0);
  const gross = Number(r.gross_wt || 0);
  const net = netKgOf(r);
  const tons = (net / 1000).toFixed(3);
  const chronoIdx = list.length - 1 - idx;
  const gap = gaps[chronoIdx] || 0;

  document.getElementById("bDate").textContent = fmtDate(r.date) || "-";
  document.getElementById("bMat").textContent = r.material || "-";
  document.getElementById("bRef").textContent = r.vehicle_no || r.slip_no || "-";
  document.getElementById("bMatCell").textContent = r.material || "-";
  document.getElementById("bNote").textContent = r.remark || "";
  document.getElementById("bTare").textContent = tare.toLocaleString("en-IN");
  document.getElementById("bGross").textContent = gross.toLocaleString("en-IN");
  document.getElementById("bNet").textContent = net.toLocaleString("en-IN");
  document.getElementById("bTons").textContent = `${tons} T`;
  document.getElementById("bGap").textContent = `${(gap > 0 ? "+" : "")}${gap.toFixed(3)} T`;

  document.getElementById("billModal").classList.add("open");
}

function closeBillModal() {
  document.getElementById("billModal").classList.remove("open");
}

document.addEventListener("DOMContentLoaded", () => {
  const plusBtn = document.getElementById("btnCenterPlus");
  if (plusBtn) {
    plusBtn.addEventListener("click", (e) => {
      e.preventDefault();
      openEntryModal();
    });
  }
});

(function boot() {
  const savedTheme = localStorage.getItem("skd_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  document.getElementById("btnTheme").textContent = savedTheme === "light" ? "Dark" : "Light";
  loadData();
})();
