// Kumpuni — job tracker for a gadget repair shop.
// Flow: Received → Diagnosing → Waiting for parts → Repairing → Ready → Claimed (or Cancelled)

const SHOP = { name: "Kumpuni Gadget Repair (sample)", address: "Limketkai area, Cagayan de Oro", phone: "0917-000-1234" };
const STATUSES = [
  { id: "received",   label: "Received" },
  { id: "diagnosing", label: "Diagnosing" },
  { id: "waiting",    label: "Waiting for parts" },
  { id: "repairing",  label: "Repairing" },
  { id: "ready",      label: "Ready for pickup" },
  { id: "claimed",    label: "Claimed" },
  { id: "cancelled",  label: "Cancelled" },
];
const NEXT = { received: "diagnosing", diagnosing: "repairing", waiting: "repairing", repairing: "ready", ready: "claimed" };
const ITEMS = ["Charger", "SIM card", "Memory card", "Case", "Battery (removable)", "Bag", "Box"];
const WARRANTY_DAYS = 30;
const STORAGE_FEE_AFTER_DAYS = 30;     // unclaimed devices
const KEY = "kumpuni_v1";

const $ = id => document.getElementById(id);
const peso = n => "₱" + Math.round(n).toLocaleString("en-PH");
const fmt = t => new Date(t).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const days = ms => Math.floor(ms / 864e5);
const label = id => STATUSES.find(s => s.id === id).label;

let DB;
let filter = "active";
let query = "";
DB = load();

function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) return d; } catch {}
  const now = Date.now(), d = 864e5;
  const db = { seq: 1040, jobs: [] };
  const mk = (name, phone, type, model, problem, est, dep, status, ago, parts = []) => {
    const j = { no: "KP-" + (++db.seq), name, phone, type, model, problem, items: ["Charger"].slice(0, type === "Laptop" ? 1 : 0),
      cond: "", est, dep, status, created: now - ago * d, parts, log: [{ s: "received", t: now - ago * d }] };
    if (status !== "received") j.log.push({ s: status, t: now - ago * d / 2 });
    db.jobs.push(j);
  };
  mk("Ana Reyes", "09171234567", "Phone", "Samsung A14", "Cracked screen, touch OK", 1800, 500, "repairing", 1, [{ n: "LCD assembly A14", c: 1350 }]);
  mk("Jun Dela Cruz", "09281112222", "Laptop", "Acer Aspire 5", "Won't power on", 0, 0, "diagnosing", 0.3);
  mk("Liza Tan", "09991234321", "Phone", "iPhone 11", "Battery drains fast", 2200, 1000, "waiting", 3, []);
  mk("Mark Uy", "09175556666", "Tablet", "Lenovo Tab M10", "Charging port loose", 650, 0, "ready", 2, [{ n: "Charging port", c: 250 }]);
  mk("Grace Lim", "09178889999", "Printer", "Epson L3110", "Paper jam, red light blinking", 450, 0, "ready", 35, []);
  mk("Rico Sy", "09173334444", "Phone", "Vivo Y21", "Water damage", 1200, 300, "claimed", 6, [{ n: "Cleaning + board repair", c: 300 }]);
  return db;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch {} render(); }

const partsCost = j => j.parts.reduce((s, p) => s + p.c, 0);
const balance = j => Math.max(0, j.est - j.dep);
function storageFee(j) {
  if (j.status !== "ready") return 0;
  const readyAt = [...j.log].reverse().find(l => l.s === "ready")?.t || j.created;
  const over = days(Date.now() - readyAt) - STORAGE_FEE_AFTER_DAYS;
  return over > 0 ? over * 10 : 0;            // ₱10/day after 30 days unclaimed
}

