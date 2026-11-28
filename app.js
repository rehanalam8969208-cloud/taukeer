const API_URL = "https://script.google.com/macros/s/AKfycbxHtO7ydvfeEuV1QoV6xvgmiaxfO9U6IB6I8tt9eQ9UzJDq4pyY2ar2jRMase58zmK4/exec";

const I18N = {
  hi: {
    title: "लेबर हिसाब",
    sub: "रोज़ हाज़िरी और मासिक हिसाब",
    adv: "एडवांस",
    bal: "बाकी",
    extra: "ज़्यादा",
    p: "प्रेजेंट",
    hd: "हाफ डे",
    a: "एब्सेंट",
    chooseOption: "विकल्प चुनें",
    addAdvBtn: "एडवांस जोड़ें",
    settleBtn: "हिसाब पूरा / नया चक्र",
    settleModalBtn: "महीना हिसाब / नया चक्र",
    actList: "एक्टिव लेबर",
    archList: "आर्काइव लेबर",
    viewArch: "Archive देखें",
    viewAct: "Active देखें",
    lpHint: "किसी प्रोफ़ाइल पर देर तक दबाएं (Long Press) तो Edit और Archive दिखेगा",
    edit: "एडिट करें",
    arch: "आर्काइव करें",
    unarch: "वापस लाएं",
    editName: "नाम",
    editRate: "रोज़ का रेट (₹)",
    save: "सेव करें",
    themeLbl: "थीम / Theme",
    optLight: "Light (लाइट)",
    optDark: "Dark (डार्क)",
    langLbl: "भाषा / Language",
    devBio: "भरोसेमंद और आसान डिजिटल हिसाब सिस्टम तैयार करने वाले डेवलपर। ठेकेदार और बिज़नेस के काम को तेज़, साफ़ और बिना उलझन के बनाने के लिए समर्पित।",
    segMoney: "एडवांस / पेमेंट",
    segLab: "नया लेबर",
    plusLab: "लेबर चुनें",
    plusType: "प्रकार",
    optAdv: "एडवांस दिया",
    optPay: "पेमेंट / हिसाब दिया",
    plusDate: "तारीख",
    plusAmt: "रकम (₹)",
    addLabBtn: "लेबर जोड़ें",
    newName: "लेबर का नाम",
    newRate: "रोज़ की दिहाड़ी (₹)",
    pfDays: "काम के दिन",
    pfAdv: "कुल एडवांस",
    pfBal: "देने लायक बाकी",
    pfStart: "काम शुरू होने की तारीख:",
    pfHist: "तारीख़वार पैसा व हिसाब का रिकॉर्ड",
    noHist: "कोई पैसा एंट्री नहीं मिली",
    nHome: "होम",
    nLab: "लेबर",
    saved: "सेव हो गया",
    settledMsg: "हिसाब पूरा करके नया चक्र शुरू कर दिया गया"
  },
  en: {
    title: "Labour Hisab",
    sub: "Daily Attendance & Monthly Ledger",
    adv: "Advance",
    bal: "Balance",
    extra: "Extra",
    p: "Present",
    hd: "Half Day",
    a: "Absent",
    chooseOption: "Choose Action",
    addAdvBtn: "Add Advance",
    settleBtn: "Settle / New Cycle",
    settleModalBtn: "Settle & New Cycle",
    actList: "Active Labours",
    archList: "Archived Labours",
    viewArch: "View Archive",
    viewAct: "View Active",
    lpHint: "Long-press a profile to Edit or Archive",
    edit: "Edit",
    arch: "Archive",
    unarch: "Restore",
    editName: "Name",
    editRate: "Daily Rate (₹)",
    save: "Save",
    themeLbl: "Theme / थीम",
    optLight: "Light",
    optDark: "Dark",
    langLbl: "Language / भाषा",
    devBio: "Developer focused on building clean, fast, and practical ledger tools that make contractor and business accounting effortless.",
    segMoney: "Advance / Pay",
    segLab: "New Labour",
    plusLab: "Select Labour",
    plusType: "Type",
    optAdv: "Advance Given",
    optPay: "Payment / Settlement",
    plusDate: "Date",
    plusAmt: "Amount (₹)",
    addLabBtn: "Add Labour",
    newName: "Labour Name",
    newRate: "Daily Rate (₹)",
    pfDays: "Days Worked",
    pfAdv: "Total Advance",
    pfBal: "Net Payable",
    pfStart: "Working Since:",
    pfHist: "Date-wise Money & Settlement History",
    noHist: "No money entries found",
    nHome: "Home",
    nLab: "Labours",
    saved: "Saved",
    settledMsg: "Cycle settled and reset"
  }
};

