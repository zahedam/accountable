// Shared sample data and chart helpers for the Accountable mockups.
// Figures are consistent with each other: the open stage totals add up to the
// board totals, and "Won, last 90 days" is the sum of the last three months.

const STAGE_COLORS = {
  New: "#06D6A0",
  Qualified: "#FFC145",
  Proposal: "#F78C6B",
  Negotiation: "#118AB2",
  Won: "#073B4C",
  Lost: "#8FA5AC",
};

const MOCK = {
  today: "Monday 30 November 2026",
  months: ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"],
  monthYears: ["Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026", "Aug 2026", "Sep 2026", "Oct 2026", "Nov 2026"],
  revenueWon: [182400, 156900, 214300, 198700, 241500, 226800, 268900, 251300, 289400, 274600, 312800, 296450],
  dealsWon: [6, 5, 7, 6, 8, 7, 9, 8, 9, 8, 10, 9],
  dealsLost: [3, 4, 2, 4, 3, 3, 4, 2, 3, 4, 3, 2],
  openStages: [
    { stage: "New", count: 18, value: 412500, probability: 10 },
    { stage: "Qualified", count: 14, value: 538000, probability: 25 },
    { stage: "Proposal", count: 11, value: 624300, probability: 50 },
    { stage: "Negotiation", count: 7, value: 481200, probability: 75 },
  ],
  wonRecent: { count: 27, value: 883850 },
  lostRecent: { count: 9, value: 214600 },
  followUps: [
    { group: "Overdue", date: "24 Nov", type: "call", text: "Call back about renewal terms", link: "Northwind Logistics - renewal 2027" },
    { group: "Overdue", date: "26 Nov", type: "email", text: "Send revised pricing for 80 seats", link: "Priya Nair" },
    { group: "Overdue", date: "27 Nov", type: "note", text: "Check legal has the MSA redlines", link: "Halcyon Health - EHR integration" },
    { group: "Today", date: "30 Nov", type: "call", text: "Discovery call with ops lead", link: "Tom Okafor" },
    { group: "Today", date: "30 Nov", type: "email", text: "Share case study and references", link: "Brightline Retail - POS rollout" },
    { group: "Upcoming", date: "2 Dec", type: "call", text: "Demo for the finance team", link: "Ledgerwise - AP automation" },
    { group: "Upcoming", date: "3 Dec", type: "email", text: "Follow up on security questionnaire", link: "Marta Silva" },
    { group: "Upcoming", date: "4 Dec", type: "note", text: "Prepare proposal for phase two", link: "Cobalt Manufacturing - MES phase 2" },
    { group: "Upcoming", date: "7 Dec", type: "call", text: "Quarterly check-in", link: "Harbor & Pine Hotels" },
  ],
  activity: [
    { type: "stage", text: "Moved from Proposal to Negotiation", link: "Halcyon Health - EHR integration", time: "Today, 10:42" },
    { type: "call", text: "Agreed a pilot for two warehouses", link: "Northwind Logistics - renewal 2027", time: "Today, 09:15" },
    { type: "stage", text: "Moved from Negotiation to Won", link: "Fieldstone Schools - LMS licences", time: "Yesterday, 16:30" },
    { type: "email", text: "Sent proposal and timeline", link: "Cobalt Manufacturing - MES phase 2", time: "Yesterday, 11:02" },
    { type: "note", text: "Budget confirmed for Q1, needs CFO sign-off", link: "Marta Silva", time: "27 Nov, 14:20" },
    { type: "stage", text: "Moved from New to Qualified", link: "Ledgerwise - AP automation", time: "27 Nov, 10:05" },
    { type: "call", text: "Intro call, interested in 50 seats", link: "Tom Okafor", time: "26 Nov, 15:45" },
  ],
  pipeline: {
    New: [
      { name: "Ledgerwise - payroll add-on", org: "Ledgerwise", value: 18500, probability: 10, close: "15 Feb 2027" },
      { name: "Kestrel Foods - 40 seat licence", org: "Kestrel Foods", value: 32000, probability: 10, close: "28 Feb 2027" },
      { name: "Orbit Freight - tracking API", org: "Orbit Freight", value: 46000, probability: 10, close: "12 Mar 2027" },
      { name: "Aster Clinics - scheduling", org: "Aster Clinics", value: 12800, probability: 10, close: "20 Mar 2027" },
    ],
    Qualified: [
      { name: "Ledgerwise - AP automation", org: "Ledgerwise", value: 64000, probability: 25, close: "31 Jan 2027" },
      { name: "Harbor & Pine - guest wifi", org: "Harbor & Pine Hotels", value: 27500, probability: 25, close: "14 Feb 2027" },
      { name: "Juniper Bank - KYC review", org: "Juniper Bank", value: 98000, probability: 30, close: "20 Nov 2026", late: true },
      { name: "Quill Press - CMS migration", org: "Quill Press", value: 41000, probability: 25, close: "5 Mar 2027" },
    ],
    Proposal: [
      { name: "Cobalt Manufacturing - MES phase 2", org: "Cobalt Manufacturing", value: 145000, probability: 50, close: "18 Dec 2026" },
      { name: "Brightline Retail - POS rollout", org: "Brightline Retail", value: 88000, probability: 50, close: "22 Nov 2026", late: true },
      { name: "Vela Analytics - data platform", org: "Vela Analytics", value: 72500, probability: 50, close: "29 Jan 2027" },
    ],
    Negotiation: [
      { name: "Halcyon Health - EHR integration", org: "Halcyon Health", value: 210000, probability: 75, close: "15 Dec 2026" },
      { name: "Northwind Logistics - renewal 2027", org: "Northwind Logistics", value: 96000, probability: 75, close: "20 Dec 2026" },
      { name: "Summit Credit Union - portal", org: "Summit Credit Union", value: 58000, probability: 80, close: "26 Nov 2026", late: true },
    ],
    Won: [
      { name: "Fieldstone Schools - LMS licences", org: "Fieldstone Schools", value: 54000, probability: 100, close: "29 Nov 2026" },
      { name: "Meridian Tools - ERP connector", org: "Meridian Tools", value: 128000, probability: 100, close: "21 Nov 2026" },
      { name: "Coastal Dental - 12 seat licence", org: "Coastal Dental", value: 9600, probability: 100, close: "12 Nov 2026" },
    ],
    Lost: [
      { name: "Pioneer Hotels - booking engine", org: "Pioneer Hotels", value: 76000, probability: 0, close: "18 Nov 2026" },
      { name: "Granite Supply - EDI setup", org: "Granite Supply", value: 22400, probability: 0, close: "4 Nov 2026" },
    ],
  },
};