// ---------- render ----------
function render() {
  const active = DB.jobs.filter(j => !["claimed", "cancelled"].includes(j.status));
  const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
  const claimedThisMonth = DB.jobs.filter(j => j.status === "claimed" && j.log.at(-1).t >= start.getTime());
  const revenue = claimedThisMonth.reduce((s, j) => s + j.est, 0);
  const profit = claimedThisMonth.reduce((s, j) => s + j.est - partsCost(j), 0);
  const stale = DB.jobs.filter(j => j.status === "ready" && storageFee(j) > 0).length;
  $("kpis").innerHTML = `
    <div class="kpi"><span>Active jobs</span><b>${active.length}</b></div>
    <div class="kpi"><span>Ready for pickup</span><b>${DB.jobs.filter(j => j.status === "ready").length}</b></div>
    <div class="kpi"><span>Waiting for parts</span><b>${DB.jobs.filter(j => j.status === "waiting").length}</b></div>
    <div class="kpi"><span>Revenue this month</span><b>${peso(revenue)}</b></div>
    <div class="kpi"><span>Profit after parts</span><b>${peso(profit)}</b></div>
    <div class="kpi ${stale ? "warn" : ""}"><span>Unclaimed 30+ days</span><b>${stale}</b></div>`;

  const tabs = [["active", "Active"], ...STATUSES.map(s => [s.id, s.label]), ["all", "All"]];
  $("filters").innerHTML = tabs.map(([id, l]) => {
    const n = id === "all" ? DB.jobs.length : id === "active" ? active.length : DB.jobs.filter(j => j.status === id).length;
    return `<button class="${filter === id ? "on" : ""}" data-f="${id}">${l}<small>${n}</small></button>`;
  }).join("");
  document.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filter = b.dataset.f; render(); });

  const q = query.toLowerCase();
  const list = DB.jobs
    .filter(j => filter === "all" || (filter === "active" ? !["claimed", "cancelled"].includes(j.status) : j.status === filter))
    .filter(j => [j.no, j.name, j.phone, j.model, j.type].join(" ").toLowerCase().includes(q))
    .sort((a, b) => b.created - a.created);
  $("list").innerHTML = list.length ? "" : '<p class="empty">No jobs here.</p>';
  list.forEach(j => {
    const el = document.createElement("article");
    const fee = storageFee(j);
    el.className = `job s-${j.status}` + (fee ? " old" : "");
    el.innerHTML = `
      <div class="head"><span class="no">${j.no}</span><span class="pill s-${j.status}">${label(j.status)}</span></div>
      <span class="dev">${j.type} · ${esc(j.model)}</span>
      <span class="prob">${esc(j.problem)}</span>
      <span class="meta">${esc(j.name)} · ${j.phone} · in ${fmt(j.created)} (${days(Date.now() - j.created)}d ago)</span>
      <div class="money"><span>Estimate ${j.est ? peso(j.est) : "—"}</span><span>Deposit ${peso(j.dep)}</span><b>Bal ${peso(balance(j) + fee)}</b></div>
      ${fee ? `<span class="meta" style="color:var(--red)">Unclaimed: storage fee ${peso(fee)}</span>` : ""}
      <div class="acts"></div>`;
    const acts = el.querySelector(".acts");
    if (NEXT[j.status]) acts.appendChild(btn(j.status === "ready" ? "Release to customer" : "→ " + label(NEXT[j.status]), "next", () => advance(j, NEXT[j.status])));
    if (j.status === "diagnosing") acts.appendChild(btn("Need parts", "", () => advance(j, "waiting")));
    acts.appendChild(btn("Details", "", () => showDetail(j)));
    acts.appendChild(btn("Stub / SMS", "", () => showStub(j)));
    $("list").appendChild(el);
  });
}

function btn(t, cls, fn) { const b = document.createElement("button"); b.textContent = t; if (cls) b.className = cls; b.onclick = fn; return b; }

function advance(j, to) {
  if (to === "repairing" && !j.est) return toast("Set the estimate first (Details) and get the customer's OK");
  if (to === "claimed") {
    const due = balance(j) + storageFee(j);
    if (due > 0 && !confirm(`Collect ${peso(due)} from ${j.name} before releasing. Payment received?`)) return;
    j.dep = j.est; j.storagePaid = storageFee(j);
  }
  j.status = to;
  j.log.push({ s: to, t: Date.now() });
  save();
  toast(to === "ready" ? `${j.no} ready. Copy the SMS to tell ${j.name.split(" ")[0]}.` : `${j.no} → ${label(to)}`);
  if (to === "ready") showStub(j);
}

// ---------- details ----------
function showDetail(j) {
  const warrantyEnd = j.status === "claimed" ? j.log.at(-1).t + WARRANTY_DAYS * 864e5 : null;
  $("detail").innerHTML = `
    <h2>${j.no} · ${j.type} ${esc(j.model)}</h2>
    <p><b>${esc(j.name)}</b> · ${j.phone}</p>
    <p class="meta">Problem: ${esc(j.problem)}<br>Items left: ${j.items.join(", ") || "none"}${j.cond ? "<br>Condition: " + esc(j.cond) : ""}</p>
    <ul class="timeline">${j.log.map(l => `<li>${label(l.s)} <small>${fmt(l.t)}</small></li>`).join("")}</ul>
    <h3>Parts used</h3>
    <table class="parts">${j.parts.map((p, i) => `<tr><td>${esc(p.n)}</td><td>${peso(p.c)} <button class="ghost" data-rm="${i}">✕</button></td></tr>`).join("") || '<tr><td colspan="2" class="meta">No parts yet</td></tr>'}</table>
    <div class="addpart"><input id="pName" placeholder="Part name"><input id="pCost" type="number" min="0" placeholder="Cost ₱" style="max-width:110px"><button class="ghost" id="addPart">Add</button></div>
    <div class="grid2" style="margin-top:.8rem">
      <label>Estimate / final price (₱)<input id="dEst" type="number" min="0" step="50" value="${j.est}"></label>
      <label>Deposit / paid (₱)<input id="dDep" type="number" min="0" step="50" value="${j.dep}"></label>
    </div>
    <p class="meta">Parts cost ${peso(partsCost(j))} · Labor/profit ${peso(j.est - partsCost(j))}${warrantyEnd ? ` · Warranty until ${new Date(warrantyEnd).toLocaleDateString("en-PH")}` : ""}</p>
    ${!["claimed", "cancelled"].includes(j.status) ? '<button class="ghost" id="cancelJob" style="color:var(--red)">Cancel job (customer declined)</button>' : ""}`;
  $("detailDlg").showModal();
  $("addPart").onclick = () => {
    const n = $("pName").value.trim(), c = +$("pCost").value;
    if (!n || !(c >= 0)) return toast("Enter the part name and cost");
    j.parts.push({ n, c }); save(); showDetail(j);
  };
  document.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { j.parts.splice(+b.dataset.rm, 1); save(); showDetail(j); });
  $("dEst").onchange = e => { j.est = Math.max(0, +e.target.value || 0); save(); showDetail(j); };
  $("dDep").onchange = e => {
    const v = Math.max(0, +e.target.value || 0);
    if (j.est && v > j.est) toast("Paid is more than the price. Check the amount.");
    j.dep = v; save(); showDetail(j);
  };
  const c = $("cancelJob");
  if (c) c.onclick = () => { if (confirm("Cancel this job? The device goes back to the customer.")) { advance(j, "cancelled"); $("detailDlg").close(); } };
}
$("closeDetail").onclick = () => $("detailDlg").close();

