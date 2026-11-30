/* Round 35 (2026-11-30): Reports — the admin's Reports screen (D167, design 21), built from the mockup agreed with the user.
   A. Reports home: yesterday's closing at the top, then the 14 reports in five panels (Sales; Money and tax; Orders and
      delivery; Stock and purchases; Customers and offers). "Find a report" filters the list as you type; a report's
      one-line description shows on hover.
   B. One layout for every report: ‹ Reports, the title, Excel / CSV (phones stay masked, every export is logged), the
      period (Today … This year, Custom — one dropdown on a phone), the store from "Viewing" at the top, Filters, the
      totals, then the report. Long lists come 20 rows at a time (up to 100); the totals are for the whole period.
   C. Sales summary: the money statement (item sales → net sales → total sales), net sales per day with a scale, and the
      table by day, week or month. Every amount with cents.
   D. Day-end summary: one closing sheet per store per day, and what is still open.
   E. Cash on delivery: "Needs checking" lists only the riders whose cash was off, then every rider and day. Shortages
      and overs are never netted. The sample data has shortages only (the user: no "over" in the prototype for now).
   F. The other ten reports: their totals and tables with sample rows; Sales register, Stock on hand and Stock movements
      show the page controls. Customers takes its "Stopped ordering" day steps on the report itself.
   G. Business Settings ▸ Company profile: Financial year — the month it starts (April for India, January elsewhere).
   A business day is midnight to midnight and a week starts on Monday (no settings). Sample figures throughout. */