MOCK.openValue = MOCK.openStages.reduce((sum, s) => sum + s.value, 0);
MOCK.openExpected = MOCK.openStages.reduce((sum, s) => sum + (s.value * s.probability) / 100, 0);
MOCK.openCount = MOCK.openStages.reduce((sum, s) => sum + s.count, 0);

const STAGE_TOTALS = {
  New: { count: 18, value: 412500 },
  Qualified: { count: 14, value: 538000 },
  Proposal: { count: 11, value: 624300 },
  Negotiation: { count: 7, value: 481200 },
  Won: { count: 27, value: 883850 },
  Lost: { count: 9, value: 214600 },
};
const STAGE_PROBABILITY = { New: 10, Qualified: 25, Proposal: 50, Negotiation: 75, Won: 100, Lost: 0 };

// Card title: the part of the deal name after the organization, capitalised.
function dealTitle(deal) {
  const title = deal.name.split(" - ")[1] || deal.name;
  return title.charAt(0).toUpperCase() + title.slice(1);
}

function formatMoney(amount) {
  return "$" + Math.round(amount).toLocaleString("en-US");
}

function formatMoneyShort(amount) {
  if (amount >= 1000000) return "$" + (amount / 1000000).toFixed(amount % 1000000 === 0 ? 0 : 1) + "M";
  if (amount >= 1000) return "$" + Math.round(amount / 1000) + "k";
  return "$" + amount;
}

function niceScale(maxValue, maxTicks, integerSteps = false) {
  const rough = maxValue / maxTicks;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = (integerSteps ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10]).map((m) => m * magnitude).find((s) => s >= rough);
  return { step, max: Math.ceil(maxValue / step) * step };
}

// ---------- tooltip ----------

let tooltipElement = null;