// ---------- stub & SMS ----------
let stubJob = null;
function showStub(j) {
  stubJob = j;
  $("stub").textContent = [
    SHOP.name.toUpperCase(), SHOP.address, SHOP.phone, "-".repeat(34),
    `CLAIM STUB  ${j.no}`, `Date in:  ${fmt(j.created)}`, `Customer: ${j.name}`, `Mobile:   ${j.phone}`,
    `Device:   ${j.type} ${j.model}`, `Problem:  ${j.problem}`, `Items:    ${j.items.join(", ") || "none"}`, "-".repeat(34),
    `Estimate  ${j.est ? peso(j.est) : "after diagnosis"}`, `Deposit   ${peso(j.dep)}`, `Balance   ${peso(balance(j))}`, "-".repeat(34),
    `Status: ${label(j.status)}`, "",
    `Bring this stub when claiming.`, `Unclaimed after ${STORAGE_FEE_AFTER_DAYS} days: P10/day storage.`, `${WARRANTY_DAYS}-day warranty on repairs done.`,
  ].join("\n");
  $("stubDlg").showModal();
}
function smsText(j) {
  if (j.status === "ready") return `Hi ${j.name.split(" ")[0]}! Your ${j.model} (${j.no}) is ready for pickup at ${SHOP.name}. Balance: ${peso(balance(j))}. Please bring your claim stub. Salamat!`;
  if (j.status === "waiting") return `Hi ${j.name.split(" ")[0]}, update on ${j.no}: we're waiting for parts for your ${j.model}. We'll text you once it arrives. Salamat sa pasensya!`;
  return `Hi ${j.name.split(" ")[0]}! We received your ${j.model} (${j.no}). Status: ${label(j.status)}. We'll update you soon. - ${SHOP.name}`;
}
$("copySms").onclick = async () => { try { await navigator.clipboard.writeText(smsText(stubJob)); toast("SMS copied"); } catch { toast("Copy not allowed here"); } };
$("printStub").onclick = () => window.print();
$("closeStub").onclick = () => $("stubDlg").close();

// ---------- new job ----------
$("newBtn").onclick = () => {
  $("jobForm").reset(); $("fEst").value = 0; $("fDep").value = 0;
  $("jobDlg").showModal(); $("fName").focus();
};
$("fItems").innerHTML = ITEMS.map(i => `<label><input type="checkbox" value="${i}"> ${i}</label>`).join("");
$("jobForm").addEventListener("submit", e => {
  if (e.submitter?.value !== "default") return;
  const est = +$("fEst").value || 0, dep = +$("fDep").value || 0;
  if (dep > est && est > 0) { e.preventDefault(); return toast("Deposit can't be more than the estimate"); }
  const j = {
    no: "KP-" + (++DB.seq), name: $("fName").value.trim(), phone: $("fPhone").value.trim(), type: $("fType").value,
    model: $("fModel").value.trim(), problem: $("fProblem").value.trim(),
    items: [...document.querySelectorAll("#fItems input:checked")].map(i => i.value), cond: $("fCond").value.trim(),
    est, dep, status: "received", created: Date.now(), parts: [], log: [{ s: "received", t: Date.now() }],
  };
  DB.jobs.push(j); save();
  setTimeout(() => showStub(j), 50);
});

$("search").oninput = e => { query = e.target.value.trim(); if (query) filter = "all"; render(); };
function toast(m) { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.x); toast.x = setTimeout(() => t.classList.remove("show"), 2400); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
render();