let lang = "hi";
let theme = localStorage.getItem("lh_theme") || "light";
let showArchived = false;
let labours = [];
let attMap = {};
let allAttendance = [];
let allMoney = [];
let monthlyRows = [];

let actionTargetId = null;
let lpTargetId = null;
let editTargetId = null;
let profileTargetId = null;

const t = k => I18N[lang][k] || k;

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { el.style.display = "none"; }, 2000);
}

async function apiGet(query) {
  const res = await fetch(API_URL + "?" + query);
  return res.json();
}

async function apiPost(payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

function normDate(val) {
  if (!val) return "";
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  return s;
}

function initials(name) {
  const parts = String(name || "?").trim().split(/\s+/);
  return ((parts[0] && parts[0][0]) || "") + ((parts[1] && parts[1][0]) || "");
}

function activeLabours() {
  return labours.filter(l => String(l.status || "Active").toLowerCase() !== "archived");
}

function statsFor(id) {
  return monthlyRows.find(r => String(r.id) === String(id)) || {
    advance: 0,
    paid: 0,
    gross_wages: 0,
    net_payable: 0,
    effective_days: 0
  };
}

function changeTheme(nextTheme) {
  theme = nextTheme === "dark" ? "dark" : "light";
  localStorage.setItem("lh_theme", theme);
  document.documentElement.setAttribute("data-theme", theme);
  const sel = document.getElementById("themeSelect");
  if (sel) sel.value = theme;
}

function changeLang(nextLang) {
  lang = nextLang;
  applyTexts();
}

function setTextIfExists(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function applyTexts() {
  setTextIfExists("uiTitle", t("title"));
  setTextIfExists("uiSub", t("sub"));
  setTextIfExists("actModalTitle", t("chooseOption"));
  setTextIfExists("pickP", t("p"));
  setTextIfExists("pickHD", t("hd"));
  setTextIfExists("pickA", t("a"));
  setTextIfExists("pickAdv", t("addAdvBtn"));
  setTextIfExists("pickSettle", t("settleBtn"));
  setTextIfExists("pfBtnSettle", t("settleModalBtn"));
  setTextIfExists("lblLabList", showArchived ? t("archList") : t("actList"));
  setTextIfExists("btnArchToggle", showArchived ? t("viewAct") : t("viewArch"));
  setTextIfExists("lblLongPressHint", t("lpHint"));
  setTextIfExists("lpEditBtn", t("edit"));
  setTextIfExists("lpArchBtn", showArchived ? t("unarch") : t("arch"));
  setTextIfExists("lblEditName", t("editName"));
  setTextIfExists("lblEditRate", t("editRate"));
  setTextIfExists("btnSaveEdit", t("save"));
  setTextIfExists("lblTheme", t("themeLbl"));
  setTextIfExists("optLight", t("optLight"));
  setTextIfExists("optDark", t("optDark"));
  setTextIfExists("lblLang", t("langLbl"));
  setTextIfExists("lblDevBio", t("devBio"));
  setTextIfExists("segMoney", t("segMoney"));
  setTextIfExists("segLab", t("segLab"));
  setTextIfExists("lblPlusLab", t("plusLab"));
  setTextIfExists("lblPlusType", t("plusType"));
  setTextIfExists("optAdv", t("optAdv"));
  setTextIfExists("optPay", t("optPay"));
  setTextIfExists("lblPlusDate", t("plusDate"));
  setTextIfExists("lblPlusAmt", t("plusAmt"));
  setTextIfExists("btnSubmitMoney", t("save"));
  setTextIfExists("lblNewName", t("newName"));
  setTextIfExists("lblNewRate", t("newRate"));
  setTextIfExists("btnSubmitLabour", t("addLabBtn"));
  setTextIfExists("pfLblDays", t("pfDays"));
  setTextIfExists("pfLblAdv", t("pfAdv"));
  setTextIfExists("pfLblBal", t("pfBal"));
  setTextIfExists("pfLblStart", t("pfStart"));
  setTextIfExists("pfLblHistory", t("pfHist"));
  setTextIfExists("pfBtnAdv", t("addAdvBtn"));
  setTextIfExists("lblNavHome", t("nHome"));
  setTextIfExists("lblNavLab", t("nLab"));

  renderHome();
  renderLabourManage();
  if (profileTargetId) openProfile(profileTargetId);
}

function goTab(name) {
  ["home", "labours", "settings"].forEach(k => {
    const navBtn = document.getElementById("nav-" + k);
    if (navBtn) navBtn.classList.toggle("active", k === name);
    const page = document.getElementById("view-" + k);
    if (page) {
      page.classList.remove("active");
      if (k === name) {
        void page.offsetWidth;
        page.classList.add("active");
      }
    }
  });
  if (name === "labours") renderLabourManage();
}

async function onDateChange() {
  const workEl = document.getElementById("workDate");
  const d = workEl ? workEl.value : "";
  const plusDateEl = document.getElementById("plusDate");
  if (plusDateEl && d) plusDateEl.value = d;
  await refreshAll();
}

async function refreshAll() {
  const workEl = document.getElementById("workDate");
  const d = workEl ? workEl.value : "";
  const monthPrefix = d.slice(0, 7);

  try {
    const [lRes, aRes, mRes] = await Promise.all([
      apiGet("action=labours"),
      apiGet("action=attendance"),
      apiGet("action=monthly&month=" + encodeURIComponent(monthPrefix))
    ]);

    if (lRes && lRes.status === "success") labours = lRes.data || [];
    allAttendance = (aRes && aRes.status === "success") ? (aRes.data || []) : [];

    attMap = {};
    allAttendance.forEach(item => {
      if (normDate(item.date) === d) {
        attMap[String(item.labour_id)] = item.status || "P";
      }
    });

    if (mRes && mRes.status === "success") monthlyRows = mRes.data || [];

    try {
      const monRes = await apiGet("action=money");
      if (monRes && monRes.status === "success") allMoney = monRes.data || [];
    } catch (e) {
      allMoney = [];
    }
  } catch (err) {
    // Keep existing UI interactive even if offline or request fails
  }

  populatePlusSelect();
  renderHome();
  renderLabourManage();
}

function populatePlusSelect() {
  const sel = document.getElementById("plusLabour");
  if (!sel) return;
  const act = activeLabours();
  if (!act.length) {
    sel.innerHTML = `<option value="">--</option>`;
    return;
  }
  sel.innerHTML = act.map(l => `<option value="${l.id}">${l.name}</option>`).join("");
}

function renderHome() {
  const box = document.getElementById("homeList");
  if (!box) return;
  const list = activeLabours();

  box.innerHTML = list.map(l => {
    const st = attMap[String(l.id)] || "P";
    const stText = st === "HD" ? t("hd") : st === "A" ? t("a") : t("p");
    const info = statsFor(l.id);
    const advTotal = Number(info.advance || 0) + Number(info.paid || 0);
    const net = Number(info.net_payable || 0);
    const isNeg = net < 0;

    return `
      <div class="profile-card" data-lid="${l.id}">
        <div class="profile-tap" onclick="openProfile('${l.id}')">
          <div class="round-avatar">${initials(l.name).toUpperCase()}</div>
          <div class="profile-body">
            <div class="profile-name">${l.name}</div>
            <div class="profile-badges">
              <span class="badge-adv">${t("adv")}: ₹${advTotal.toLocaleString("en-IN")}</span>
              <span class="badge-bal ${isNeg ? "neg" : ""}">${isNeg ? t("extra") : t("bal")}: ₹${Math.abs(net).toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
        <button type="button" class="right-action-btn st-${st}" onclick="openActionModal('${l.id}')">${stText} ▾</button>
      </div>
    `;
  }).join("");

  attachLongPress();
}

function attachLongPress() {
  document.querySelectorAll(".profile-card").forEach(card => {
    let timer = null;
    const lid = card.getAttribute("data-lid");
    const onDown = () => {
      clearTimeout(timer);
      timer = setTimeout(() => openLongPress(lid), 480);
    };
    const onUp = () => clearTimeout(timer);

    card.addEventListener("touchstart", onDown, { passive: true });
    card.addEventListener("touchend", onUp);
    card.addEventListener("touchmove", onUp);
    card.addEventListener("mousedown", onDown);
    card.addEventListener("mouseup", onUp);
    card.addEventListener("mouseleave", onUp);
  });
}

function openProfile(id) {
  const l = labours.find(x => String(x.id) === String(id));
  if (!l) return;
  profileTargetId = String(id);
  const info = statsFor(id);
  const advTotal = Number(info.advance || 0) + Number(info.paid || 0);
  const net = Number(info.net_payable || 0);

  const labAtt = allAttendance
    .filter(a => String(a.labour_id) === String(id) && String(a.status || "").toUpperCase() !== "A")
    .map(a => normDate(a.date))
    .filter(Boolean)
    .sort();

  const startDate = labAtt.length ? labAtt[0] : "-";
  const labMoney = allMoney
    .filter(m => String(m.labour_id) === String(id))
    .sort((a, b) => normDate(b.date).localeCompare(normDate(a.date)));

  setTextIfExists("pfAvatar", initials(l.name).toUpperCase());
  setTextIfExists("pfName", l.name);
  setTextIfExists("pfMeta", `₹${Number(l.daily_rate || 0)} / day`);
  setTextIfExists("pfDays", `${info.effective_days || 0}`);
  setTextIfExists("pfAdv", `₹${advTotal.toLocaleString("en-IN")}`);
  setTextIfExists("pfBal", `₹${Math.abs(net).toLocaleString("en-IN")}`);
  setTextIfExists("pfStartDate", startDate);

  const histBox = document.getElementById("pfHistoryList");
  if (histBox) {
    if (!labMoney.length) {
      histBox.innerHTML = `<div class="history-item"><span>${t("noHist")}</span></div>`;
    } else {
      histBox.innerHTML = labMoney.map(item => `
        <div class="history-item">
          <span>${normDate(item.date)} • ${item.type || "Advance"}</span>
          <strong>₹${Number(item.amount || 0).toLocaleString("en-IN")}</strong>
        </div>
      `).join("");
    }
  }

  const modal = document.getElementById("profileModal");
  if (modal) modal.classList.add("open");
}

function closeProfile() {
  const modal = document.getElementById("profileModal");
  if (modal) modal.classList.remove("open");
  profileTargetId = null;
}

function openAdvanceFromProfile() {
  const lid = profileTargetId;
  closeProfile();
  openPlus("money", lid);
}

async function settleLabourById(lid) {
  if (!lid) return;
  const info = statsFor(lid);
  const net = Number(info.net_payable || 0);
  const workEl = document.getElementById("workDate");
  const workDate = workEl ? workEl.value : "";

  if (net > 0) {
    await apiPost({
      action: "add_money",
      labour_id: lid,
      type: "Payment",
      amount: net,
      date: workDate,
      note: "Settlement"
    });
  }
  showToast(t("settledMsg"));
  await refreshAll();
}

async function settleCurrentLabour() {
  const lid = profileTargetId;
  closeProfile();
  await settleLabourById(lid);
}

function openActionModal(id) {
  actionTargetId = String(id);
  const modal = document.getElementById("actionModal");
  if (modal) modal.classList.add("open");
}

function closeActionModal() {
  const modal = document.getElementById("actionModal");
  if (modal) modal.classList.remove("open");
  actionTargetId = null;
}

async function pickAttendance(st) {
  if (!actionTargetId) return;
  const lid = actionTargetId;
  closeActionModal();
  attMap[lid] = st;
  renderHome();
  const workEl = document.getElementById("workDate");
  const d = workEl ? workEl.value : "";
  await apiPost({ action: "save_attendance", date: d, labour_id: lid, status: st, ot_hours: 0 });
  showToast(t("saved"));
  await refreshAll();
}

function openAdvanceFromAction() {
  const lid = actionTargetId;
  closeActionModal();
  openPlus("money", lid);
}

async function settleFromAction() {
  const lid = actionTargetId;
  closeActionModal();
  await settleLabourById(lid);
}

function openLongPress(id) {
  const l = labours.find(x => String(x.id) === String(id));
  if (!l) return;
  lpTargetId = String(id);
  setTextIfExists("lpName", l.name);
  const modal = document.getElementById("longPressModal");
  if (modal) modal.classList.add("open");
}

function closeLongPress() {
  const modal = document.getElementById("longPressModal");
  if (modal) modal.classList.remove("open");
  lpTargetId = null;
}

function openEditFromLP() {
  const id = lpTargetId;
  closeLongPress();
  const l = labours.find(x => String(x.id) === String(id));
  if (!l) return;
  editTargetId = String(id);
  const nameEl = document.getElementById("editName");
  const rateEl = document.getElementById("editRate");
  if (nameEl) nameEl.value = l.name;
  if (rateEl) rateEl.value = l.daily_rate;
  const modal = document.getElementById("editModal");
  if (modal) modal.classList.add("open");
}

function closeEdit() {
  const modal = document.getElementById("editModal");
  if (modal) modal.classList.remove("open");
  editTargetId = null;
}

async function saveEdit() {
  if (!editTargetId) return;
  const nameEl = document.getElementById("editName");
  const rateEl = document.getElementById("editRate");
  await apiPost({
    action: "update_labour",
    id: editTargetId,
    name: nameEl ? nameEl.value.trim() : "",
    daily_rate: Number(rateEl ? rateEl.value : 0)
  });
  closeEdit();
  showToast(t("saved"));
  await refreshAll();
}

async function archiveFromLP() {
  if (!lpTargetId) return;
  const id = lpTargetId;
  closeLongPress();
  const nextStatus = showArchived ? "Active" : "Archived";
  await apiPost({ action: "update_labour", id, status: nextStatus });
  showToast(t("saved"));
  await refreshAll();
}

function toggleArchView() {
  showArchived = !showArchived;
  applyTexts();
}

function renderLabourManage() {
  const box = document.getElementById("labManageList");
  if (!box) return;
  const list = labours.filter(l => {
    const isArch = String(l.status || "Active").toLowerCase() === "archived";
    return showArchived ? isArch : !isArch;
  });

  box.innerHTML = list.map(l => `
    <div class="profile-card" data-lid="${l.id}">
      <div class="profile-tap" onclick="openProfile('${l.id}')">
        <div class="round-avatar">${initials(l.name).toUpperCase()}</div>
        <div class="profile-body">
          <div class="profile-name">${l.name}</div>
          <div class="brand-sub">₹${Number(l.daily_rate || 0)} / day</div>
        </div>
      </div>
      <button type="button" class="right-action-btn" onclick="openLongPress('${l.id}')">•••</button>
    </div>
  `).join("");

  attachLongPress();
}

function openPlus(mode = "money", preselectedId = null) {
  setPlusTab(mode);
  const sel = document.getElementById("plusLabour");
  if (preselectedId && sel) {
    sel.value = preselectedId;
  }
  const modal = document.getElementById("plusModal");
  if (modal) modal.classList.add("open");
}

function closePlus() {
  const modal = document.getElementById("plusModal");
  if (modal) modal.classList.remove("open");
}

function setPlusTab(mode) {
  const segM = document.getElementById("segMoney");
  const segL = document.getElementById("segLabour");
  const panM = document.getElementById("panelMoney");
  const panL = document.getElementById("panelLabour");
  if (segM) segM.classList.toggle("active", mode === "money");
  if (segL) segL.classList.toggle("active", mode === "labour");
  if (panM) panM.classList.toggle("hidden", mode !== "money");
  if (panL) panL.classList.toggle("hidden", mode !== "labour");
}

async function submitMoney() {
  const labEl = document.getElementById("plusLabour");
  const typeEl = document.getElementById("plusType");
  const dateEl = document.getElementById("plusDate");
  const workEl = document.getElementById("workDate");
  const amtEl = document.getElementById("plusAmt");

  const lid = labEl ? labEl.value : "";
  const type = typeEl ? typeEl.value : "Advance";
  const date = (dateEl && dateEl.value) || (workEl ? workEl.value : "");
  const amount = Number(amtEl ? amtEl.value : 0);
  if (!lid || amount <= 0) return;

  await apiPost({ action: "add_money", labour_id: lid, type, amount, date });
  if (amtEl) amtEl.value = "";
  closePlus();
  showToast(t("saved"));
  await refreshAll();
}

async function submitLabour() {
  const nameEl = document.getElementById("newLabName");
  const rateEl = document.getElementById("newLabRate");
  const name = nameEl ? nameEl.value.trim() : "";
  const daily_rate = Number(rateEl ? rateEl.value : 500);
  if (!name) return;

  await apiPost({ action: "add_labour", name, daily_rate, ot_rate: 0, status: "Active" });
  if (nameEl) nameEl.value = "";
  closePlus();
  showToast(t("saved"));
  await refreshAll();
}

window.openPlusModal = openPlus;

document.addEventListener("DOMContentLoaded", () => {
  const plusBtn = document.getElementById("btnDockPlus");
  if (plusBtn) {
    plusBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openPlus("money");
    });
  }
});

(function boot() {
  document.documentElement.setAttribute("data-theme", theme);
  const themeSel = document.getElementById("themeSelect");
  if (themeSel) themeSel.value = theme;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const workEl = document.getElementById("workDate");
  const plusDateEl = document.getElementById("plusDate");
  if (workEl) workEl.value = today;
  if (plusDateEl) plusDateEl.value = today;

  populatePlusSelect();
  applyTexts();
  refreshAll();
})();