(function round35Reports() {
  if (!BRANCH_SCOPED_TABS.includes("reports")) BRANCH_SCOPED_TABS.push("reports");
  UI.r35 = { report: null, preset: "month", group: "week", page: 1, per: 20, steps: [30, 60, 90], onlyDiff: false, day: 0, store: null, from: "2026-11-01", to: "2026-11-30" };
  State.fyStartMonth = loadLS("fyStartMonth", 4);
  if (!PERSIST_KEYS.includes("fyStartMonth")) PERSIST_KEYS.push("fyStartMonth");

  /* ---------------- helpers ---------------- */
  const SYM = (money(0).match(/^[^\d-]+/) || ["S$"])[0];
  const F2 = new Intl.NumberFormat("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const F0 = new Intl.NumberFormat("en-SG");
  const r2 = (x) => Math.round(x * 100) / 100;
  const cur = (n) => (n < 0 ? "−" : "") + SYM + F2.format(Math.abs(n));
  const dec = (n) => (n < 0 ? "−" : "") + F2.format(Math.abs(n));
  const int = (n) => F0.format(n);
  const plain = (c) => String(c).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const svg = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const CHEV_R = '<path d="m9 18 6-6-6-6"/>';
  const CHEV_L = '<path d="m15 18-6-6 6-6"/>';
  const me = () => currentUser();
  const seesEveryStore = () => { const u = me(); return isSuperAdmin(u) || userStoreIds(u).length >= State.branches.length; };
  const myStores = () => State.branches.filter((b) => b.active !== false && (isSuperAdmin(me()) || userStoreIds(me()).includes(b.id)));
  const riders = () => (State.partners || []).filter((p) => p.active !== false);
  const shortName = (b) => (b ? b.name.replace(/^MyShopza\s+/, "") : "");
  const phone = (m) => (isSuperAdmin(me()) ? m : `${m.slice(0, 2)}xxxx${m.slice(-2)}`);
  let rnd = 1;
  const seed = (s) => { rnd = s % 2147483647 || 1; };
  const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;

  const ICON = {
    "day-end": '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    "sales-summary": '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    "sales-register": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8M16 17H8M10 9H8"/>',
    payments: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    "cod-cash": '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    gst: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    orders: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    riders: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
    "delivery-cost": '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    stock: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    "stock-movements": '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
    purchases: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    customers: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    discounts: '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1"/>',
  };

  // [key, title, the line shown on hover, the filters the report adds]
  const GROUPS = [
    ["Sales", [
      ["day-end", "Day-end summary", "One closing sheet per store, per day", ""],
      ["sales-summary", "Sales summary", "Gross to net, by day, week or month", "fulfilment, payment method and channel"],
      ["sales-register", "Sales register", "Every invoice, line by line, for Tally", "payment method, order status and invoice range"],
    ]],
    ["Money and tax", [
      ["payments", "Payments and refunds", "How money came in, and every refund until it lands", "payment method and refund status"],
      ["cod-cash", "Cash on delivery", "Cash due against cash handed in, per rider", "rider"],
      ["wallet", "Wallet balance", "What you owe customers in wallet credit", ""],
      ["gst", "GST summary", "By rate, for your accountant", ""],
    ]],
    ["Orders and delivery", [
      ["orders", "Orders, cancellations, returns", "Placed, completed and lost, with reasons", "fulfilment, payment method and channel"],
      ["riders", "Rider performance", "On time, failed deliveries, ratings and cash", "rider"],
      ["delivery-cost", "Delivery cost", "Fees charged against what riders earn", "zone"],
    ]],
    ["Stock and purchases", [
      ["stock", "Stock on hand", "On any date, with its value at cost", "category, brand, supplier and status"],
      ["stock-movements", "Stock movements", "Every change, opening to closing", "movement type, product and staff"],
      ["purchases", "Purchases by supplier", "What you bought, and whether prices are rising", "supplier, category and product"],
    ]],
    ["Customers and offers", [
      ["customers", "Customers", "New, returning, and who stopped ordering", ""],
      ["discounts", "Coupons, discounts, combos", "Did each price cut pay for itself?", "coupon and combo"],
    ]],
  ];
  const DEF = {};
  GROUPS.forEach(([, list]) => list.forEach(([k, t, d, f]) => { DEF[k] = { title: t, hint: d, filters: f }; }));

  /* ---------------- B. the shared layout ---------------- */
  const PRESETS = [["today", "Today"], ["yesterday", "Yesterday"], ["week", "This week"], ["month", "This month"], ["last", "Last month"], ["year", "This year"], ["custom", "Custom"]];
  const rangeLabel = () => {
    const m = State.fyStartMonth;
    switch (UI.r35.preset) {
      case "today": case "week": return "Mon 30 Nov 2026";
      case "yesterday": return "Sun 29 Nov 2026";
      case "last": return "1 – 31 Oct 2026";
      case "year": return `1 ${MONTHS[m - 1].slice(0, 3)} ${m <= 11 ? 2026 : 2025} – 30 Nov 2026`;
      default: return "1 – 30 Nov 2026";
    }
  };
  /* Custom: two date boxes, From and To — business days in the shop's timezone, at most 366 days, never after today
     (the prototype's today is 30 Nov 2026). The report keeps its sample figures whatever dates are picked. */
  const TODAY = "2026-11-30";
  const dayCount = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000) + 1;
  const dateBoxes = () => `
    <span class="r35-dates">
      <label>From <input type="date" class="input" value="${UI.r35.from}" max="${TODAY}" data-action="r35-from"></label>
      <label>To <input type="date" class="input" value="${UI.r35.to}" min="${UI.r35.from}" max="${TODAY}" data-action="r35-to"></label>
    </span>`;
  const periodBar = () => `
    <div class="seg r35-period" role="group" aria-label="Period">${PRESETS.map(([id, l]) => `<button type="button" class="seg-btn ${UI.r35.preset === id ? "active" : ""}" aria-pressed="${UI.r35.preset === id}" data-action="r35-preset" data-v="${id}">${l}</button>`).join("")}</div>
    <select class="input r35-period-sel" aria-label="Period" data-action="r35-preset-sel">${PRESETS.map(([id, l]) => `<option value="${id}" ${UI.r35.preset === id ? "selected" : ""}>${l}</option>`).join("")}</select>
    ${UI.r35.preset === "custom" ? dateBoxes() : `<span class="r35-range">${rangeLabel()}</span>`}`;
  const filtersBtn = (key) => (DEF[key].filters ? `<button type="button" class="btn btn-outline btn-sm" data-action="r35-filters" data-key="${key}">Filters</button>` : "");

  let exportDef = null; // what Excel / CSV downloads: the report's main table, every row
  EXPORTS["r35-report"] = () => exportDef;
  const frame = (key, filters, body) => `
    <div class="r35">
      <div class="r35-head">
        <div><button type="button" class="r35-crumb" data-action="r35-home">${svg(CHEV_L)}Reports</button>
          <h2 class="r35-title">${DEF[key].title}${key === "gst" ? ' <span class="r35-flag draft">Draft</span>' : ""}</h2></div>
        ${exportDef ? `<span class="r35-export" title="Phones stay masked. Every export is logged.">${exportButtonsHTML("r35-report")}</span>` : ""}
      </div>
      ${filters ? `<div class="r35-card r35-filters">${filters}</div>` : ""}
      ${body}
    </div>`;
  const kpis = (list) => `<div class="r35-kpis">${list.map(([l, v, n, alert]) => `<div class="r35-card r35-kpi ${alert ? "alert" : ""}"><div class="l">${l}</div><div class="v">${v}</div>${n ? `<div class="n">${n}</div>` : ""}</div>`).join("")}</div>`;
  const cell = (c, col) => `<td class="${col[1] === "n" ? "n" : ""}${String(c).startsWith("−") ? " neg" : ""}">${c}</td>`;
  // cols: [heading, "n" for a number column]; rows: arrays of cells (HTML allowed)
  const table = (title, cols, rows, opt = {}) => `
    <section class="r35-card">
      ${title ? `<div class="r35-tb-head"><h3>${title}</h3>${opt.note ? `<span class="r35-muted">${opt.note}</span>` : ""}</div>` : ""}
      <div class="r35-scroll"><table class="r35-tb">
        <thead><tr>${cols.map(([h, t]) => `<th scope="col" class="${t === "n" ? "n" : ""}">${h}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((r) => `<tr>${r.map((c, i) => cell(c, cols[i])).join("")}</tr>`).join("")}${opt.total ? `<tr class="total">${opt.total.map((c, i) => cell(c, cols[i])).join("")}</tr>` : ""}</tbody>
      </table></div>
      ${opt.pager || ""}${opt.foot ? `<div class="r35-foot">${opt.foot}</div>` : ""}
    </section>`;
  const pager = (count) => {
    const { page, per } = UI.r35;
    const pages = Math.max(1, Math.ceil(count / per));
    return `<div class="r35-pager">
      <span>${int((page - 1) * per + 1)}–${int(Math.min(count, page * per))} of ${int(count)}</span>
      <label class="r35-per">Rows <select class="input" data-action="r35-per">${[20, 50, 100].map((n) => `<option ${per === n ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <button type="button" class="btn btn-outline btn-sm" data-action="r35-page" data-v="-1" ${page <= 1 ? "disabled" : ""} aria-label="Previous page">${svg(CHEV_L)}</button>
      <span>Page ${page} of ${int(pages)}</span>
      <button type="button" class="btn btn-outline btn-sm" data-action="r35-page" data-v="1" ${page >= pages ? "disabled" : ""} aria-label="Next page">${svg(CHEV_R)}</button>
    </div>`;
  };
  const pageRows = (count, gen) => {
    const { page, per } = UI.r35;
    const out = [];
    for (let i = (page - 1) * per; i < Math.min(count, page * per); i++) out.push(gen(i));
    return out;
  };
  const allRows = (count, gen) => Array.from({ length: count }, (_, i) => gen(i).map(plain));
  const flag = (d) => (d < 0 ? `<span class="r35-flag short">Short ${cur(-d)}</span>` : d > 0 ? `<span class="r35-flag over">Over ${cur(d)}</span>` : '<span class="r35-flag ok">Matches</span>');

  /* ---------------- A. Reports home ---------------- */
  function home() {
    exportDef = null;
    const panels = GROUPS.map(([g, list]) => {
      const items = list.filter(([k]) => k !== "wallet" || seesEveryStore());
      return `<section class="r35-card r35-gp" aria-label="${g}"><h3>${g}</h3>${items.map(([k, t, d]) => `
        <button type="button" class="r35-rl" data-action="r35-open" data-report="${k}" title="${esc(d)}" data-find="${esc(`${t} ${d}`.toLowerCase())}">
          <span class="r35-ico">${svg(ICON[k])}</span><span class="r35-rl-t">${t}${k === "gst" ? ' <span class="r35-flag draft">Draft</span>' : ""}</span><span class="r35-go">${svg(CHEV_R)}</span>
        </button>`).join("")}</section>`;
    }).join("");
    return `<div class="r35">
      <section class="r35-card r35-hero" aria-label="Yesterday">
        <div class="r35-hero-l">Yesterday, Sun 29 Nov</div>
        <div class="r35-hero-figs">
          <div><div class="l">Net sales</div><div class="v">${cur(5263.05)}</div><div class="n">141 orders</div></div>
          <div><div class="l">Paid online</div><div class="v">${cur(3091.8)}</div><div class="n">63 orders</div></div>
          <div><div class="l">Cash short</div><div class="v neg">${cur(12)}</div><div class="n">1 rider</div></div>
          <div><div class="l">Still open</div><div class="v">4</div><div class="n">1 refund, 1 cash, 2 orders</div></div>
        </div>
        <button type="button" class="btn btn-primary r35-hero-btn" data-action="r35-open" data-report="day-end">Day-end summary ${svg(CHEV_R)}</button>
      </section>
      <div class="r35-groups">${panels}</div>
      <p class="r35-none" hidden>No report matches.</p>
    </div>`;
  }
  // the search sits in the white top bar beside Viewing, so the page starts with yesterday's figures (the user: no empty band)
  const shellBefore = window.viewAdminShell;
  window.viewAdminShell = (...args) => {
    const html = shellBefore(...args);
    if (UI.adminTab !== "reports" || UI.r35.report) return html;
    const search = `<label class="r35-search r35-top-search">${svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')}<input type="search" placeholder="Find a report" aria-label="Find a report" oninput="r35Find(this.value)"></label>`;
    return html.includes('<label class="branch-scope">') ? html.replace('<label class="branch-scope">', () => `${search}<label class="branch-scope">`) : html.replace("</h1>", () => `</h1>${search}`);
  };
  window.r35Find = (q) => {
    const s = String(q || "").trim().toLowerCase();
    let shown = 0;
    document.querySelectorAll(".r35-gp").forEach((gp) => {
      let n = 0;
      gp.querySelectorAll(".r35-rl").forEach((b) => { const ok = !s || b.dataset.find.includes(s); b.hidden = !ok; if (ok) n += 1; });
      gp.hidden = n === 0;
      shown += n;
    });
    const none = document.querySelector(".r35-none");
    if (none) none.hidden = shown > 0;
  };

  /* ---------------- C. Sales summary ---------------- */
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function salesSummary() {
    // Sample November: 1 Nov 2026 is a Sunday; net sales per day add up to the month's net exactly.
    const NET = 48185;
    const raw = [];
    for (let i = 0; i < 30; i++) { const w = i % 7; raw.push(1400 + (w === 0 || w === 6 ? 420 : w === 5 ? 180 : 0) + ((i * 37) % 11) * 18); }
    const sum = raw.reduce((a, b) => a + b, 0);
    const net = raw.map((r) => r2((r * NET) / sum));
    net[29] = r2(net[29] + NET - net.reduce((a, b) => a + b, 0));
    const line = (n) => {
      const item = r2(n * 1.06357), bogo = r2(n * 0.017101), combo = r2(n * 0.01268), coupon = r2(n * 0.024759);
      return { net: n, item, bogo, combo, coupon, ret: r2(item - bogo - combo - coupon - n), delivery: r2(n * 0.038228), express: r2(n * 0.013075), orders: Math.max(1, Math.round(n / 37.53)) };
    };
    const daily = net.map(line);
    const add = (list) => {
      const s = { net: 0, item: 0, bogo: 0, combo: 0, coupon: 0, ret: 0, delivery: 0, express: 0, orders: 0 };
      list.forEach((l) => Object.keys(s).forEach((k) => { s[k] += l[k]; }));
      Object.keys(s).forEach((k) => { if (k !== "orders") s[k] = r2(s[k]); });
      return s;
    };
    const T = add(daily);
    const total = r2(T.net + T.delivery + T.express);
    const g = UI.r35.group;
    const cells = (label, s) => [label, int(s.orders), dec(s.item), dec(-s.bogo), dec(-s.combo), dec(-s.coupon), dec(-s.ret), `<b>${dec(s.net)}</b>`, `+${dec(s.delivery)}`, `+${dec(s.express)}`, dec(r2(s.net + s.delivery + s.express)), dec(s.net / s.orders)];
    let groups;
    if (g === "day") groups = daily.map((d, i) => [`${WD[i % 7]} ${i + 1} Nov`, d]);
    else if (g === "month") groups = [["November 2026", T]];
    else groups = [[0, 0, "Sun 1 Nov"], [1, 7, "2 – 8 Nov"], [8, 14, "9 – 15 Nov"], [15, 21, "16 – 22 Nov"], [22, 28, "23 – 29 Nov"], [29, 29, "Mon 30 Nov"]].map(([a, b, l]) => [l, add(daily.slice(a, b + 1))]);
    const cols = [[g === "day" ? "Day" : g === "month" ? "Month" : "Week", "t"], ["Orders", "n"], ["Item sales", "n"], ["Buy 1 get 1", "n"], ["Combos", "n"], ["Coupons", "n"], ["Returns", "n"], ["Net sales", "n"], ["Delivery", "n"], ["Express", "n"], ["Total sales", "n"], ["Avg order", "n"]];
    const rows = groups.map(([l, s]) => cells(l, s));
    const totalRow = cells("Total", T);
    exportDef = { name: "sales-summary", columns: cols.map((c) => c[0]), rows: [...rows, totalRow].map((r) => r.map(plain)) };

    const st = [["Item sales", cur(T.item)], ["Buy 1 get 1", cur(-T.bogo), "minus"], ["Combos", cur(-T.combo), "minus"], ["Coupons", cur(-T.coupon), "minus"], ["Returns", cur(-T.ret), "minus"], ["Net sales", cur(T.net), "key"], ["Delivery fees", `+${cur(T.delivery)}`], ["Express charges", `+${cur(T.express)}`], ["Total sales", cur(total), "key"]];
    const lost = ((T.item - T.net) / T.item) * 100;
    const peak = Math.max(...net);
    const top = Math.ceil(peak / 1000) * 1000;
    const wk = [], wd = [];
    net.forEach((n, i) => ((i % 7 === 0 || i % 7 === 6) ? wk : wd).push(n));
    const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const lift = Math.round((avg(wk) / avg(wd) - 1) * 100);
    const bars = net.map((n, i) => `<i class="r35-bar ${i % 7 === 0 || i % 7 === 6 ? "we" : ""}" style="height:${((n / top) * 100).toFixed(1)}%" title="${WD[i % 7]} ${i + 1} Nov: ${cur(n)}"></i>`).join("");
    const xl = net.map((n, i) => `<span>${[0, 7, 14, 21, 28].includes(i) ? i + 1 : ""}</span>`).join("");

    const filters = `${periodBar()}${filtersBtn("sales-summary")}
      <div class="seg r35-push" role="group" aria-label="Group by">${[["day", "Day"], ["week", "Week"], ["month", "Month"]].map(([id, l]) => `<button type="button" class="seg-btn ${g === id ? "active" : ""}" aria-pressed="${g === id}" data-action="r35-group" data-v="${id}">${l}</button>`).join("")}</div>`;
    const body = kpis([["Net sales", cur(T.net)], ["Total sales", cur(total)], ["Orders", int(T.orders), "1,342 placed"], ["Average order", cur(T.net / T.orders)]]) + `
      <div class="r35-grid2">
        <section class="r35-card r35-pad"><h3>Discounts and returns took ${lost.toFixed(1)}% of item sales</h3>
          <div class="r35-st">${st.map(([l, v, c]) => `<div class="r35-st-row ${c || ""}"><span>${l}</span><span class="v">${v}</span></div>`).join("")}</div>
        </section>
        <section class="r35-card r35-pad r35-chart-card"><h3>Weekends sell ${lift}% more than weekdays</h3><div class="r35-muted">Net sales per day</div>
          <div class="r35-chart">
            <div class="r35-yax" aria-hidden="true"><span>${SYM}${int(top)}</span><span>${SYM}${int(top / 2)}</span><span>${SYM}0</span></div>
            <div class="r35-plot"><div class="r35-grid" aria-hidden="true"><i></i><i></i><i></i></div><div class="r35-bars" role="img" aria-label="Net sales for each day of November; weekends are the tallest bars">${bars}</div></div>
            <div class="r35-xlab" aria-hidden="true">${xl}</div>
          </div>
          <div class="r35-legend"><span><b class="we"></b>Saturday and Sunday</span><span><b></b>Weekdays</span></div>
        </section>
      </div>${table(`By ${g}`, cols, rows, { total: totalRow, foot: `Customers saved ${cur(3892)} against MRP. GST included: ${cur((total * 9) / 109)}.` })}`;
    return frame("sales-summary", filters, body);
  }

  /* ---------------- D. Day-end summary ---------------- */
  function dayEnd() {
    const DAYS = ["Sunday, 29 Nov 2026", "Saturday, 28 Nov 2026", "Friday, 27 Nov 2026", "Thursday, 26 Nov 2026"];
    const d = Math.min(UI.r35.day, DAYS.length - 1);
    const list = myStores();
    const scope = Number(UI.adminBranchScope);
    const sel = list.find((b) => b.id === UI.r35.store) ? UI.r35.store : list.find((b) => b.id === scope) ? scope : (list[0] || {}).id;
    const rider = (riders().find((p) => p.branchId === sel) || riders()[0] || { name: "Rider" }).name;
    const lines = [
      ["Sales", "Net sales, 46 orders", 1742.05], ["Sales", "Total sales", 1831.05], ["Sales", "Delivery and express", 89],
      ["Money in", "Online, 22 orders", 1024.05], ["Money in", "Cash on delivery, 21 orders", 762], ["Money in", "Wallet, 3 orders", 45],
      ["Cash on delivery", "Due on delivered orders", 728], ["Cash on delivery", "Handed in", 716], ["Cash on delivery", "Short", -12], ["Cash on delivery", "Still with riders, 1 order", 34],
      ["Refunds", "To original payment, 2 refunds", 38], ["Refunds", "To the wallet, 3 refunds", 21.5], ["Refunds", "Failed, 1 refund", 12],
      ["Losses", "Cancelled, 3 orders", 64], ["Losses", "Returns completed, 1 order", 18.5],
      ["Discounts given", "Buy 1 get 1", 21], ["Discounts given", "Combos", 16], ["Discounts given", "Coupons, 5 orders", 39],
    ];
    exportDef = { name: "day-end", columns: ["Part", "Line", "Amount"], rows: lines.map(([p, l, v]) => [p, l, dec(v)]) };
    const row = (l, v, c = "") => `<div class="r35-r ${c}"><span>${l}</span><span class="v">${v}</span></div>`;
    const cnt = (l, n) => `${l} <span class="r35-muted">${n}</span>`;
    const meter = (l, n, v, pct) => `<div class="r35-pm">${row(cnt(l, n), v)}<div class="r35-meter"><i style="width:${pct}%"></i></div></div>`;
    const open = (what, ref, detail, act) => `<div class="r35-open-row"><span><b>${what}</b> ${ref}</span><span class="r35-muted">${detail}</span>${act}</div>`;
    const filters = `<div class="r35-step">
        <button type="button" class="r35-round" data-action="r35-day" data-v="1" aria-label="Day before">${svg(CHEV_L)}</button>
        <b>${DAYS[d]}</b>
        <button type="button" class="r35-round" data-action="r35-day" data-v="-1" aria-label="Day after" ${d === 0 ? "disabled" : ""}>${svg(CHEV_R)}</button>
      </div>
      <div class="seg" role="group" aria-label="Store">${list.map((b) => `<button type="button" class="seg-btn ${b.id === sel ? "active" : ""}" aria-pressed="${b.id === sel}" data-action="r35-store" data-v="${b.id}">${esc(shortName(b))}</button>`).join("")}</div>`;
    const body = `
      <section class="r35-card r35-sheet" aria-label="Closing sheet">
        <div class="r35-blocks">
          <div class="r35-blk"><h3>Sales</h3><div class="r35-big">${cur(1742.05)}</div><div class="r35-muted r35-mb">Net sales, 46 orders</div>
            ${row("Total sales", cur(1831.05))}${row("Delivery and express", cur(89))}${row("Invoices used", '<span class="mono">INV-01822 – 01867</span>')}</div>
          <div class="r35-blk"><h3>Money in</h3>
            ${meter("Online", "22 orders", cur(1024.05), 55.9)}${meter("Cash on delivery", "21 orders", cur(762), 41.6)}${meter("Wallet", "3 orders", cur(45), 2.5)}${row("Total", cur(1831.05), "sum")}</div>
          <div class="r35-blk warn"><h3>Cash on delivery</h3>
            ${row("Due on delivered orders", cur(728))}${row("Handed in", cur(716))}${row("Difference", flag(-12), "sum")}${row(cnt("Still with riders", "1 order"), cur(34))}</div>
          <div class="r35-blk"><h3>Refunds</h3>
            ${row(cnt("To original payment", "2 refunds"), cur(38))}${row(cnt("To the wallet", "3 refunds"), cur(21.5))}${row(cnt("Failed", "1 refund"), `<span class="neg">${cur(12)}</span>`)}</div>
          <div class="r35-blk"><h3>Losses</h3>${row(cnt("Cancelled", "3 orders"), cur(64))}${row(cnt("Returns completed", "1 order"), cur(18.5))}</div>
          <div class="r35-blk"><h3>Discounts given</h3>${row("Buy 1 get 1", cur(21))}${row("Combos", cur(16))}${row(cnt("Coupons", "5 orders"), cur(39))}</div>
        </div>
        <div class="r35-open"><h3>Still open</h3>
          ${open("Refund failed", '<span class="mono">QK01844</span>', `Card refund refused by the bank, ${cur(12)}`, '<button type="button" class="link-btn" data-action="r35-order">Open order</button>')}
          ${open("Cash not handed in", esc(rider), `${cur(34)} for 1 order, held 3 hours`, '<button type="button" class="link-btn" data-action="r35-open" data-report="cod-cash">Cash on delivery</button>')}
          ${open("Not completed", '<span class="mono">QK01865</span>', '<span class="r35-pill sky">Out for delivery</span>', '<button type="button" class="link-btn" data-action="r35-order">Open order</button>')}
          ${open("Not completed", '<span class="mono">QK01866</span>', '<span class="r35-pill">Preparing</span>', '<button type="button" class="link-btn" data-action="r35-order">Open order</button>')}
        </div>
      </section>`;
    return frame("day-end", filters, body);
  }

  /* ---------------- E. Cash on delivery ---------------- */
  function codCash() {
    const rs = riders();
    const R = (i) => rs[i % Math.max(1, rs.length)] || { name: "Rider", branchId: 1 };
    const bn = (r) => shortName(findBranch(r.branchId));
    // [day, rider, cash orders, cash due, handed in] — shortages only in the sample (no "over", the user 2026-11-30)
    const DATA = [["Sun 29 Nov", 0, 20, 728, 716], ["Sun 29 Nov", 1, 7, 246, 246], ["Sun 29 Nov", 2, 5, 170.1, 170.1], ["Sat 28 Nov", 0, 9, 354, 354], ["Sat 28 Nov", 1, 6, 218.5, 186.5], ["Sat 28 Nov", 2, 6, 204.2, 204.2]];
    const all = DATA.map(([day, ri, n, due, h]) => ({ day, r: R(ri), n, due, h, d: r2(h - due) }));
    const shortT = r2(all.reduce((a, x) => a + (x.d < 0 ? -x.d : 0), 0));
    const overT = r2(all.reduce((a, x) => a + (x.d > 0 ? x.d : 0), 0));
    const due = r2(all.reduce((a, x) => a + x.due, 0));
    const handed = r2(all.reduce((a, x) => a + x.h, 0));
    const orders = all.reduce((a, x) => a + x.n, 0);
    // per rider for the period: shortages and overs added up apart, so they never cancel out
    const by = {};
    all.forEach((x) => {
      const o = by[x.r.name] || (by[x.r.name] = { r: x.r, due: 0, h: 0, short: 0, over: 0 });
      o.due += x.due; o.h += x.h;
      if (x.d < 0) o.short = r2(o.short - x.d);
      if (x.d > 0) o.over = r2(o.over + x.d);
    });
    const people = Object.values(by).sort((a, b) => b.short - a.short || b.over - a.over);
    const issues = people.filter((p) => p.short || p.over);
    const matched = people.length - issues.length;
    const cols = [["Day", "t"], ["Rider", "t"], ["Store", "t"], ["Cash orders", "n"], ["Cash due", "n"], ["Handed in", "n"], ["Difference", "n"]];
    const rows = (UI.r35.onlyDiff ? all.filter((x) => x.d) : all).map((x) => [x.day, esc(x.r.name), esc(bn(x.r)), int(x.n), dec(x.due), dec(x.h), flag(x.d)]);
    const totalDiff = [shortT ? `Short ${cur(shortT)}` : "", overT ? `over ${cur(overT)}` : ""].filter(Boolean).join(", ") || "Matches";
    const totalRow = ["Total", "", "", int(orders), dec(due), dec(handed), totalDiff];
    exportDef = { name: "cash-on-delivery", columns: cols.map((c) => c[0]), rows: [...rows, totalRow].map((r) => r.map(plain)) };
    const filters = `${periodBar()}${filtersBtn("cod-cash")}<label class="r35-check r35-push"><input type="checkbox" data-action="r35-only" ${UI.r35.onlyDiff ? "checked" : ""}> Only differences</label>`;
    const needs = `
      <section class="r35-card">
        <div class="r35-tb-head"><h3>Needs checking</h3></div>
        ${issues.length ? `<div class="r35-scroll"><table class="r35-tb"><thead><tr><th scope="col">Rider</th><th scope="col" class="r35-sm-hide">Store</th><th scope="col" class="n r35-sm-hide">Cash due</th><th scope="col" class="n r35-sm-hide">Handed in</th><th scope="col" class="n">Difference</th></tr></thead>
          <tbody>${issues.map((p) => `<tr><td><b>${esc(p.r.name)}</b></td><td class="r35-sm-hide">${esc(bn(p.r))}</td><td class="n r35-sm-hide">${dec(p.due)}</td><td class="n r35-sm-hide">${dec(p.h)}</td><td class="n">${[p.short ? flag(-p.short) : "", p.over ? flag(p.over) : ""].join(" ")}</td></tr>`).join("")}</tbody></table></div>` : ""}
        <div class="r35-foot"><span class="r35-flag ok">${!issues.length ? "Every rider handed in the exact cash" : matched === 1 ? "1 other rider handed in the exact cash" : `${matched} other riders handed in the exact cash`}</span></div>
      </section>`;
    const body = kpis([["Cash due", cur(due), `${int(orders)} orders`], ["Handed in", cur(handed)], ["Short", cur(shortT), overT ? `Over ${cur(overT)}` : "Nothing over", true], ["Still with riders", cur(34), "1 order, held 3 hours"]])
      + needs + table("Per rider, per day", cols, rows, { total: totalRow });
    return frame("cod-cash", filters, body);
  }

  /* ---------------- F. the other reports ---------------- */
  const NAMES = [["Tan Wei Ling", "91234567"], ["Muhammad Faiz", "82345671"], ["Priya Nair", "93456712"], ["Lim Jun Hao", "84567123"], ["Siti Rahmah", "95671234"], ["Daniel Ong", "86712345"], ["Kavitha Raj", "97123456"], ["Chen Mei", "88234567"], ["Arjun Menon", "99345678"], ["Grace Teo", "81456789"]];
  const who = (i) => { const [n, m] = NAMES[i % NAMES.length]; return `${esc(n)} <span class="r35-muted">${phone(m)}</span>`; };
  const storeAt = (i) => { const l = State.branches; return shortName(l[i % l.length]); };
  const products = () => (State.items || []).slice(0, 40);

  function salesRegister() {
    const COUNT = 1284;
    const METHODS = ["Card", "PayNow", "GrabPay", "Cash on delivery"];
    const gen = (i) => {
      seed(7919 * (i + 1));
      const day = Math.max(1, 30 - Math.floor(i / 43));
      const back = i % 97 === 50;
      const s = back ? -1 : 1;
      const item = r2(12 + rand() * 78);
      const disc = rand() < 0.3 ? r2(item * 0.08) : 0;
      const del = rand() < 0.6 ? 3.99 : 0;
      const total = r2(item - disc + del);
      const wallet = rand() < 0.1 ? 5 : 0;
      return [`${day} Nov`, back ? "Return" : `<span class="mono">INV-${String(3200 - i).padStart(5, "0")}</span>`, `<span class="mono">QK0${3300 - i}</span>`, storeAt(i), who(i),
        dec(s * item), dec(-s * disc), dec(s * del), dec(s * r2((total * 9) / 109)), dec(-s * wallet), dec(s * r2(total - wallet)), METHODS[i % 4], back ? "Returned" : i < 20 ? "Out for delivery" : "Delivered"];
    };
    const cols = [["Date", "t"], ["Invoice", "t"], ["Order", "t"], ["Store", "t"], ["Customer", "t"], ["Item sales", "n"], ["Discounts", "n"], ["Delivery", "n"], ["GST", "n"], ["Wallet", "n"], ["Paid", "n"], ["Method", "t"], ["Status", "t"]];
    exportDef = { name: "sales-register", columns: cols.map((c) => c[0]), rows: allRows(COUNT, gen) };
    const body = kpis([["Invoices", int(1271)], ["Returns", "13", "Shown as minus rows on the day completed"], ["Net sales", cur(48185)], ["GST included", cur(4182.48)]])
      + table("", cols, pageRows(COUNT, gen), { pager: pager(COUNT) });
    return frame("sales-register", `${periodBar()}${filtersBtn("sales-register")}`, body);
  }

  function payments() {
    const cols = [["Method", "t"], ["Payments", "n"], ["Received", "n"], ["Refunded", "n"], ["Net", "n"], ["Average", "n"]];
    const M = [["Card", 402, 16904.2, 214.5], ["PayNow", 318, 11702.4, 96], ["GrabPay", 96, 3540.8, 0], ["Cash on delivery", 412, 14765, 302]];
    const rows = M.map(([m, n, rec, ref]) => [m, int(n), dec(rec), dec(-ref), dec(r2(rec - ref)), dec(rec / n)]);
    const tot = M.reduce((a, [, n, rec, ref]) => [a[0] + n, a[1] + rec, a[2] + ref], [0, 0, 0]);
    const totalRow = ["Total", int(tot[0]), dec(tot[1]), dec(-tot[2]), dec(r2(tot[1] - tot[2])), dec(tot[1] / tot[0])];
    exportDef = { name: "payments", columns: cols.map((c) => c[0]), rows: [...rows, totalRow].map((r) => r.map(plain)) };
    const rcols = [["Requested", "t"], ["Order", "t"], ["Amount", "n"], ["To", "t"], ["Status", "t"], ["Days open", "n"], ["Note", "t"]];
    const refunds = [
      ["29 Nov", '<span class="mono">QK01844</span>', dec(12), "Original payment", '<span class="r35-flag short">Failed</span>', "1", "Card refund refused by the bank"],
      ["28 Nov", '<span class="mono">QK01790</span>', dec(18.5), "Wallet", '<span class="r35-flag ok">Sent to the wallet</span>', "", "Return, damaged pack"],
      ["27 Nov", '<span class="mono">QK01712</span>', dec(9.8), "Original payment", '<span class="r35-flag ok">Refunded</span>', "", "Item unavailable"],
      ["24 Nov", '<span class="mono">QK01523</span>', dec(26), "Settled outside", '<span class="r35-flag ok">Settled outside</span>', "", "Paid back in cash by the store"],
      ["23 Nov", '<span class="mono">QK01488</span>', dec(31.2), "Original payment", '<span class="r35-flag draft">Requested</span>', "7", ""],
    ];
    const body = kpis([["Received", cur(tot[1])], ["Refunded", cur(tot[2])], ["Net payments", cur(r2(tot[1] - tot[2]))], ["Wallet used", cur(486.5), "Paid from the wallet, not new money"]])
      + table("By method", cols, rows, { total: totalRow }) + table("Refunds", rcols, refunds);
    return frame("payments", `${periodBar()}${filtersBtn("payments")}`, body);
  }

  function wallet() {
    const cols = [["Movement", "t"], ["Count", "n"], ["Amount", "n"]];
    const rows = [["Opening balance", "", dec(2410)], ["Refunds to the wallet", "38", dec(512.4)], ["Unavailable-item credits", "21", dec(188.9)], ["Goodwill (an expense)", "9", dec(164)], ["Spent at checkout", "61", dec(-742.1)], ["Forfeited", "1", dec(-10)]];
    const totalRow = ["Closing balance", "", dec(2523.2)];
    exportDef = { name: "wallet", columns: cols.map((c) => c[0]), rows: [...rows, totalRow].map((r) => r.map(plain)) };
    const ccols = [["Customer", "t"], ["Balance", "n"], ["Last change", "t"]];
    const crows = [0, 3, 5, 7, 9].map((i, k) => [who(i), dec([86.4, 52, 41.5, 30, 22.8][k]), ["29 Nov", "28 Nov", "26 Nov", "21 Nov", "17 Nov"][k]]);
    const body = kpis([["Owed to customers", cur(2523.2), "The sum of positive balances"], ["Credits", cur(865.3)], ["Spent", cur(742.1)], ["Goodwill", cur(164), "An expense, not a discount"]])
      + table("Movements", cols, rows, { total: totalRow }) + table("Customers with a balance", ccols, crows);
    return frame("wallet", periodBar(), body);
  }

  function gst() {
    const cols = [["Rate", "t"], ["Invoices", "n"], ["Taxable value", "n"], ["GST", "n"]];
    const rows = [["9% on items", int(1271), dec(43893.12), dec(3950.38)], ["9% on delivery fees", int(642), dec(1691.38), dec(152.22)], ["9% on express charges", int(168), dec(578.06), dec(52.03)], ["Returns", "13", dec(-195.41), dec(-17.59)]];
    const totalRow = ["Total", "", dec(45967.15), dec(4137.04)];
    exportDef = { name: "gst-summary-draft", columns: cols.map((c) => c[0]), rows: [...rows, totalRow].map((r) => r.map(plain)) };
    const body = `<div class="r35-draft">Draft — check with your accountant.</div>${table("By rate", cols, rows, { total: totalRow })}`;
    return frame("gst", periodBar(), body);
  }

  function orders() {
    const cols = [["Reason", "t"], ["Before confirmation", "n"], ["After confirmation", "n"], ["Value", "n"]];
    const rows = [["Payment not completed", "31", "", dec(1180.4)], ["Customer changed their mind", "9", "3", dec(402.6)], ["Item unavailable", "", "5", dec(214.9)], ["Shop cancelled", "", "2", dec(96)], ["Delivery failed", "", "2", dec(71.3)]];
    const totalRow = ["Total", "40", "12", dec(1965.2)];
    exportDef = { name: "orders-cancellations-returns", columns: cols.map((c) => c[0]), rows: [...rows, totalRow].map((r) => r.map(plain)) };
    const rc = [["Reason", "t"], ["Returns", "n"], ["Refund", "n"], ["Replacement", "n"], ["Amount", "n"]];
    const rr = [["Damaged item", "4", "3", "1", dec(62.4)], ["Wrong item", "3", "1", "2", dec(41.9)], ["Quality", "2", "2", "", dec(28.5)]];
    const body = kpis([["Placed", "1,342", "Every order created"], ["Completed", "1,268", "Delivered or picked up"], ["Cancelled", "52"], ["Returned", "9"]])
      + table("Cancellations", cols, rows, { total: totalRow }) + table("Returns completed", rc, rr);
    return frame("orders", `${periodBar()}${filtersBtn("orders")}`, body);
  }

  function ridersReport() {
    const rs = riders();
    const cols = [["Rider", "t"], ["Store", "t"], ["Delivered", "n"], ["Trips", "n"], ["Orders per trip", "n"], ["Online hours", "n"], ["Orders per hour", "n"], ["On time", "n"], ["Failed", "n"], ["Rating", "n"], ["Cash short", "n"]];
    const rows = rs.map((r, i) => {
      seed(31 * (i + 3));
      const del = 380 + Math.round(rand() * 120), trips = Math.round(del / (2.1 + rand())), hrs = 150 + Math.round(rand() * 40);
      return [`<b>${esc(r.name)}</b>`, esc(shortName(findBranch(r.branchId))), int(del), int(trips), (del / trips).toFixed(1), int(hrs), (del / hrs).toFixed(1), `${88 + Math.round(rand() * 10)}%`, String(Math.round(rand() * 4)), (4.4 + rand() * 0.5).toFixed(1), i === 0 ? cur(12) : i === 1 ? cur(32) : "–"];
    });
    exportDef = { name: "rider-performance", columns: cols.map((c) => c[0]), rows: rows.map((r) => r.map(plain)) };
    const fc = [["Date", "t"], ["Order", "t"], ["Rider", "t"], ["Reason", "t"]];
    const fr = [["29 Nov", '<span class="mono">QK01851</span>', esc((rs[1] || {}).name || ""), "Customer not at home"], ["27 Nov", '<span class="mono">QK01702</span>', esc((rs[0] || {}).name || ""), "Wrong address"], ["24 Nov", '<span class="mono">QK01530</span>', esc((rs[2] || rs[0] || {}).name || ""), "Customer refused cash on delivery"]];
    return frame("riders", `${periodBar()}${filtersBtn("riders")}`, table("", cols, rows) + table("Failed deliveries", fc, fr));
  }

  function deliveryCost() {
    const cols = [["Store", "t"], ["Delivered", "n"], ["Delivery fees", "n"], ["Express charges", "n"], ["Fee waived", "n"], ["Rider earnings", "n"], ["Cost per delivery", "n"], ["Fees − earnings", "n"]];
    const rows = State.branches.map((b, i) => {
      const del = [512, 437, 319][i % 3], fee = [1203.4, 1011.6, 764.2][i % 3], exp = [312, 268, 150][i % 3], earn = [1536, 1311, 957][i % 3];
      return [esc(shortName(b)), int(del), dec(fee), dec(exp), `${[96, 81, 58][i % 3]} orders`, dec(earn), dec(earn / del), dec(r2(fee + exp - earn))];
    });
    exportDef = { name: "delivery-cost", columns: cols.map((c) => c[0]), rows: rows.map((r) => r.map(plain)) };
    return frame("delivery-cost", `${periodBar()}${filtersBtn("delivery-cost")}`, table("By store", cols, rows));
  }

  function stockReport() {
    const ps = products();
    const ss = State.branches;
    const COUNT = ps.length * ss.length;
    const gen = (i) => {
      const p = ps[i % ps.length], b = ss[Math.floor(i / ps.length) % ss.length];
      seed(4099 * (i + 1));
      const on = i % 23 === 7 ? -2 : i % 17 === 3 ? 0 : Math.round(rand() * 60);
      const cost = p.id % 9 === 4 ? null : r2(p.price * 0.72);
      const status = on < 0 ? '<span class="r35-flag short">Negative</span>' : on === 0 ? '<span class="r35-flag short">Out</span>' : on <= 5 ? '<span class="r35-flag draft">Low</span>' : '<span class="r35-flag ok">In stock</span>';
      return [esc(p.name), esc(shortName(b)), int(on), int(Math.max(0, on - (i % 4))), cost == null ? "–" : dec(cost), cost == null ? "–" : dec(r2(Math.max(0, on) * cost)), "5", status];
    };
    const cols = [["Product", "t"], ["Store", "t"], ["On hand", "n"], ["Available", "n"], ["Cost price", "n"], ["Value", "n"], ["Reorder level", "n"], ["Status", "t"]];
    exportDef = { name: "stock-on-hand", columns: cols.map((c) => c[0]), rows: allRows(COUNT, gen) };
    const noCost = ps.filter((p) => p.id % 9 === 4).length;
    const filters = `<label class="r35-asof">As of <input type="date" class="input" value="2026-11-30" max="2026-11-30" data-action="r35-noop"></label>${filtersBtn("stock")}`;
    const body = kpis([["Value at cost", cur(12843.6)], ["Products", int(COUNT)], ["Out or negative", "9"], ["No cost price", String(noCost * ss.length), "Their value shows –"]])
      + table("", cols, pageRows(COUNT, gen), { pager: pager(COUNT) });
    return frame("stock", filters, body);
  }

  function stockMovements() {
    const ps = products();
    const COUNT = 3912;
    const TYPES = [["Sale", -1], ["Sale", -1], ["Sale", -1], ["Receipt", 1], ["Transfer in", 1], ["Transfer out", -1], ["Damaged", -1], ["Stock take", 1]];
    const gen = (i) => {
      seed(6151 * (i + 1));
      const p = ps[i % ps.length] || { name: "Product" };
      const [t, s] = TYPES[i % TYPES.length];
      const q = s * (1 + Math.round(rand() * (t === "Receipt" ? 40 : 4)));
      const ref = t === "Sale" ? `<span class="mono">QK0${3300 - i}</span>` : t.startsWith("Transfer") ? `<span class="mono">TR-${400 - (i % 300)}</span>` : t === "Receipt" ? "Fresh Harvest Pte Ltd" : "Stock count";
      return [`${Math.max(1, 30 - Math.floor(i / 130))} Nov`, esc(p.name), storeAt(i), t, `${q > 0 ? "+" : "−"}${Math.abs(q)}`, int(Math.round(rand() * 60)), t === "Sale" ? "Order" : NAMES[i % NAMES.length][0], ref];
    };
    const cols = [["Date", "t"], ["Product", "t"], ["Store", "t"], ["Type", "t"], ["Quantity", "n"], ["Balance after", "n"], ["By", "t"], ["Reference", "t"]];
    exportDef = { name: "stock-movements", columns: cols.map((c) => c[0]), rows: allRows(COUNT, gen) };
    const body = kpis([["Movements", int(COUNT)], ["Received", "+4,218 units"], ["Sold", "−3,906 units"], ["Written off", "−64 units"]])
      + table("", cols, pageRows(COUNT, gen), { pager: pager(COUNT) });
    return frame("stock-movements", `${periodBar()}${filtersBtn("stock-movements")}`, body);
  }

  function purchases() {
    const cols = [["Supplier", "t"], ["Receipts", "n"], ["Units", "n"], ["Value", "n"]];
    const rows = [["Fresh Harvest Pte Ltd", "18", "2,140", dec(6841.2)], ["Sunrise Dairy", "12", "1,380", dec(3912.6)], ["Golden Grains Trading", "6", "520", dec(2418)], ["Pacific Beverages", "5", "610", dec(1504.5)]];
    const totalRow = ["Total", "41", "4,650", dec(14676.3)];
    exportDef = { name: "purchases-by-supplier", columns: cols.map((c) => c[0]), rows: [...rows, totalRow].map((r) => r.map(plain)) };
    const ps = products();
    const pc = [["Product", "t"], ["Supplier", "t"], ["First cost", "n"], ["Last cost", "n"], ["Change", "n"]];
    const pr = [0, 1, 2, 3, 4].map((k) => {
      const p = ps[k] || { name: "Product", price: 5 };
      const first = r2(p.price * 0.7), last = r2(first * [1.06, 1, 0.97, 1.12, 1.03][k]);
      const ch = ((last / first - 1) * 100).toFixed(1);
      return [esc(p.name), rows[k % 4][0], dec(first), dec(last), `${Number(ch) > 0 ? "+" : Number(ch) < 0 ? "−" : ""}${Math.abs(Number(ch)).toFixed(1)}%`];
    });
    return frame("purchases", `${periodBar()}${filtersBtn("purchases")}`, table("By supplier", cols, rows, { total: totalRow }) + table("Price history", pc, pr));
  }

  function customers() {
    const [a, b, c] = UI.r35.steps;
    const cols = [["Stopped ordering", "t"], ["Customers", "n"], ["Their net sales so far", "n"]];
    const rows = [[`${a} – ${b - 1} days`, "118", dec(9412.6)], [`${b} – ${c - 1} days`, "64", dec(5208.3)], [`${c} days or more`, "32", dec(2104.9)]];
    exportDef = { name: "customers", columns: cols.map((x) => x[0]), rows: rows.map((r) => r.map(plain)) };
    const tc = [["Customer", "t"], ["Orders", "n"], ["Net sales", "n"], ["Average order", "n"], ["Last order", "t"], ["Wallet", "n"]];
    const tr = [2, 4, 6, 8, 1].map((i, k) => [who(i), String([42, 37, 31, 28, 25][k]), dec([1846.2, 1520.4, 1288, 1102.7, 980.5][k]), dec([43.96, 41.09, 41.55, 39.38, 39.22][k]), ["29 Nov", "28 Nov", "29 Nov", "25 Nov", "27 Nov"][k], dec([12, 0, 4.5, 0, 0][k])]);
    const steps = `<span class="r35-steps">Stopped ordering after ${UI.r35.steps.map((v, i) => `<input type="number" class="input" min="1" value="${v}" aria-label="Step ${i + 1}, days" data-action="r35-step" data-i="${i}">`).join("")} days</span>`;
    const body = kpis([["New customers", "214", "First order in the period"], ["Returning", "612"], ["Repeat rate", "38%", "Two or more orders"], ["From new customers", cur(9412), `Returning: ${cur(38773)}`]])
      + table("Stopped ordering", cols, rows) + table("Top customers", tc, tr);
    return frame("customers", `${periodBar()}${steps}`, body);
  }

  function discounts() {
    const cols = [["Coupon", "t"], ["Used", "n"], ["Customers", "n"], ["Discount", "n"], ["Net sales with it", "n"], ["Average order", "n"], ["New customers", "n"]];
    const rows = [['<span class="mono">WELCOME10</span>', "212", "212", dec(-596.4), dec(7024.8), dec(33.14), "212"], ['<span class="mono">WEEKEND5</span>', "148", "121", dec(-421), dec(6810.2), dec(46.01), "18"], ['<span class="mono">FREESHIP</span>', "96", "90", dec(-175.6), dec(3512.4), dec(36.59), "11"]];
    exportDef = { name: "coupons-discounts-combos", columns: cols.map((c) => c[0]), rows: rows.map((r) => r.map(plain)) };
    const cc = [["Combo or offer", "t"], ["Sold", "n"], ["Saving given", "n"]];
    const cr = [["Breakfast bundle", "164", dec(-328)], ["Fruit box", "92", dec(-184)], ["Buy 1 get 1: Greek yoghurt", "211 free", dec(-422)]];
    const body = kpis([["Buy 1 get 1", cur(823.8)], ["Combos", cur(611)], ["Coupons", cur(1193)], ["Free delivery", "96 orders"]])
      + table("Coupons", cols, rows) + table("Combos and buy 1 get 1", cc, cr);
    return frame("discounts", `${periodBar()}${filtersBtn("discounts")}`, body);
  }

  const VIEWS = {
    "sales-summary": salesSummary, "day-end": dayEnd, "cod-cash": codCash, "sales-register": salesRegister, payments, wallet, gst,
    orders, riders: ridersReport, "delivery-cost": deliveryCost, stock: stockReport, "stock-movements": stockMovements, purchases, customers, discounts,
  };
  window.adminReports = () => {
    const k = UI.r35.report;
    if (k === "wallet" && !seesEveryStore()) UI.r35.report = null;
    return UI.r35.report && VIEWS[UI.r35.report] ? VIEWS[UI.r35.report]() : home();
  };

  // the same rules the API applies (D167): an end on or after the start, at most 366 days, nothing after today
  function setDates(from, to, el) {
    const problem = !from || !to ? "Pick both dates" : to < from ? "The end date can’t be before the start date" : to > TODAY ? "A report can’t include days after today" : dayCount(from, to) > 366 ? "At most 366 days at a time" : "";
    if (problem) { showToast(problem, "danger"); render(); return; }
    UI.r35.from = from; UI.r35.to = to; UI.r35.page = 1;
    render();
  }

  Object.assign(Actions, {
    "r35-open"(el) {
      const k = el.dataset.report;
      Object.assign(UI.r35, { report: k, page: 1, day: 0, preset: k === "cod-cash" ? "custom" : "month" }, k === "cod-cash" ? { from: "2026-11-28", to: "2026-11-29" } : { from: "2026-11-01", to: "2026-11-30" });
      render();
      window.scrollTo(0, 0);
    },
    "r35-home"() { UI.r35.report = null; render(); },
    "r35-preset"(el) { UI.r35.preset = el.dataset.v; UI.r35.page = 1; render(); },
    "r35-preset-sel"(el) { UI.r35.preset = el.value; UI.r35.page = 1; render(); },
    "r35-from"(el) { setDates(el.value, UI.r35.to, el); },
    "r35-to"(el) { setDates(UI.r35.from, el.value, el); },
    "r35-group"(el) { UI.r35.group = el.dataset.v; render(); },
    "r35-page"(el) { UI.r35.page = Math.max(1, UI.r35.page + Number(el.dataset.v)); render(); },
    "r35-per"(el) { UI.r35.per = Number(el.value) || 20; UI.r35.page = 1; render(); },
    "r35-day"(el) { UI.r35.day = Math.max(0, Math.min(3, UI.r35.day + Number(el.dataset.v))); render(); },
    "r35-store"(el) { UI.r35.store = Number(el.dataset.v); render(); },
    "r35-only"(el) { UI.r35.onlyDiff = el.checked; render(); },
    "r35-step"(el) {
      const i = Number(el.dataset.i);
      const next = [...UI.r35.steps];
      next[i] = Math.max(1, Math.round(Number(el.value) || 0));
      if (!(next[0] < next[1] && next[1] < next[2])) { showToast("Each step must be more days than the one before", "danger"); render(); return; }
      UI.r35.steps = next;
      render();
    },
    "r35-filters"(el) { const d = DEF[el.dataset.key]; showToast(`Prototype: ${d.title} filters by ${d.filters}.`); },
    "r35-order"() { showToast("Prototype: opens the order"); },
    "r35-noop"() {},
    "r35-save-fy"() {
      const el = document.querySelector('select[name="r35Fy"]');
      State.fyStartMonth = Number(el && el.value) || 4;
      persist("fyStartMonth");
      showToast(`Saved — the financial year starts in ${MONTHS[State.fyStartMonth - 1]}`);
      render();
    },
  });

  /* ---------------- G. Business Settings ▸ Company profile: Financial year ---------------- */
  const prevBusiness = window.adminBusinessSettings;
  window.adminBusinessSettings = () => {
    const html = prevBusiness();
    if ((UI.businessSettingsTab || "company") !== "company") return html;
    const editable = canEdit(me(), "tax");
    const card = `
      <div class="summary-card">
        <div class="summary-card-title">Financial year</div>
        <label class="field"><span class="field-label">Starts in</span>
          <select class="input" name="r35Fy" ${editable ? "" : "disabled"}>${MONTHS.map((m, i) => `<option value="${i + 1}" ${State.fyStartMonth === i + 1 ? "selected" : ""}>${m}</option>`).join("")}</select></label>
        ${editable ? '<button class="btn btn-primary btn-block" data-action="r35-save-fy">Save</button>' : ""}
      </div>`;
    // after the Company Profile card, in the section Round 20 laid out
    const t = document.createElement("template");
    t.innerHTML = html;
    const box = t.content.querySelector(".bs-cards");
    if (!box) return html;
    box.classList.remove("one");
    box.insertAdjacentHTML("beforeend", card);
    return t.innerHTML;
  };

  const css = document.createElement("style");
  css.textContent = `
  .r35 { display: flex; flex-direction: column; gap: 14px; }
  .r35-card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; }
  .r35-pad { padding: 18px 20px; }
  .r35 h3 { font-size: 15px; font-weight: 800; margin: 0; }
  .r35-muted { color: var(--muted); font-size: 13px; font-weight: 500; }
  .r35 .neg, .r35 td.neg { color: var(--danger-ink); }
  .r35 .mono { font-variant-numeric: tabular-nums; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .95em; }
  .r35 .btn svg, .r35 .link-btn svg { width: 16px; height: 16px; }
  /* A. home */
  .r35-search { display: inline-flex; align-items: center; gap: 8px; height: 40px; width: 300px; max-width: 100%; padding: 0 14px; background: var(--card); border: 1px solid var(--line); border-radius: var(--r-pill); }
  .r35-top-search { margin-left: auto; height: 38px; width: 280px; }
  .r35-search svg { width: 16px; height: 16px; color: var(--muted); flex: none; }
  .r35-search input { border: 0; outline: 0; background: transparent; font: inherit; font-size: 14.5px; width: 100%; color: var(--ink); }
  .r35-hero { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 28px; padding: 18px 22px; }
  .r35-hero-l { flex: 1 1 180px; font-weight: 800; font-size: 15px; }
  .r35-hero-figs { flex: 999 1 520px; display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 14px; }
  .r35-hero-figs .l, .r35-kpi .l { font-size: 12.5px; font-weight: 700; color: var(--muted); }
  .r35-hero-figs .v { font-size: 22px; font-weight: 800; margin-top: 2px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .r35-hero-figs .n, .r35-kpi .n { font-size: 12.5px; color: var(--muted); margin-top: 2px; }
  .r35-hero-btn { display: inline-flex; align-items: center; gap: 6px; }
  .r35-groups { display: flex; flex-wrap: wrap; gap: 12px; }
  .r35-gp { flex: 1 1 300px; padding: 14px 12px 8px; }
  .r35-gp h3 { color: var(--muted); font-size: 13.5px; margin: 0 8px 6px; }
  .r35-rl { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px; border: 0; border-radius: 10px; background: none; text-align: left; font: inherit; font-size: 14.5px; font-weight: 700; color: var(--ink); cursor: pointer; }
  .r35-rl:hover { background: var(--bg); }
  .r35-rl:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
  .r35-rl-t { display: inline-flex; align-items: center; gap: 8px; flex: 1; }
  .r35-ico { flex: none; width: 34px; height: 34px; border-radius: 9px; background: var(--tint); color: var(--primary); display: grid; place-items: center; }
  .r35-ico svg { width: 18px; height: 18px; }
  .r35-go { color: var(--muted); display: inline-flex; }
  .r35-go svg { width: 16px; height: 16px; }
  .r35-none { color: var(--muted); margin: 0; }
  /* B. the shared layout */
  .r35-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 10px 16px; }
  .r35-crumb { display: inline-flex; align-items: center; gap: 4px; border: 0; background: none; padding: 0; color: var(--muted); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
  .r35-crumb:hover { color: var(--primary); }
  .r35-crumb svg { width: 14px; height: 14px; }
  .r35-title { margin: 4px 0 0; font-size: 24px; font-weight: 800; display: flex; align-items: center; gap: 10px; }
  .r35-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; padding: 10px 12px; }
  .r35-push { margin-left: auto; }
  .r35-range { font-weight: 800; font-size: 14px; white-space: nowrap; }
  .r35-period-sel { display: none; width: auto; }
  .r35-dates { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
  .r35-dates label { display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 14px; }
  .r35-dates input { width: auto; }
  .r35-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
  .r35-kpi { padding: 14px 16px; }
  .r35-kpi .v { font-size: 24px; font-weight: 800; margin-top: 4px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .r35-kpi.alert .v { color: var(--danger-ink); }
  .r35-scroll { overflow-x: auto; }
  .r35-tb { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  .r35-tb th { text-align: left; font-size: 12px; font-weight: 700; color: var(--muted); padding: 9px 12px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  .r35-tb td { padding: 10px 12px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  .r35-tb th.n, .r35-tb td.n { text-align: right; font-variant-numeric: tabular-nums; }
  .r35-tb th:first-child, .r35-tb td:first-child { padding-left: 20px; }
  .r35-tb th:last-child, .r35-tb td:last-child { padding-right: 20px; }
  .r35-tb tr.total td { font-weight: 800; background: var(--bg); border-bottom: 0; }
  .r35-tb-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 12px; padding: 16px 20px 6px; }
  .r35-foot { padding: 12px 20px 14px; font-size: 13px; color: var(--muted); }
  .r35-pager { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px 12px; padding: 12px 20px; font-size: 13px; color: var(--muted); border-top: 1px solid var(--line); }
  .r35-pager > span:first-child { margin-right: auto; font-weight: 700; color: var(--ink); }
  .r35-per { display: inline-flex; align-items: center; gap: 6px; }
  .r35-per select { width: auto; padding-top: 4px; padding-bottom: 4px; }
  .r35-flag { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: var(--r-pill); font-size: 12px; font-weight: 800; white-space: nowrap; }
  .r35-flag::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
  .r35-flag.short { background: var(--tint-danger); color: var(--danger-ink); }
  .r35-flag.over { background: var(--tint); color: var(--primary); }
  .r35-flag.ok { background: var(--tint-success); color: var(--success-ink); }
  .r35-flag.draft { background: var(--tint-accent); color: var(--ink); }
  .r35-flag.draft::before { background: var(--accent); }
  .r35-draft { background: var(--tint-accent); border-radius: 12px; padding: 10px 14px; font-weight: 700; font-size: 14px; }
  .r35-check { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; cursor: pointer; }
  .r35-check input { width: 18px; height: 18px; accent-color: var(--primary); }
  .r35-asof, .r35-steps { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; }
  .r35-asof input { width: auto; }
  .r35-steps input { width: 68px; text-align: center; }
  /* C. Sales summary */
  .r35-grid2 { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 12px; }
  .r35-st { margin-top: 10px; }
  .r35-st-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 8px 0; border-top: 1px solid var(--line); font-size: 14px; }
  .r35-st-row:first-child { border-top: 0; }
  .r35-st-row .v { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .r35-st-row.minus .v { color: var(--danger-ink); }
  .r35-st-row.key { font-weight: 800; border-top: 1.5px solid var(--ink); }
  .r35-st-row.key .v { font-weight: 800; }
  .r35-chart-card { display: flex; flex-direction: column; }
  .r35-chart { flex: 1; display: grid; grid-template-columns: 62px minmax(0, 1fr); grid-template-rows: minmax(170px, 1fr) auto; column-gap: 8px; margin-top: 12px; }
  .r35-yax { display: flex; flex-direction: column; justify-content: space-between; align-items: flex-end; margin: -7px 0; font-size: 11.5px; line-height: 14px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .r35-plot { position: relative; }
  .r35-grid { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; }
  .r35-grid i { display: block; border-top: 1px solid var(--line); }
  .r35-grid i:last-child { border-top: 1.5px solid var(--muted); }
  .r35-bars { position: absolute; inset: 0; display: flex; align-items: flex-end; gap: 3px; }
  .r35-bar { flex: 1 1 0; display: block; border-radius: 3px 3px 0 0; background: color-mix(in srgb, var(--primary) 35%, white); }
  .r35-bar.we { background: var(--primary); }
  .r35-xlab { grid-column: 2; display: flex; gap: 3px; padding-top: 6px; }
  .r35-xlab span { flex: 1 1 0; text-align: center; font-size: 11.5px; color: var(--muted); white-space: nowrap; }
  .r35-legend { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 8px; font-size: 12.5px; color: var(--muted); }
  .r35-legend span { display: inline-flex; align-items: center; gap: 6px; }
  .r35-legend b { width: 10px; height: 10px; border-radius: 3px; display: inline-block; background: color-mix(in srgb, var(--primary) 35%, white); }
  .r35-legend b.we { background: var(--primary); }
  /* D. Day-end */
  .r35-step { display: inline-flex; align-items: center; gap: 6px; }
  .r35-step b { padding: 0 6px; white-space: nowrap; }
  .r35-round { width: 36px; height: 36px; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 50%; background: var(--card); color: var(--ink); cursor: pointer; }
  .r35-round:disabled { opacity: .4; cursor: default; }
  .r35-round svg { width: 16px; height: 16px; }
  .r35-sheet { overflow: hidden; }
  .r35-blocks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .r35-blk { padding: 16px 20px; border-right: 1px solid var(--line); border-bottom: 1px solid var(--line); display: flex; flex-direction: column; gap: 8px; }
  .r35-blk:nth-child(3n) { border-right: 0; }
  .r35-blk.warn { background: color-mix(in srgb, var(--tint-danger) 45%, white); }
  .r35-blk h3 { color: var(--muted); font-size: 13px; margin-bottom: 2px; }
  .r35-big { font-size: 28px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .r35-mb { margin: -4px 0 4px; }
  .r35-r { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 14px; }
  .r35-r .v { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .r35-r.sum { border-top: 1px solid var(--line); padding-top: 8px; font-weight: 800; }
  .r35-pm { display: grid; gap: 4px; }
  .r35-meter { height: 7px; border-radius: 4px; background: var(--bg); overflow: hidden; }
  .r35-meter i { display: block; height: 100%; background: var(--primary); border-radius: 4px; }
  .r35-open { padding: 14px 20px; }
  .r35-open-row { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) auto; align-items: center; gap: 6px 16px; padding: 10px 0; border-top: 1px solid var(--line); font-size: 14px; }
  .r35-open h3 + .r35-open-row { border-top: 0; }
  .r35-open-row > * { justify-self: start; }
  .r35-open-row > :last-child { justify-self: end; }
  .r35-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: var(--r-pill); background: var(--bg); font-size: 12.5px; font-weight: 700; color: var(--ink); }
  .r35-pill::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--success); }
  .r35-pill.sky { background: var(--tint); color: var(--primary); }
  .r35-pill.sky::before { background: var(--primary); }
  /* narrow screens */
  @media (max-width: 980px) { .r35-grid2, .r35-blocks { grid-template-columns: minmax(0, 1fr); } .r35-blk { border-right: 0; } .r35-push { margin-left: 0; } }
  @media (max-width: 700px) {
    .r35-period { display: none; }
    .r35-period-sel { display: inline-block; }
    .r35-open-row { grid-template-columns: minmax(0, 1fr); }
    .r35-open-row > :last-child { justify-self: start; }
    .r35-search { width: 100%; }
    .r35-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .r35-kpi { padding: 12px; }
    .r35-kpi .v { font-size: 18px; }
    .r35-sm-hide { display: none; }
    .r35-tb th:first-child, .r35-tb td:first-child { padding-left: 14px; }
    .r35-tb th:last-child, .r35-tb td:last-child { padding-right: 14px; }
    .r35-hero-figs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .r35-hero-figs .v { font-size: 18px; }
  }`;
  document.head.appendChild(css);
})();

