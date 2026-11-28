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
  document.getElementById("themeSelect").value = theme;
}

function changeLang(nextLang) {
  lang = nextLang;
  applyTexts();
}

function applyTexts() {
  document.getElementById("uiTitle").textContent = t("title");
  document.getElementById("uiSub").textContent = t("sub");
  document.getElementById("actModalTitle").textContent = t("chooseOption");
  document.getElementById("pickP").textContent = t("p");
  document.getElementById("pickHD").textContent = t("hd");
  document.getElementById("pickA").textContent = t("a");
  document.getElementById("pickAdv").textContent = t("addAdvBtn");
  document.getElementById("pickSettle").textContent = t("settleBtn");
  document.getElementById("pfBtnSettle").textContent = t("settleModalBtn");
  document.getElementById("lblLabList").textContent = showArchived ? t("archList") : t("actList");
  document.getElementById("btnArchToggle").textContent = showArchived ? t("viewAct") : t("viewArch");
  document.getElementById("lblLongPressHint").textContent = t("lpHint");
  document.getElementById("lpEditBtn").textContent = t("edit");
  document.getElementById("lpArchBtn").textContent = showArchived ? t("unarch") : t("arch");
  document.getElementById("lblEditName").textContent = t("editName");
  document.getElementById("lblEditRate").textContent = t("editRate");
  document.getElementById("btnSaveEdit").textContent = t("save");
  document.getElementById("lblTheme").textContent = t("themeLbl");
  document.getElementById("optLight").textContent = t("optLight");
  document.getElementById("optDark").textContent = t("optDark");
  document.getElementById("lblLang").textContent = t("langLbl");
  document.getElementById("lblDevBio").textContent = t("devBio");
  document.getElementById("segMoney").textContent = t("segMoney");
  document.getElementById("segLab").textContent = t("segLab");
  document.getElementById("lblPlusLab").textContent = t("plusLab");
  document.getElementById("lblPlusType").textContent = t("plusType");
  document.getElementById("optAdv").textContent = t("optAdv");
  document.getElementById("optPay").textContent = t("optPay");
  document.getElementById("lblPlusDate").textContent = t("plusDate");
  document.getElementById("lblPlusAmt").textContent = t("plusAmt");
  document.getElementById("btnSubmitMoney").textContent = t("save");
  document.getElementById("lblNewName").textContent = t("newName");
  document.getElementById("lblNewRate").textContent = t("newRate");
  document.getElementById("btnSubmitLabour").textContent = t("addLabBtn");
  document.getElementById("pfLblDays").textContent = t("pfDays");
  document.getElementById("pfLblAdv").textContent = t("pfAdv");
  document.getElementById("pfLblBal").textContent = t("pfBal");
  document.getElementById("pfLblStart").textContent = t("pfStart");
  document.getElementById("pfLblHistory").textContent = t("pfHist");
  document.getElementById("pfBtnAdv").textContent = t("addAdvBtn");
  document.getElementById("lblNavHome").textContent = t("nHome");
  document.getElementById("lblNavLab").textContent = t("nLab");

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
  const d = document.getElementById("workDate").value;
  document.getElementById("plusDate").value = d;
  await refreshAll();
}

async function refreshAll() {
  const d = document.getElementById("workDate").value;
  const monthPrefix = d.slice(0, 7);

  const [lRes, aRes, mRes] = await Promise.all([
    apiGet("action=labours"),
    apiGet("action=attendance"),
    apiGet("action=monthly&month=" + encodeURIComponent(monthPrefix))
  ]);

  if (lRes.status === "success") labours = lRes.data || [];
  allAttendance = aRes.status === "success" ? (aRes.data || []) : [];

  attMap = {};
  allAttendance.forEach(item => {
    if (normDate(item.date) === d) {
      attMap[String(item.labour_id)] = item.status || "P";
    }
  });

  if (mRes.status === "success") monthlyRows = mRes.data || [];

  try {
    const monRes = await apiGet("action=money");
    if (monRes.status === "success") allMoney = monRes.data || [];
  } catch (e) {
    allMoney = [];
  }

  populatePlusSelect();
  renderHome();
  renderLabourManage();
}

