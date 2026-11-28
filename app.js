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
    chooseAtt: "हाज़िरी चुनें",
    month: "महीना चुनें",
    days: "दिन",
    gross: "कुल मजदूरी",
    actList: "एक्टिव लेबर",
    archList: "आर्काइव लेबर",
    viewArch: "Archive देखें",
    viewAct: "Active देखें",
    lpHint: "किसी नाम पर देर तक दबाएं (Long Press) तो Edit और Archive दिखेगा",
    edit: "एडिट करें",
    arch: "आर्काइव करें",
    unarch: "वापस लाएं",
    editName: "नाम",
    editRate: "रोज़ का रेट (₹)",
    save: "सेव करें",
    lang: "भाषा / Language",
    devBadge: "DEVELOPER",
    devBio: "भरोसेमंद और आसान डिजिटल हिसाब सिस्टम तैयार करने वाले डेवलपर। ठेकेदार और बिज़नेस के काम को तेज़, साफ़ और बिना उलझन के बनाने के लिए समर्पित।",
    segMoney: "एडवांस / पेमेंट",
    segLab: "नया लेबर",
    plusLab: "लेबर चुनें",
    plusType: "प्रकार",
    optAdv: "एडवांस दिया",
    optPay: "पेमेंट दिया",
    plusDate: "तारीख",
    plusAmt: "रकम (₹)",
    addLabBtn: "लेबर जोड़ें",
    newName: "लेबर का नाम",
    newRate: "रोज़ की दिहाड़ी (₹)",
    pfAdv: "कुल एडवांस",
    pfBal: "देने लायक बाकी",
    pfDays: "काम के दिन",
    pfGiveAdv: "एडवांस / पेमेंट दें",
    nHome: "होम",
    nHisab: "हिसाब",
    nLab: "लेबर",
    nSet: "सेटिंग",
    saved: "सेव हो गया"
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
    chooseAtt: "Select Attendance",
    month: "Select Month",
    days: "Days",
    gross: "Gross Wages",
    actList: "Active Labours",
    archList: "Archived Labours",
    viewArch: "View Archive",
    viewAct: "View Active",
    lpHint: "Long-press a labour card to Edit or Archive",
    edit: "Edit",
    arch: "Archive",
    unarch: "Restore",
    editName: "Name",
    editRate: "Daily Rate (₹)",
    save: "Save",
    lang: "Language / भाषा",
    devBadge: "DEVELOPER",
    devBio: "Developer focused on building clean, fast, and practical ledger tools that make contractor and business accounting effortless.",
    segMoney: "Advance / Pay",
    segLab: "New Labour",
    plusLab: "Select Labour",
    plusType: "Type",
    optAdv: "Advance Given",
    optPay: "Payment Settled",
    plusDate: "Date",
    plusAmt: "Amount (₹)",
    addLabBtn: "Add Labour",
    newName: "Labour Name",
    newRate: "Daily Rate (₹)",
    pfAdv: "Total Advance",
    pfBal: "Net Payable",
    pfDays: "Work Days",
    pfGiveAdv: "Give Advance / Pay",
    nHome: "Home",
    nHisab: "Hisab",
    nLab: "Labours",
    nSet: "Settings",
    saved: "Saved"
  }
};

let lang = "hi";
let showArchived = false;
let labours = [];
let attMap = {};
let monthlyRows = [];
let attTargetId = null;
let lpTargetId = null;
let editTargetId = null;
let profileTargetId = null;

const t = k => I18N[lang][k] || k;

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(window.__toastT);
  window.__toastT = setTimeout(() => { el.style.display = "none"; }, 1900);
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

function changeLang(nextLang) {
  lang = nextLang;
  applyTexts();
}