function ensureTooltip() {
  if (tooltipElement) return tooltipElement;
  tooltipElement = document.createElement("div");
  tooltipElement.className = "chart-tooltip";
  Object.assign(tooltipElement.style, {
    position: "fixed",
    pointerEvents: "none",
    background: "#FFFFFF",
    color: "#073B4C",
    borderRadius: "10px",
    padding: "8px 12px",
    font: "13px 'Instrument Sans', sans-serif",
    boxShadow: "0 6px 24px rgba(7,59,76,.16)",
    display: "none",
    zIndex: 50,
    whiteSpace: "nowrap",
  });
  document.body.appendChild(tooltipElement);
  return tooltipElement;
}

function attachHover(svgHost) {
  const tip = ensureTooltip();
  svgHost.addEventListener("mousemove", (event) => {
    const target = event.target.closest("[data-tip]");
    const crosshair = svgHost.querySelector(".crosshair");
    if (!target) {
      tip.style.display = "none";
      if (crosshair) crosshair.style.display = "none";
      return;
    }
    tip.innerHTML = target.getAttribute("data-tip");
    tip.style.display = "block";
    tip.style.left = event.clientX + 14 + "px";
    tip.style.top = event.clientY - 10 + "px";
    if (crosshair && target.hasAttribute("data-cx")) {
      const cx = target.getAttribute("data-cx");
      const cy = target.getAttribute("data-cy");
      crosshair.style.display = "block";
      crosshair.querySelector("line").setAttribute("x1", cx);
      crosshair.querySelector("line").setAttribute("x2", cx);
      crosshair.querySelector("circle").setAttribute("cx", cx);
      crosshair.querySelector("circle").setAttribute("cy", cy);
    }
  });
  svgHost.addEventListener("mouseleave", () => {
    tip.style.display = "none";
    const crosshair = svgHost.querySelector(".crosshair");
    if (crosshair) crosshair.style.display = "none";
  });
}

const AXIS_TEXT = "font-family=\"'JetBrains Mono', monospace\" font-size=\"11\" fill=\"#4F6D77\"";

// ---------- line chart: revenue won per month ----------

function renderLineChart(host, options = {}) {
  const values = options.values || MOCK.revenueWon;
  const labels = options.labels || MOCK.months;
  const color = options.color || "#06D6A0";
  const lineColor = options.lineColor || "#05B488";
  const width = host.clientWidth;
  const height = options.height || 260;
  const pad = { left: 52, right: 20, top: 16, bottom: 30 };
  const scale = niceScale(Math.max(...values), 4);
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const x = (i) => pad.left + (plotWidth * i) / (values.length - 1);
  const y = (v) => pad.top + plotHeight - (plotHeight * v) / scale.max;

  let svg = `<svg width="${width}" height="${height}" role="img" aria-label="Revenue won per month">`;
  svg += `<defs><linearGradient id="areaFill-${host.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  for (let tick = 0; tick <= scale.max; tick += scale.step) {
    svg += `<line x1="${pad.left}" x2="${width - pad.right}" y1="${y(tick)}" y2="${y(tick)}" stroke="#E1E8EA" stroke-width="1"/>`;
    svg += `<text x="${pad.left - 10}" y="${y(tick) + 4}" text-anchor="end" ${AXIS_TEXT}>${formatMoneyShort(tick)}</text>`;
  }
  labels.forEach((label, i) => {
    svg += `<text x="${x(i)}" y="${height - 8}" text-anchor="middle" ${AXIS_TEXT}>${label}</text>`;
  });
  const points = values.map((v, i) => `${x(i)},${y(v)}`);
  svg += `<path d="M${points.join(" L")} L${x(values.length - 1)},${y(0)} L${x(0)},${y(0)} Z" fill="url(#areaFill-${host.id})"/>`;
  svg += `<path d="M${points.join(" L")}" fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  const last = values.length - 1;
  svg += `<circle cx="${x(last)}" cy="${y(values[last])}" r="5" fill="${lineColor}" stroke="#FFFFFF" stroke-width="2"/>`;
  svg += `<text x="${x(last) - 10}" y="${y(values[last]) - 12}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="12" font-weight="600" fill="#073B4C">${formatMoney(values[last])}</text>`;
  svg += `<g class="crosshair" style="display:none"><line y1="${pad.top}" y2="${pad.top + plotHeight}" stroke="#4F6D77" stroke-width="1" stroke-dasharray="3 3"/><circle r="5" fill="${lineColor}" stroke="#FFFFFF" stroke-width="2"/></g>`;
  const band = plotWidth / (values.length - 1);
  values.forEach((v, i) => {
    const tip = `<div style="color:#4F6D77;font-size:12px">${MOCK.monthYears[i]}</div><div style="font-family:'JetBrains Mono',monospace;font-weight:600">${formatMoney(v)} won</div>`;
    svg += `<rect x="${x(i) - band / 2}" y="${pad.top}" width="${band}" height="${plotHeight}" fill="transparent" data-tip="${tip.replace(/"/g, "&quot;")}" data-cx="${x(i)}" data-cy="${y(v)}"/>`;
  });
  svg += `</svg>`;
  host.innerHTML = svg;
  attachHover(host);
}