function populatePlusSelect() {
  const sel = document.getElementById("plusLabour");
  const act = activeLabours();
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

  document.getElementById("pfAvatar").textContent = initials(l.name).toUpperCase();
  document.getElementById("pfName").textContent = l.name;
  document.getElementById("pfMeta").textContent = `₹${Number(l.daily_rate || 0)} / day`;
  document.getElementById("pfDays").textContent = `${info.effective_days || 0}`;
  document.getElementById("pfAdv").textContent = `₹${advTotal.toLocaleString("en-IN")}`;
  document.getElementById("pfBal").textContent = `₹${Math.abs(net).toLocaleString("en-IN")}`;
  document.getElementById("pfStartDate").textContent = startDate;

  const histBox = document.getElementById("pfHistoryList");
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

  document.getElementById("profileModal").classList.add("open");
}

function closeProfile() {
  document.getElementById("profileModal").classList.remove("open");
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
  const workDate = document.getElementById("workDate").value;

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
  document.getElementById("actionModal").classList.add("open");
}

function closeActionModal() {
  document.getElementById("actionModal").classList.remove("open");
  actionTargetId = null;
}

async function pickAttendance(st) {
  if (!actionTargetId) return;
  const lid = actionTargetId;
  closeActionModal();
  attMap[lid] = st;
  renderHome();
  const d = document.getElementById("workDate").value;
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
  document.getElementById("lpName").textContent = l.name;
  document.getElementById("longPressModal").classList.add("open");
}

function closeLongPress() {
  document.getElementById("longPressModal").classList.remove("open");
  lpTargetId = null;
}

function openEditFromLP() {
  const id = lpTargetId;
  closeLongPress();
  const l = labours.find(x => String(x.id) === String(id));
  if (!l) return;
  editTargetId = String(id);
  document.getElementById("editName").value = l.name;
  document.getElementById("editRate").value = l.daily_rate;
  document.getElementById("editModal").classList.add("open");
}

function closeEdit() {
  document.getElementById("editModal").classList.remove("open");
  editTargetId = null;
}

async function saveEdit() {
  if (!editTargetId) return;
  await apiPost({
    action: "update_labour",
    id: editTargetId,
    name: document.getElementById("editName").value.trim(),
    daily_rate: Number(document.getElementById("editRate").value || 0)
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
  if (preselectedId) {
    document.getElementById("plusLabour").value = preselectedId;
  }
  document.getElementById("plusModal").classList.add("open");
}

function closePlus() {
  document.getElementById("plusModal").classList.remove("open");
}

function setPlusTab(mode) {
  document.getElementById("segMoney").classList.toggle("active", mode === "money");
  document.getElementById("segLab").classList.toggle("active", mode === "labour");
  document.getElementById("panelMoney").classList.toggle("hidden", mode !== "money");
  document.getElementById("panelLabour").classList.toggle("hidden", mode !== "labour");
}

async function submitMoney() {
  const lid = document.getElementById("plusLabour").value;
  const type = document.getElementById("plusType").value;
  const date = document.getElementById("plusDate").value || document.getElementById("workDate").value;
  const amount = Number(document.getElementById("plusAmt").value || 0);
  if (!lid || amount <= 0) return;

  await apiPost({ action: "add_money", labour_id: lid, type, amount, date });
  document.getElementById("plusAmt").value = "";
  closePlus();
  showToast(t("saved"));
  await refreshAll();
}

async function submitLabour() {
  const name = document.getElementById("newLabName").value.trim();
  const daily_rate = Number(document.getElementById("newLabRate").value || 0);
  if (!name) return;

  await apiPost({ action: "add_labour", name, daily_rate, ot_rate: 0, status: "Active" });
  document.getElementById("newLabName").value = "";
  closePlus();
  showToast(t("saved"));
  await refreshAll();
}

(function boot() {
  document.documentElement.setAttribute("data-theme", theme);
  document.getElementById("themeSelect").value = theme;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  document.getElementById("workDate").value = today;
  document.getElementById("plusDate").value = today;

  applyTexts();
  refreshAll();
})();