function applyTexts() {
  document.getElementById("uiTitle").textContent = t("title");
  document.getElementById("uiSub").textContent = t("sub");
  document.getElementById("attModalTitle").textContent = t("chooseAtt");
  document.getElementById("attPickP").textContent = t("p");
  document.getElementById("attPickHD").textContent = t("hd");
  document.getElementById("attPickA").textContent = t("a");
  document.getElementById("lblMonth").textContent = t("month");
  document.getElementById("lblLabList").textContent = showArchived ? t("archList") : t("actList");
  document.getElementById("btnArchToggle").textContent = showArchived ? t("viewAct") : t("viewArch");
  document.getElementById("lblLongPressHint").textContent = t("lpHint");
  document.getElementById("lpEditBtn").textContent = t("edit");
  document.getElementById("lpArchBtn").textContent = showArchived ? t("unarch") : t("arch");
  document.getElementById("lblEditName").textContent = t("editName");
  document.getElementById("lblEditRate").textContent = t("editRate");
  document.getElementById("btnSaveEdit").textContent = t("save");
  document.getElementById("lblLang").textContent = t("lang");
  document.getElementById("lblDevBadge").textContent = t("devBadge");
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
  document.getElementById("pfLblAdv").textContent = t("pfAdv");
  document.getElementById("pfLblBal").textContent = t("pfBal");
  document.getElementById("pfLblDays").textContent = t("pfDays");
  document.getElementById("pfBtnAdv").textContent = t("pfGiveAdv");
  document.getElementById("nav-home").textContent = t("nHome");
  document.getElementById("nav-hisab").textContent = t("nHisab");
  document.getElementById("nav-labours").textContent = t("nLab");
  document.getElementById("nav-settings").textContent = t("nSet");

  renderHome();
  renderHisab();
  renderLabourManage();
}

function goTab(name) {
  ["home", "hisab", "labours", "settings"].forEach(k => {
    const btn = document.getElementById("nav-" + k);
    if (btn) btn.classList.toggle("active", k === name);
    const page = document.getElementById("view-" + k);
    if (page) {
      page.classList.remove("active");
      if (k === name) {
        void page.offsetWidth;
        page.classList.add("active");
      }
    }
  });
  if (name === "hisab") renderHisab();
  if (name === "labours") renderLabourManage();
}

async function onDateChange() {
  const d = document.getElementById("workDate").value;
  document.getElementById("plusDate").value = d;
  document.getElementById("hisabMonth").value = d.slice(0, 7);
  await refreshData();
}

async function refreshData() {
  const d = document.getElementById("workDate").value;
  const m = document.getElementById("hisabMonth").value || d.slice(0, 7);
  const [lRes, aRes, mRes] = await Promise.all([
    apiGet("action=labours"),
    apiGet("action=attendance&date=" + encodeURIComponent(d)),
    apiGet("action=monthly&month=" + encodeURIComponent(m))
  ]);
  if (lRes.status === "success") labours = lRes.data || [];
  attMap = {};
  if (aRes.status === "success") {
    (aRes.data || []).forEach(item => {
      attMap[item.labour_id] = item.status || "P";
    });
  }
  if (mRes.status === "success") monthlyRows = mRes.data || [];

  populatePlusSelect();
  renderHome();
  renderHisab();
  renderLabourManage();
}

function populatePlusSelect() {
  const sel = document.getElementById("plusLabour");
  const act = activeLabours();
  sel.innerHTML = act.map(l => `<option value="${l.id}">${l.name}</option>`).join("");
}

function renderHome() {
  const container = document.getElementById("homeList");
  if (!container) return;
  const list = activeLabours();
  container.innerHTML = list.map(l => {
    const st = attMap[l.id] || "P";
    const stLabel = st === "HD" ? t("hd") : st === "A" ? t("a") : t("p");
    const info = statsFor(l.id);
    const advTotal = Number(info.advance || 0) + Number(info.paid || 0);
    const net = Number(info.net_payable || 0);
    const isNeg = net < 0;

    return `
      <div class="profile-row" data-lid="${l.id}">
        <div class="profile-main" onclick="openProfile('${l.id}')">
          <div class="avatar">${initials(l.name).toUpperCase()}</div>
          <div class="profile-info">
            <div class="profile-name">${l.name}</div>
            <div class="profile-figures">
              <span class="chip-adv">${t("adv")}: ₹${advTotal.toLocaleString("en-IN")}</span>
              <span class="chip-bal ${isNeg ? "neg" : ""}">${isNeg ? t("extra") : t("bal")}: ₹${Math.abs(net).toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
        <button type="button" class="att-trigger st-${st}" onclick="openAttModal('${l.id}')">${stLabel}</button>
      </div>
    `;
  }).join("");

  attachLongPressHandlers();
}

function attachLongPressHandlers() {
  document.querySelectorAll(".profile-row").forEach(row => {
    let timer = null;
    const lid = row.getAttribute("data-lid");
    const startPress = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        openLongPress(lid);
      }, 480);
    };
    const cancelPress = () => clearTimeout(timer);

    row.addEventListener("touchstart", startPress, { passive: true });
    row.addEventListener("touchend", cancelPress);
    row.addEventListener("touchmove", cancelPress);
    row.addEventListener("mousedown", startPress);
    row.addEventListener("mouseup", cancelPress);
    row.addEventListener("mouseleave", cancelPress);
  });
}