WHATS_NEW.unshift({ area: "Round 35 — Reports (2026-11-30)", items: [
  ["Reports home", "Yesterday's closing at the top (net sales, paid online, cash short, what is still open, and a button to the Day-end summary), then the 14 reports in five panels: Sales; Money and tax; Orders and delivery; Stock and purchases; Customers and offers. Find a report (in the top bar, beside Viewing) filters as you type; a report's description shows on hover. Wallet balance shows only to staff who see every store."],
  ["One layout for every report", "‹ Reports, the title, Excel / CSV (the report's main table, every row; phones stay masked and every export is logged), the period (Today, Yesterday, This week, This month, Last month, This year, or Custom with From and To dates — at most 366 days, nothing after today; one dropdown on a phone), the store from Viewing at the top, Filters, the totals, then the report. Long lists come 20 rows at a time (50 or 100 to choose); the totals cover the whole period."],
  ["Sales summary", "The money statement — item sales, minus buy 1 get 1, combos, coupons and returns, = net sales, plus delivery and express, = total sales — net sales per day with a scale (weekends darker), and the table by day, week or month. Every amount with cents. A sale counts on its invoice date; a return is taken off on the day it is completed."],
  ["Day-end summary", "One closing sheet per store per day (‹ › to step back a day): sales, money in by method, cash on delivery, refunds, losses, discounts given, and what is still open — a failed refund, cash not handed in, orders not completed."],
  ["Cash on delivery", "Needs checking lists only the riders whose cash was short (or over), worst first, then one line for the rest; then every rider and day, with Only differences. Shortages and overs are never added together. The sample has shortages only."],
  ["The other reports", "Sales register (every invoice; returns as minus rows), Payments and refunds, Wallet balance, GST summary (a draft), Orders, cancellations and returns, Rider performance, Delivery cost, Stock on hand (as of a date; no cost price shows –), Stock movements, Purchases by supplier, Customers (Stopped ordering after 30 / 60 / 90 days, set on the report), Coupons, discounts and combos. Sales register and both stock reports show the page controls."],
  ["Business Settings ▸ Company profile", "Financial year: the month it starts (April for India, January elsewhere). Reports use it for This year. A business day is midnight to midnight and a week starts on Monday — no settings."],
] });