// ---------- grouped bar chart: deals won and lost per month ----------

function renderBarChart(host, options = {}) {
  const won = options.won || MOCK.dealsWon;
  const lost = options.lost || MOCK.dealsLost;
  const labels = options.labels || MOCK.months;
  const wonColor = options.wonColor || "#06D6A0";
  const lostColor = options.lostColor || "#B5C5CA";
  const width = host.clientWidth;
  const height = options.height || 240;
  const pad = { left: 36, right: 12, top: 16, bottom: 30 };
  const scale = niceScale(Math.max(...won, ...lost), 4, true);
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const band = plotWidth / labels.length;
  const barWidth = Math.min(16, band * 0.3);
  const y = (v) => pad.top + plotHeight - (plotHeight * v) / scale.max;

  const roundedBar = (bx, value, fill) => {
    const top = y(value);
    const h = pad.top + plotHeight - top;
    const r = Math.min(4, h);
    return `<path d="M${bx},${top + h} V${top + r} Q${bx},${top} ${bx + r},${top} H${bx + barWidth - r} Q${bx + barWidth},${top} ${bx + barWidth},${top + r} V${top + h} Z" fill="${fill}"/>`;
  };

  let svg = `<svg width="${width}" height="${height}" role="img" aria-label="Deals won and lost per month">`;
  for (let tick = 0; tick <= scale.max; tick += scale.step) {
    svg += `<line x1="${pad.left}" x2="${width - pad.right}" y1="${y(tick)}" y2="${y(tick)}" stroke="#E1E8EA" stroke-width="1"/>`;
    svg += `<text x="${pad.left - 10}" y="${y(tick) + 4}" text-anchor="end" ${AXIS_TEXT}>${tick}</text>`;
  }
  labels.forEach((label, i) => {
    const center = pad.left + band * i + band / 2;
    svg += roundedBar(center - barWidth - 1, won[i], wonColor);
    svg += roundedBar(center + 1, lost[i], lostColor);
    svg += `<text x="${center}" y="${height - 8}" text-anchor="middle" ${AXIS_TEXT}>${label}</text>`;
    const tip = `<div style="color:#4F6D77;font-size:12px">${MOCK.monthYears[i]}</div><div><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${wonColor};margin-right:6px"></span>Won <b style="font-family:'JetBrains Mono',monospace">${won[i]}</b></div><div><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${lostColor};margin-right:6px"></span>Lost <b style="font-family:'JetBrains Mono',monospace">${lost[i]}</b></div>`;
    svg += `<rect x="${pad.left + band * i}" y="${pad.top}" width="${band}" height="${plotHeight}" fill="transparent" data-tip="${tip.replace(/"/g, "&quot;")}"/>`;
  });
  svg += `</svg>`;
  host.innerHTML = svg;
  attachHover(host);
}

// ---------- shared HTML pieces ----------

const ICONS = {
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="8" rx="1"/>',
  deals: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  contacts: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  organizations: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
};

function icon(name, size = 18, stroke = "currentColor") {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

const NAV_ITEMS = [
  ["dashboard", "Dashboard"],
  ["pipeline", "Pipeline"],
  ["deals", "Deals"],
  ["contacts", "Contacts"],
  ["organizations", "Organizations"],
];

function renderNav(host, active, itemClass = "nav-item") {
  host.innerHTML = NAV_ITEMS.map(
    ([key, label]) => `<a class="${itemClass}${key === active ? " active" : ""}" href="#">${icon(key)}<span>${label}</span></a>`
  ).join("");
}