function openProfile(id) {
  const l = labours.find(x => String(x.id) === String(id));
  if (!l) return;
  profileTargetId = id;
  const info = statsFor(id);
  const advTotal = Number(info.advance || 0) + Number(info.paid || 0);
  const net = Number(info.net_payable || 0);

  document.getElementById("pfAvatar").textContent = initials(l.name).toUpperCase();
  document.getElementById("pfName").textContent = l.name;
  document.getElementById("pfMeta").textContent = `₹${Number(l.daily_rate || 0)} / day`;
  document.getElementById("pfAdv").textContent = `₹${advTotal.toLocaleString("en-IN")}`;
  document.getElementById("pfBal").textContent = `₹${Math.abs(net).toLocaleString("en-IN")}`;
  document.getElementById("pfDays").textContent = `${info.effective_days || 0}`;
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

function openAttModal(id) {
  attTargetId = id;
  document.getElementById("attModal").classList.add("open");
}

function closeAttModal() {
  document.getElementById("attModal").classList.remove("open");
  attTargetId = null;
}

async function pickAttendance(st) {
  if (!attTargetId) return;
  const lid = attTargetId;
  closeAttModal();
  attMap[lid] = st;
  renderHome();
  const d = document.getElementById("workDate").value;
  await apiPost({ action: "save_attendance", date: d, labour_id: lid, status: st, ot_hours: 0 });
  showToast(t("saved"));
  await refreshData();
}

function openLongPress(id) {
  const l = labours.find(x => String(x.id) === String(id));
  if (!l) return;
  lpTargetId = id;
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
  editTargetId = id;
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
  await refreshData();
}

async function archiveFromLP() {
  if (!lpTargetId) return;
  const id = lpTargetId;
  closeLongPress();
  const nextStatus = showArchived ? "Active" : "Archived";
  await apiPost({ action: "update_labour", id, status: nextStatus });
  showToast(t("saved"));
  await refreshData();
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
    <div class="profile-row" data-lid="${l.id}">
      <div class="profile-main">
        <div class="avatar">${initials(l.name).toUpperCase()}</div>
        <div class="profile-info">
          <div class="profile-name">${l.name}</div>
          <div class="brand-sub">₹${Number(l.daily_rate || 0)} / day</div>
        </div>
      </div>
      <button type="button" class="pill-btn" onclick="openLongPress('${l.id}')">•••</button>
    </div>
  `).join("");
  attachLongPressHandlers();
}

function renderHisab() {
  const box = document.getElementById("hisabList");
  if (!box) return;
  const list = activeLabours();
  box.innerHTML = list.map(l => {
    const info = statsFor(l.id);
    const advTotal = Number(info.advance || 0) + Number(info.paid || 0);
    const net = Number(info.net_payable || 0);
    const isNeg = net < 0;
    return `
      <div class="profile-row">
        <div class="profile-main" onclick="openProfile('${l.id}')">
          <div class="avatar">${initials(l.name).toUpperCase()}</div>
          <div class="profile-info">
            <div class="profile-name">${l.name}</div>
            <div class="profile-figures">
              <span class="chip-adv">${t("days")}: ${info.effective_days || 0}</span>
              <span class="chip-adv">${t("adv")}: ₹${advTotal.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>
        <span class="chip-bal ${isNeg ? "neg" : ""}">${isNeg ? t("extra") : t("bal")}: ₹${Math.abs(net).toLocaleString("en-IN")}</span>
      </div>
    `;
  }).join("");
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
  await refreshData();
}

async function submitLabour() {
  const name = document.getElementById("newLabName").value.trim();
  const daily_rate = Number(document.getElementById("newLabRate").value || 0);
  if (!name) return;

  await apiPost({ action: "add_labour", name, daily_rate, ot_rate: 0, status: "Active" });
  document.getElementById("newLabName").value = "";
  closePlus();
  showToast(t("saved"));
  await refreshData();
}

(function initApp() {
  const now = new Date();
  const isoDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  document.getElementById("workDate").value = isoDate;
  document.getElementById("plusDate").value = isoDate;
  document.getElementById("hisabMonth").value = isoDate.slice(0, 7);
  applyTexts();
  refreshData();
})();
