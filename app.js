const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbyROpduTAIVtYiju_429vsdeNUjaRorfNw0TiGuP7FPv9h1IAuBXn5F5IXzlVxY2OVp3A/exec";

let entries = [];
let materials = [];
let activeBillItem = null;
let manualNetOverride = false;
let manualTonsOverride = false;

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 2200);
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute("data-theme") || "light";
  const next = cur === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("kwb_theme", next);
  document.getElementById("themeToggleBtn").textContent = next === "light" ? "Dark Mode" : "Light Mode";
}

function fmtMoney(num) {
  return "₹" + Number(num || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDateStr(val) {
  if (!val) return "";
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  return s;
}

async function apiGet(query) {
  const res = await fetch(WEB_APP_URL + "?" + query);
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

async function refreshEntries() {
  try {
    const [eRes, mRes] = await Promise.all([
      apiGet("action=entries"),
      apiGet("action=materials")
    ]);
    if (eRes && eRes.status === "success") entries = eRes.data || [];
    if (mRes && mRes.status === "success") materials = mRes.data || [];
  } catch (err) {
    // Keep UI responsive
  }
  populateMaterialFilters();
  renderDashboard();
}

function populateMaterialFilters() {
  const filterSel = document.getElementById("materialFilter");
  const dl = document.getElementById("materialDatalist");
  const names = new Set(["Jhalli"]);
  materials.forEach(m => { if (m.material_name) names.add(String(m.material_name).trim()); });
  entries.forEach(e => { if (e.material) names.add(String(e.material).trim()); });

  const currentFilter = filterSel.value || "ALL";
  filterSel.innerHTML = `<option value="ALL">All Materials</option>` +
    Array.from(names).map(n => `<option value="${n}">${n}</option>`).join("");
  if (Array.from(filterSel.options).some(o => o.value === currentFilter)) {
    filterSel.value = currentFilter;
  }

  dl.innerHTML = Array.from(names).map(n => `<option value="${n}">`).join("");
}

function onDefaultRateChange() {
  const r = Number(document.getElementById("defaultRateInput").value || 0);
  localStorage.setItem("kwb_default_rate", String(r));
  const fRate = document.getElementById("fRatePerTon");
  if (fRate && (!fRate.value || Number(fRate.value) === 0)) {
    fRate.value = r;
  }
}

function renderDashboard() {
  const q = (document.getElementById("searchInput").value || "").trim().toLowerCase();
  const matFilter = document.getElementById("materialFilter").value || "ALL";

  const filtered = entries.filter(row => {
    const matchMat = matFilter === "ALL" || String(row.material || "").toLowerCase() === matFilter.toLowerCase();
    const hay = `${row.slip_no || ""} ${row.vehicle_no || ""} ${row.party_name || ""} ${row.material || ""} ${row.date || ""}`.toLowerCase();
    const matchQ = !q || hay.includes(q);
    return matchMat && matchQ;
  });

  let totalNetKg = 0;
  let totalTons = 0;
  let totalTaxable = 0;
  const datesSet = new Set();

  filtered.forEach(r => {
    const gross = Number(r.gross_wt || 0);
    const tare = Number(r.tare_wt || 0);
    const net = (r.net_wt !== "" && r.net_wt !== undefined) ? Number(r.net_wt) : Math.max(0, gross - tare);
    const tons = (r.tons !== "" && r.tons !== undefined) ? Number(r.tons) : Number((net / 1000).toFixed(3));
    const rate = Number(r.rate_per_ton || 0);
    const amt = (r.amount !== "" && r.amount !== undefined) ? Number(r.amount) : Number((tons * rate).toFixed(2));
    totalNetKg += net;
    totalTons += tons;
    totalTaxable += amt;
    const dStr = fmtDateStr(r.date);
    if (dStr) datesSet.add(dStr);
  });

  const gstPct = 5;
  const grandTotal = totalTaxable * (1 + gstPct / 100);
  const sortedDates = Array.from(datesSet).sort();

  document.getElementById("kpiSlips").textContent = String(filtered.length);
  document.getElementById("kpiTons").textContent = `${totalTons.toFixed(3)} T`;
  document.getElementById("kpiNetKg").textContent = `${Math.round(totalNetKg).toLocaleString("en-IN")} kg Net Weight`;
  document.getElementById("kpiAmount").textContent = fmtMoney(grandTotal);
  document.getElementById("kpiPeriod").textContent = sortedDates.length
    ? (sortedDates.length === 1 ? sortedDates[0] : `${sortedDates[0]} to ${sortedDates[sortedDates.length - 1]}`)
    : "-";
  document.getElementById("kpiActiveDays").textContent = `${sortedDates.length} Active Days`;

  const tbody = document.getElementById("entriesTableBody");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">No weighment entries found. Click "+ New Weighment" to add.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((r, idx) => {
    const gross = Number(r.gross_wt || 0);
    const tare = Number(r.tare_wt || 0);
    const net = (r.net_wt !== "" && r.net_wt !== undefined) ? Number(r.net_wt) : Math.max(0, gross - tare);
    const tons = (r.tons !== "" && r.tons !== undefined) ? Number(r.tons) : Number((net / 1000).toFixed(3));
    const rate = Number(r.rate_per_ton || 0);
    const taxable = (r.amount !== "" && r.amount !== undefined) ? Number(r.amount) : Number((tons * rate).toFixed(2));
    const grand = taxable * 1.05;

    return `
      <tr onclick="openBillByIndex(${idx})">
        <td><strong>${r.slip_no || "-"}</strong><div class="brand-sub">${fmtDateStr(r.date)}</div></td>
        <td><strong>${r.vehicle_no || "-"}</strong><div class="brand-sub">${r.party_name || "Cash / Party"}</div></td>
        <td><span class="badge-mat">${r.material || "Jhalli"}</span></td>
        <td>G: ${gross} kg<div class="brand-sub">T: ${tare} kg</div></td>
        <td><strong>${net} kg</strong><div class="brand-sub">${tons.toFixed(3)} Ton</div></td>
        <td><strong>${fmtMoney(grand)}</strong></td>
        <td onclick="event.stopPropagation()">
          <button type="button" class="pill-btn" onclick="openBillByIndex(${idx})">Bill</button>
        </td>
      </tr>
    `;
  }).join("");

  window.__filteredEntries = filtered;
}

function openNewSlip() {
  manualNetOverride = false;
  manualTonsOverride = false;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const defRate = Number(localStorage.getItem("kwb_default_rate") || document.getElementById("defaultRateInput").value || 1200);

  document.getElementById("entryModalTitle").textContent = "New Weighment Entry";
  document.getElementById("fSlipNo").value = "WB-" + String(Date.now()).slice(-6);
  document.getElementById("fDate").value = today;
  document.getElementById("fVehicle").value = "";
  document.getElementById("fParty").value = "";
  document.getElementById("fMaterial").value = "Jhalli";
  document.getElementById("fRatePerTon").value = defRate;
  document.getElementById("fGrossWt").value = "";
  document.getElementById("fTareWt").value = "";
  document.getElementById("fNetWt").value = "";
  document.getElementById("fTons").value = "";
  document.getElementById("fGstPct").value = 5;
  document.getElementById("fAmount").value = "";
  document.getElementById("fRemark").value = "";

  recalcTotalsPreview();
  document.getElementById("entryModal").classList.add("open");
}

function closeEntryModal() {
  document.getElementById("entryModal").classList.remove("open");
}

function recalcFromInputs(resetManual) {
  if (resetManual) {
    manualNetOverride = false;
    manualTonsOverride = false;
  }
  const gross = Number(document.getElementById("fGrossWt").value || 0);
  const tare = Number(document.getElementById("fTareWt").value || 0);
  const rate = Number(document.getElementById("fRatePerTon").value || 0);

  let net = Number(document.getElementById("fNetWt").value || 0);
  if (!manualNetOverride) {
    net = Math.max(0, gross - tare);
    document.getElementById("fNetWt").value = net;
  }

  let tons = Number(document.getElementById("fTons").value || 0);
  if (!manualTonsOverride) {
    tons = Number((net / 1000).toFixed(3));
    document.getElementById("fTons").value = tons;
  }

  const taxable = Number((tons * rate).toFixed(2));
  document.getElementById("fAmount").value = taxable;
  recalcTotalsPreview();
}

function recalcFromManualNet() {
  manualNetOverride = true;
  manualTonsOverride = false;
  const net = Number(document.getElementById("fNetWt").value || 0);
  const rate = Number(document.getElementById("fRatePerTon").value || 0);
  const tons = Number((net / 1000).toFixed(3));
  document.getElementById("fTons").value = tons;
  document.getElementById("fAmount").value = Number((tons * rate).toFixed(2));
  recalcTotalsPreview();
}

function recalcFromManualTons() {
  manualTonsOverride = true;
  const tons = Number(document.getElementById("fTons").value || 0);
  const rate = Number(document.getElementById("fRatePerTon").value || 0);
  document.getElementById("fAmount").value = Number((tons * rate).toFixed(2));
  recalcTotalsPreview();
}

function recalcTotalsPreview() {
  const net = Number(document.getElementById("fNetWt").value || 0);
  const tons = Number(document.getElementById("fTons").value || 0);
  const rate = Number(document.getElementById("fRatePerTon").value || 0);
  const amtInput = document.getElementById("fAmount").value;
  const taxable = (amtInput !== "" && amtInput !== null) ? Number(amtInput) : Number((tons * rate).toFixed(2));
  const gstPct = Number(document.getElementById("fGstPct").value || 0);
  const grand = taxable * (1 + gstPct / 100);

  document.getElementById("prevNetKg").textContent = `${net} kg`;
  document.getElementById("prevTons").textContent = `${tons.toFixed(3)} T`;
  document.getElementById("prevTaxable").textContent = fmtMoney(taxable);
  document.getElementById("prevGrand").textContent = fmtMoney(grand);
}

async function submitEntry(ev) {
  ev.preventDefault();
  const payload = {
    action: "add_entry",
    slip_no: document.getElementById("fSlipNo").value.trim(),
    date: document.getElementById("fDate").value,
    vehicle_no: document.getElementById("fVehicle").value.trim().toUpperCase(),
    party_name: document.getElementById("fParty").value.trim(),
    material: document.getElementById("fMaterial").value.trim() || "Jhalli",
    gross_wt: Number(document.getElementById("fGrossWt").value || 0),
    tare_wt: Number(document.getElementById("fTareWt").value || 0),
    net_wt: Number(document.getElementById("fNetWt").value || 0),
    tons: Number(document.getElementById("fTons").value || 0),
    rate_per_ton: Number(document.getElementById("fRatePerTon").value || 0),
    amount: Number(document.getElementById("fAmount").value || 0),
    remark: document.getElementById("fRemark").value.trim()
  };

  await apiPost(payload);
  closeEntryModal();
  showToast("Weighment & Bill Saved");
  await refreshEntries();
}

function openBillByIndex(idx) {
  const list = window.__filteredEntries || entries;
  const item = list[idx];
  if (!item) return;
  activeBillItem = item;

  const gross = Number(item.gross_wt || 0);
  const tare = Number(item.tare_wt || 0);
  const net = (item.net_wt !== "" && item.net_wt !== undefined) ? Number(item.net_wt) : Math.max(0, gross - tare);
  const tons = (item.tons !== "" && item.tons !== undefined) ? Number(item.tons) : Number((net / 1000).toFixed(3));
  const rate = Number(item.rate_per_ton || 0);
  const taxable = (item.amount !== "" && item.amount !== undefined) ? Number(item.amount) : Number((tons * rate).toFixed(2));
  const gstTotalPct = 5;
  const halfPct = gstTotalPct / 2;
  const taxAmt = taxable * (gstTotalPct / 100);
  const halfTax = taxAmt / 2;
  const grand = taxable + taxAmt;

  document.getElementById("bSlipNo").textContent = item.slip_no || "-";
  document.getElementById("bDate").textContent = fmtDateStr(item.date) || "-";
  document.getElementById("bVehicle").textContent = item.vehicle_no || "-";
  document.getElementById("bParty").textContent = item.party_name || "Cash / Walk-in Party";
  document.getElementById("bMaterial").textContent = item.material || "Jhalli";
  document.getElementById("bRemark").textContent = item.remark ? `Note: ${item.remark}` : "";
  document.getElementById("bGross").textContent = gross.toLocaleString("en-IN");
  document.getElementById("bTare").textContent = tare.toLocaleString("en-IN");
  document.getElementById("bNet").textContent = net.toLocaleString("en-IN");
  document.getElementById("bTons").textContent = tons.toFixed(3);
  document.getElementById("bRate").textContent = fmtMoney(rate);
  document.getElementById("bTaxable").textContent = fmtMoney(taxable);

  document.getElementById("bTotTaxable").textContent = fmtMoney(taxable);
  document.getElementById("bCgstPct").textContent = String(halfPct);
  document.getElementById("bSgstPct").textContent = String(halfPct);
  document.getElementById("bCgstVal").textContent = fmtMoney(halfTax);
  document.getElementById("bSgstVal").textContent = fmtMoney(halfTax);
  document.getElementById("bGrandTotal").textContent = fmtMoney(grand);

  document.getElementById("billModal").classList.add("open");
}

function closeBillModal() {
  document.getElementById("billModal").classList.remove("open");
  activeBillItem = null;
}

function printCurrentBill() {
  window.print();
}

(function initApp() {
  const savedTheme = localStorage.getItem("kwb_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  document.getElementById("themeToggleBtn").textContent = savedTheme === "light" ? "Dark Mode" : "Light Mode";

  const savedRate = localStorage.getItem("kwb_default_rate");
  if (savedRate) {
    document.getElementById("defaultRateInput").value = savedRate;
  }

  refreshEntries();
})();
