"use strict";

/* ------------------------------------------------------------------ */
/* وضعیت                                                              */
/* ------------------------------------------------------------------ */

const state = {
  products: [],
  byId: new Map(),
  favorites: [],
  compare: [],
  cart: [],
  maxCompare: 4,
  pending: new Set(),
  festival: { active: false, percent: 0, title: "", ends_at: null, image: null }
};

// qty برای واحد متر = سانتی‌متر (پلهٔ ۱۰) و برای واحد طاقه = تعداد طاقه
let detailState = { id: null, color: "", unit: "meter", qty: 100 };

// افکت قلب: "beat" بعد از افزودن، "break" بعد از حذف
let heartFx = { id: null, mode: null };

const THEME_KEY = "taghino-theme";
const MAX_QTY = 100000;
const CM_STEP = 10;
const money = new Intl.NumberFormat("fa-IR");

const COMPARE_ROWS = [
  { label: "کد محصول", get: (p) => p.code },
  { label: "نوع پارچه", get: (p) => p.product_type },
  { label: "عرض (سانتی‌متر)", get: (p) => p.width },
  { label: "جنس", get: (p) => p.material },
  { label: "کشور", get: (p) => p.country },
  { label: "قیمت طاقه", get: (p) => p.roll_price, money: true },
  { label: "قیمت متر", get: (p) => p.meter_price, money: true },
  { label: "موجودی طاقه", get: (p) => p.roll_stock },
  { label: "موجودی متر", get: (p) => p.meter_stock },
  { label: "رنگ‌ها", get: (p) => (p.colors || []).map((c) => c.name).join("، "), colors: true },
  { label: "توضیحات", get: (p) => p.description }
];

/* ------------------------------------------------------------------ */
/* کمکی‌ها                                                             */
/* ------------------------------------------------------------------ */

async function api(path, method = "GET", body) {
  const options = { method, headers: { accept: "application/json" } };
  if (body !== undefined) {
    options.headers["content-type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || "ارتباط با سرور برقرار نشد.");
  }
  return data;
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child) node.append(child);
  }
  return node;
}

let toastTimer = null;
function toast(message, isError = false) {
  const box = document.getElementById("toast");
  box.textContent = message;
  box.classList.toggle("is-error", isError);
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    box.hidden = true;
  }, 2600);
}

function go(hash) {
  if (location.hash === hash) renderRoute();
  else location.hash = hash;
}

function two(n) {
  return (n < 10 ? "۰" : "") + money.format(n);
}

/* آیکون‌های SVG — مستقل از فونت، همیشه یک شکل ثابت */
const ICONS = {
  heartOutline:
    '<path d="M12 20.3c-.4 0-.8-.1-1.1-.4C7.6 17.1 4 14.1 4 10.4 4 7.9 6 6 8.4 6c1.4 0 2.7.7 3.6 1.8C12.9 6.7 14.2 6 15.6 6 18 6 20 7.9 20 10.4c0 3.7-3.6 6.7-6.9 9.5-.3.3-.7.4-1.1.4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  heartFilled:
    '<path d="M12 20.3c-.4 0-.8-.1-1.1-.4C7.6 17.1 4 14.1 4 10.4 4 7.9 6 6 8.4 6c1.4 0 2.7.7 3.6 1.8C12.9 6.7 14.2 6 15.6 6 18 6 20 7.9 20 10.4c0 3.7-3.6 6.7-6.9 9.5-.3.3-.7.4-1.1.4z" fill="currentColor"/>',
  share:
    '<g class="share-box"><path d="M5.5 13.5v5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></g>' +
    '<g class="share-arrow"><path d="M12 15.5V4.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M8.2 8.3 12 4.5l3.8 3.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></g>',
  compare:
    '<g class="cmp-top"><path d="M4.5 8.5h13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M14 5.5l3.5 3-3.5 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></g>' +
    '<g class="cmp-bottom"><path d="M19.5 15.5h-13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M10 12.5l-3.5 3 3.5 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></g>',
  check:
    '<path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
};

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icon-svg");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = ICONS[name] || "";
  return svg;
}

/* ---------------- تاریخ شمسی ---------------- */

function jalaliToGregorian(jy, jm, jd) {
  let gy = jy > 979 ? 1600 : 621;
  jy -= jy > 979 ? 979 : 0;
  let days =
    365 * jy +
    Math.floor(jy / 33) * 8 +
    Math.floor(((jy % 33) + 3) / 4) +
    78 +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  gy += 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const monthDays = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 1;
  for (; gm <= 12 && gd > monthDays[gm]; gm++) gd -= monthDays[gm];
  return { gy, gm, gd };
}

function gregorianToJalali(gy, gm, gd) {
  const gDays = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  gy -= gy <= 1600 ? 621 : 1600;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    gDays[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند"
];

function formatJalali(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const { jy, jm, jd } = gregorianToJalali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${money.format(jd)} ${JALALI_MONTHS[jm - 1]} ${money.format(jy)} — ساعت ${money.format(
    hh
  )}:${money.format(mm)}`;
}

function jalaliToDate(jy, jm, jd, hh = 23, mm = 59) {
  const { gy, gm, gd } = jalaliToGregorian(jy, jm, jd);
  return new Date(gy, gm - 1, gd, hh, mm, 0, 0);
}

/* ---------------- قیمت‌گذاری جشنواره ---------------- */

// محصولی که تخفیف اختصاصی خودش را دارد، از جشنوارهٔ سراسری مستثنی است
function ownCampaignActive(product) {
  return (
    Boolean(product.campaign_ends_at) &&
    new Date(product.campaign_ends_at).getTime() > Date.now()
  );
}

function pricing(product) {
  const festival = state.festival || {};
  const applies = Boolean(festival.active) && !ownCampaignActive(product);
  const percent = applies ? Number(festival.percent) || 0 : 0;
  return {
    percent,
    festival: percent > 0,
    meterFinal: Math.round(product.meter_price * (1 - percent / 100)),
    rollFinal: Math.round(product.roll_price * (1 - percent / 100))
  };
}

function priceNode(base, final, onSale) {
  if (!onSale) return el("b", { text: `${money.format(base)} تومان` });
  return el("div", { class: "price-line" }, [
    el("s", { class: "old", text: money.format(base) }),
    el("b", { class: "is-sale", text: `${money.format(final)} تومان` })
  ]);
}

async function loadFestival() {
  try {
    const response = await api("/api/festival");
    state.festival = response.festival;
  } catch {
    /* بی‌صدا */
  }
}

/* فشرده‌سازی تصویر در مرورگر قبل از آپلود */
async function compressImage(file, maxWidth = 1400, quality = 0.82) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  let q = quality;
  let dataUrl = canvas.toDataURL("image/jpeg", q);
  while (dataUrl.length > 1800000 && q > 0.4) {
    q -= 0.1;
    dataUrl = canvas.toDataURL("image/jpeg", q);
  }
  return dataUrl;
}

/* شمارش معکوس جشنواره — هر ثانیه به‌روز می‌شود */
let countdownTimer = null;
function startCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  const tick = () => {
    const nodes = document.querySelectorAll("[data-countdown]");
    if (!nodes.length) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      return;
    }
    for (const node of nodes) {
      const end = new Date(node.dataset.countdown).getTime();
      const diff = end - Date.now();
      if (!Number.isFinite(end) || diff <= 0) {
        node.textContent = "پایان یافت";
        continue;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      node.textContent = `${two(h)}:${two(m)}:${two(s)}`;
    }
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

/* لینک قابل کپی برای اشتراک‌گذاری محصول */
async function shareProduct(product) {
  const url = `${location.origin}${location.pathname}#/product/${encodeURIComponent(product.id)}`;
  try {
    await navigator.clipboard.writeText(url);
    toast("لینک محصول کپی شد — می‌توانید برای هر کس بفرستید.");
  } catch {
    window.prompt("لینک محصول را کپی کنید:", url);
  }
}

function unitLabel(unit) {
  return unit === "roll" ? "طاقه" : "متر";
}

// مقدار پیش‌فرض هر واحد: ۱ متر (۱۰۰ سانتی) یا ۱ طاقه
function defaultQty(unit) {
  return unit === "meter" ? 100 : 1;
}

const FIELD_LABELS = {
  country: "کشور",
  material: "جنس",
  product_type: "نوع پارچه",
  width: "عرض"
};

// چیپ قابل کلیک: می‌برد به فهرست محصولاتی که همین مشخصه را دارند
function chip(label, field, value) {
  return el("button", {
    class: "chip is-link",
    type: "button",
    text: label,
    title: `نمایش همهٔ محصولات با ${FIELD_LABELS[field] || field}: ${value}`,
    onclick: () => go(`#/list/${field}/${encodeURIComponent(String(value))}`)
  });
}

/* طول را همیشه به سانتی‌متر می‌گیریم و خوانا نشان می‌دهیم */
function formatLength(cm) {
  const total = Math.max(0, Math.round(cm));
  const meters = Math.floor(total / 100);
  const rest = total % 100;
  if (meters && rest) return `${money.format(meters)} متر و ${money.format(rest)} سانتی`;
  if (meters) return `${money.format(meters)} متر`;
  return `${money.format(rest)} سانتی`;
}

function shade(hex, percent) {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "");
  if (!match) return hex || "#2a2f38";
  const adjust = (value) =>
    Math.max(0, Math.min(255, Math.round(parseInt(value, 16) * (1 + percent / 100))))
      .toString(16)
      .padStart(2, "0");
  return `#${adjust(match[1])}${adjust(match[2])}${adjust(match[3])}`;
}

/* ------------------------------------------------------------------ */
/* تم                                                                 */
/* ------------------------------------------------------------------ */

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.getElementById("themeToggle").textContent = theme === "dark" ? "🌙" : "☀️";
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* حالت خصوصی */
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch {
    saved = null;
  }
  applyTheme(saved === "light" || saved === "dark" ? saved : "dark");
  document.getElementById("themeToggle").addEventListener("click", () => {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });
}

/* ------------------------------------------------------------------ */
/* پارچه و رنگ                                                        */
/* ------------------------------------------------------------------ */

function fabricStyle(product) {
  const codes = (product.colors || []).map((color) => color.code).filter(Boolean);
  const a = codes[0] || "#2a2f38";
  const b = codes[1] || a;
  const c = codes[2] || b;
  return `--fabric: linear-gradient(135deg, ${a} 0%, ${b} 52%, ${c} 100%)`;
}

function colorSwatches(product) {
  const wrap = el("div", { class: "swatches" });
  for (const color of product.colors || []) {
    wrap.append(
      el("span", { class: "swatch" }, [
        el("span", { class: "dot", style: `background:${color.code}` }),
        el("span", { text: color.name })
      ])
    );
  }
  return wrap;
}

/* بافت تولیدشده برای وقتی که هنوز تصویری برای آن رنگ آپلود نشده */
function generatedFabric(color, variant = 0) {
  const base = (color && color.code) || "#2a2f38";
  const dark = shade(base, -22);
  const light = shade(base, 26);
  const patterns = [
    `repeating-linear-gradient(45deg, rgba(255,255,255,.24) 0 2px, transparent 2px 7px)`,
    `repeating-linear-gradient(90deg, rgba(0,0,0,.20) 0 3px, transparent 3px 9px)`,
    `radial-gradient(circle at 32% 28%, rgba(255,255,255,.30), transparent 58%), repeating-linear-gradient(-45deg, rgba(0,0,0,.16) 0 2px, transparent 2px 8px)`
  ];
  return `background-image: ${patterns[variant % patterns.length]}, linear-gradient(135deg, ${light} 0%, ${base} 55%, ${dark} 100%)`;
}

/**
 * گالری رنگ: اگر برای رنگ تصویری آپلود شده باشد (color.images) همان‌ها نمایش
 * داده می‌شوند، در غیر این صورت پیش‌نمایش تولیدشده از کد همان رنگ.
 */
function colorGallery(product, colorName) {
  const colors = product.colors || [];
  const color = colors.find((item) => item.name === colorName) || colors[0] || null;
  const images = (color && Array.isArray(color.images) ? color.images : []).filter(Boolean);

  const items = images.length
    ? images.map((src, index) =>
        el("img", {
          class: "gallery-img",
          src,
          alt: `${product.name} — ${color ? color.name : ""} ${index + 1}`,
          loading: "lazy"
        })
      )
    : [0, 1, 2].map((variant) =>
        el("div", {
          class: "gallery-img is-generated",
          style: generatedFabric(color, variant),
          title: "پیش‌نمایش رنگ — تصویر آپلود نشده"
        })
      );

  return el("div", { class: "gallery-block" }, [
    el("div", { class: "gallery-head" }, [
      el("span", { class: "field-label", text: "تصاویر رنگ" }),
      color
        ? el("span", { class: "gallery-color" }, [
            el("span", { class: "dot", style: `background:${color.code}` }),
            el("span", { text: color.name })
          ])
        : null,
      images.length === 0
        ? el("span", { class: "gallery-note", text: "تصویری برای این رنگ آپلود نشده" })
        : null
    ]),
    el("div", { class: "gallery" }, items)
  ]);
}

/* ------------------------------------------------------------------ */
/* مشخصات کالا                                                        */
/* ------------------------------------------------------------------ */

function productSpecs(product) {
  return [
    ["کد محصول", product.code],
    ["نوع پارچه", product.product_type],
    ["عرض", `${product.width} سانتی‌متر`],
    ["جنس", product.material],
    ["کشور سازنده", product.country],
    ["تعداد رنگ‌ها", money.format((product.colors || []).length)],
    ["رنگ‌ها", (product.colors || []).map((color) => color.name).join("، ")],
    ["توضیحات", product.description],
    // قیمت و موجودی همیشه آخرین کارت‌های نوار مشخصات هستند
    ["قیمت هر متر", `${money.format(product.meter_price)} تومان`],
    ["قیمت هر طاقه", `${money.format(product.roll_price)} تومان`],
    ["موجودی متر", `${money.format(product.meter_stock)} متر`],
    ["موجودی طاقه", `${money.format(product.roll_stock)} طاقه`]
  ];
}

/* نوار افقی مشخصات — با دست قابل کشیدن و اسکرول */
function specStrip(product) {
  return el(
    "div",
    { class: "spec-strip" },
    productSpecs(product).map(([label, value]) =>
      el("div", { class: "spec-card" }, [
        el("span", { class: "spec-label", text: label }),
        el("b", { class: "spec-value", text: String(value) })
      ])
    )
  );
}

/* شیت تمام‌صفحهٔ مشخصات */
function openSpecsSheet(product) {
  closeSpecsSheet();

  const overlay = el("div", { class: "sheet-overlay", id: "specsSheet" }, [
    el("div", { class: "sheet" }, [
      el("div", { class: "sheet-handle" }),
      el("div", { class: "sheet-head" }, [
        el("h3", { text: "مشخصات و بررسی کالا" }),
        el("button", {
          class: "sheet-close",
          type: "button",
          text: "×",
          "aria-label": "بستن",
          onclick: closeSpecsSheet
        })
      ]),
      el("div", { class: "sheet-body" }, [
        el("h4", { text: "مشخصات کلی" }),
        el(
          "div",
          { class: "spec-table" },
          productSpecs(product).map(([label, value]) =>
            el("div", { class: "spec-row" }, [
              el("span", { class: "spec-key", text: label }),
              el("span", { class: "spec-val", text: String(value) })
            ])
          )
        )
      ])
    ])
  ]);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeSpecsSheet();
  });

  document.body.append(overlay);
  requestAnimationFrame(() => overlay.classList.add("is-open"));
}

function closeSpecsSheet() {
  const existing = document.getElementById("specsSheet");
  if (!existing) return;
  existing.classList.remove("is-open");
  setTimeout(() => existing.remove(), 240);
}

/* ------------------------------------------------------------------ */
/* کارت محصول                                                         */
/* ------------------------------------------------------------------ */

function productCard(product, index = 0) {
  const isFavorite = state.favorites.includes(product.id);
  const inCompare = state.compare.includes(product.id);
  const busy = state.pending.has(product.id);
  const deal = pricing(product);
  const open = () => go(`#/product/${encodeURIComponent(product.id)}`);

  return el("article", { class: "card", style: `--i:${index}` }, [
    deal.festival ? el("span", { class: "festival-badge", text: "جشنواره" }) : null,
    el("div", { class: "fabric is-clickable", style: fabricStyle(product), onclick: open }, [
      el("span", { class: "fabric-type", text: product.product_type })
    ]),
    el("div", { class: "card-head" }, [
      el("h3", { class: "is-clickable", text: product.name, onclick: open }),
      el("span", { class: "code", text: product.code })
    ]),
    el("div", { class: "meta" }, [
      chip(`عرض ${product.width}`, "width", product.width),
      chip(product.material, "material", product.material),
      chip(product.country, "country", product.country)
    ]),
    colorSwatches(product),
    el("div", { class: "prices" }, [
      el("div", {}, [
        el("span", { text: "هر متر" }),
        priceNode(product.meter_price, deal.meterFinal, deal.festival)
      ]),
      el("div", {}, [
        el("span", { text: "هر طاقه" }),
        priceNode(product.roll_price, deal.rollFinal, deal.festival)
      ])
    ]),
    el("div", { class: "actions" }, [
      el(
        "button",
        {
          class: `btn${isFavorite ? " is-on" : ""}`,
          type: "button",
          disabled: busy ? "" : null,
          title: "علاقه‌مندی",
          onclick: () => toggleFavorite(product.id)
        },
        [
          el("span", { class: "btn-icon heart" }, [
            icon(isFavorite ? "heartFilled" : "heartOutline")
          ])
        ]
      ),
      el(
        "button",
        {
          class: `btn${inCompare ? " is-on" : ""}`,
          type: "button",
          disabled: busy ? "" : null,
          title: "مقایسه",
          onclick: () => toggleCompare(product.id)
        },
        [el("span", { class: "btn-icon arrows" }, [icon(inCompare ? "check" : "compare")])]
      ),
      el("button", {
        class: "btn primary",
        type: "button",
        text: "خرید",
        onclick: open
      })
    ])
  ]);
}

/* ------------------------------------------------------------------ */
/* صفحهٔ محصول                                                        */
/* ------------------------------------------------------------------ */

function renderProductDetail(id) {
  const host = document.getElementById("productDetail");
  const product = state.byId.get(id);

  if (!product) {
    host.replaceChildren(
      el("p", { class: "empty", text: "این محصول پیدا نشد." }),
      el("p", { class: "center" }, [
        el("a", { class: "btn primary inline", href: "#/", text: "بازگشت به محصولات" })
      ])
    );
    return;
  }

  if (detailState.id !== id) {
    detailState = {
      id,
      color: (product.colors && product.colors[0] && product.colors[0].name) || "",
      unit: "meter",
      qty: defaultQty("meter")
    };
  }

  const isMeter = detailState.unit === "meter";
  const maxQty = isMeter
    ? Math.max(CM_STEP, Math.round(Number(product.meter_stock) * 100))
    : Math.max(1, Number(product.roll_stock) || 1);
  const step = isMeter ? CM_STEP : 1;
  if (detailState.qty > maxQty) detailState.qty = maxQty;
  if (detailState.qty < step) detailState.qty = step;

  const deal = pricing(product);
  const unitBase = isMeter ? product.meter_price : product.roll_price;
  const unitFinal = isMeter ? deal.meterFinal : deal.rollFinal;
  const price = isMeter
    ? (detailState.qty / 100) * unitFinal
    : detailState.qty * unitFinal;
  const basePrice = isMeter
    ? (detailState.qty / 100) * unitBase
    : detailState.qty * unitBase;
  const isFavorite = state.favorites.includes(id);
  const inCompare = state.compare.includes(id);

  const qtyText = isMeter
    ? formatLength(detailState.qty)
    : `${money.format(detailState.qty)} طاقه`;

  const colorOptions = (product.colors || []).map((color) =>
    el(
      "button",
      {
        class: `color-option${detailState.color === color.name ? " is-on" : ""}`,
        type: "button",
        onclick: () => {
          // با تغییر رنگ، مقدار قبلی پاک می‌شود و از مقدار پیش‌فرض شروع می‌کنیم
          detailState.color = color.name;
          detailState.qty = defaultQty(detailState.unit);
          renderProductDetail(id);
        }
      },
      [
        el("span", { class: "dot", style: `background:${color.code}` }),
        el("span", { text: color.name })
      ]
    )
  );

  const unitOption = (unit) =>
    el("button", {
      class: `unit-option${detailState.unit === unit ? " is-on" : ""}`,
      type: "button",
      text: unit === "roll" ? "طاقه" : "متر (سانتی‌متری)",
      onclick: () => {
        // با تغییر واحد هم مقدار از پیش‌فرض همان واحد شروع می‌شود
        detailState.unit = unit;
        detailState.qty = defaultQty(unit);
        renderProductDetail(id);
      }
    });

  const specs = specStrip(product);

  const campaignEnd = product.campaign_ends_at ? new Date(product.campaign_ends_at) : null;
  const hasCampaign = campaignEnd && campaignEnd.getTime() > Date.now();

  host.replaceChildren(
    el("a", { class: "back", href: "#/", text: "→ بازگشت به محصولات" }),
    el("div", { class: "pdp" }, [
      /* تصویر محصول */
      el("div", { class: "pdp-gallery" }, [colorGallery(product, detailState.color)]),

      /* تایمر جشنواره — فقط اگر برای محصول تنظیم شده باشد */
      hasCampaign
        ? el("div", { class: "pdp-campaign" }, [
            el("span", { class: "pdp-campaign-label", text: "پیشنهاد شگفت‌انگیز" }),
            el("span", { class: "pdp-campaign-timer" }, [
              el("span", { class: "timer-icon", text: "⏱" }),
              el("b", { "data-countdown": product.campaign_ends_at, text: "—" })
            ])
          ])
        : null,

      /* قلب علاقه‌مندی + اشتراک‌گذاری + مقایسه */
      el("div", { class: "pdp-tools" }, [
        el(
          "button",
          {
            class:
              `icon-btn heart-btn${isFavorite ? " is-on" : ""}` +
              (heartFx.id === id && heartFx.mode === "beat" ? " is-beating" : "") +
              (heartFx.id === id && heartFx.mode === "break" ? " is-breaking" : ""),
            type: "button",
            title: isFavorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها",
            onclick: () => toggleFavorite(id)
          },
          [
            el("span", { class: "btn-icon heart" }, [
              icon(isFavorite ? "heartFilled" : "heartOutline")
            ])
          ]
        ),
        el(
          "button",
          {
            class: "icon-btn",
            type: "button",
            title: "اشتراک‌گذاری محصول",
            onclick: () => shareProduct(product)
          },
          [el("span", { class: "btn-icon" }, [icon("share")])]
        ),
        el(
          "button",
          {
            class: `icon-btn${inCompare ? " is-on" : ""}`,
            type: "button",
            title: "افزودن به مقایسه",
            onclick: () => toggleCompare(id)
          },
          [el("span", { class: "btn-icon arrows" }, [icon(inCompare ? "check" : "compare")])]
        )
      ]),

      /* مسیر دسته‌بندی */
      el("div", { class: "pdp-crumbs" }, [
        chip(product.product_type, "product_type", product.product_type),
        el("span", { class: "crumb-sep", text: "›" }),
        chip(product.material, "material", product.material),
        el("span", { class: "crumb-sep", text: "›" }),
        chip(product.country, "country", product.country)
      ]),

      el("h1", { class: "pdp-title", text: product.name }),
      el("p", { class: "pdp-desc", text: product.description }),

      el("div", { class: "pdp-chips" }, [
        chip(`عرض ${product.width}`, "width", product.width),
        el("span", { class: "chip", text: `کد ${product.code}` }),
        deal.festival ? el("span", { class: "festival-badge inline", text: "جشنواره" }) : null
      ]),

      /* رنگ */
      el("div", { class: "pdp-section" }, [
        el("div", { class: "pdp-section-head" }, [
          el("span", { class: "field-label", text: "رنگ" }),
          el("b", { text: detailState.color || "—" })
        ]),
        el("div", { class: "color-picker" }, colorOptions)
      ]),

      /* مشخصات */
      el("div", { class: "pdp-section" }, [
        el("div", { class: "pdp-section-head" }, [
          el("h2", { text: "مشخصات کالا" }),
          el("button", {
            class: "link-btn",
            type: "button",
            text: "مشاهده همه ›",
            onclick: () => openSpecsSheet(product)
          })
        ]),
        specs
      ]),

      /* نوار خرید: بالا واحد و تعداد، پایین قیمت و دکمه */
      el("div", { class: "pdp-buybar" }, [
        el("div", { class: "pdp-buy-top" }, [
          el("div", { class: "unit-toggle" }, [unitOption("meter"), unitOption("roll")]),
          el("div", { class: "stepper" }, [
            el("button", {
              type: "button",
              text: "−",
              onclick: () => {
                detailState.qty = Math.max(step, detailState.qty - step);
                renderProductDetail(id);
              }
            }),
            el("span", { class: "qty wide", text: qtyText }),
            el("button", {
              type: "button",
              text: "+",
              onclick: () => {
                detailState.qty = Math.min(maxQty, detailState.qty + step);
                renderProductDetail(id);
              }
            })
          ])
        ]),
        el("div", { class: "pdp-buy-bottom" }, [
          el(
            "button",
            {
              class: "btn primary big",
              type: "button",
              onclick: () =>
                addToCart(
                  id,
                  detailState.unit,
                  isMeter ? detailState.qty / 100 : detailState.qty,
                  detailState.color
                )
            },
            [
              el("span", { class: "btn-icon", text: "🛒" }),
              el("span", { text: "افزودن به سبد خرید" })
            ]
          ),
          el("div", { class: "pdp-price" }, [
            el("span", {
              text: isMeter
                ? `قیمت ${formatLength(detailState.qty)}`
                : `قیمت ${money.format(detailState.qty)} طاقه`
            }),
            deal.festival
              ? el("s", { class: "old", text: `${money.format(Math.round(basePrice))} تومان` })
              : null,
            el("b", { text: `${money.format(Math.round(price))} تومان` })
          ])
        ])
      ])
    ])
  );

  startCountdown();

  // پاک کردن کلاس افکت قلب بعد از پایان تپش (۵ ثانیه) یا ترک خوردن
  if (heartFx.id === id) {
    const mode = heartFx.mode;
    heartFx = { id: null, mode: null };
    setTimeout(
      () => {
        const button = document.querySelector(
          ".pdp-tools .icon-btn.is-beating, .pdp-tools .icon-btn.is-breaking"
        );
        if (button) button.classList.remove("is-beating", "is-breaking");
      },
      mode === "beat" ? 5000 : 750
    );
  }
}

/* ------------------------------------------------------------------ */
/* سبد خرید                                                           */
/* ------------------------------------------------------------------ */

function lineQuantityText(line) {
  if (line.unit === "roll") return `${money.format(line.quantity)} طاقه`;
  return formatLength(Math.round(line.quantity * 100));
}

// قیمت هر قلم سبد با تخفیف فعال (جشنواره یا تخفیف اختصاصی محصول) حساب می‌شود
function linePrice(product, line) {
  const deal = pricing(product);
  const unit = line.unit === "roll" ? deal.rollFinal : deal.meterFinal;
  return line.quantity * unit;
}

function lineBasePrice(product, line) {
  return line.unit === "roll"
    ? line.quantity * product.roll_price
    : line.quantity * product.meter_price;
}

function renderCart() {
  const wrap = document.getElementById("cartWrap");
  const empty = document.getElementById("cartEmpty");
  const clear = document.getElementById("clearCart");
  const lines = state.cart;

  clear.hidden = lines.length === 0;
  empty.hidden = lines.length > 0;
  wrap.hidden = lines.length === 0;

  if (lines.length === 0) {
    wrap.replaceChildren();
    return;
  }

  let total = 0;
  let baseTotal = 0;
  const rows = lines.map((line, index) => {
    const product = state.byId.get(line.productId);
    if (!product) return null;
    const deal = pricing(product);
    const lineTotal = linePrice(product, line);
    const lineBase = lineBasePrice(product, line);
    total += lineTotal;
    baseTotal += lineBase;
    const unitFinal = line.unit === "roll" ? deal.rollFinal : deal.meterFinal;
    const step = line.unit === "meter" ? 0.1 : 1;

    return el("div", { class: "cart-row" }, [
      el("div", { class: "cart-fabric", style: fabricStyle(product) }),
      el("div", { class: "cart-main" }, [
        el("a", {
          class: "cart-name",
          href: `#/product/${encodeURIComponent(product.id)}`,
          text: product.name
        }),
        el("div", { class: "cart-sub" }, [
          el("span", { class: "chip", text: line.color || "بدون رنگ" }),
          el("span", { class: "chip", text: line.unit === "roll" ? "طاقه" : "متری" }),
          el("span", {
            class: `chip${deal.festival ? " is-sale" : ""}`,
            text: `${money.format(unitFinal)} تومان`
          }),
          deal.festival ? el("span", { class: "chip is-sale", text: "جشنواره" }) : null
        ])
      ]),
      el("div", { class: "stepper small" }, [
        el("button", { type: "button", text: "−", onclick: () => bumpQty(index, -step) }),
        el("span", { class: "qty wide", text: lineQuantityText(line) }),
        el("button", { type: "button", text: "+", onclick: () => bumpQty(index, step) })
      ]),
      el("div", { class: "cart-total" }, [
        lineBase > lineTotal
          ? el("s", { class: "old", text: `${money.format(Math.round(lineBase))} تومان` })
          : null,
        el("b", { text: `${money.format(Math.round(lineTotal))} تومان` }),
        el("button", {
          class: "remove",
          type: "button",
          text: "حذف ✕",
          onclick: () => removeLine(index)
        })
      ])
    ]);
  });

  const hasDiscount = baseTotal > total;

  const parts = [];

  if (state.festival && state.festival.active) {
    parts.push(
      el("div", { class: "cart-note" }, [
        el("span", { text: "قیمت‌های این سبد با تخفیف جشنواره محاسبه شده‌اند." }),
        el("b", { text: `${money.format(state.festival.percent)}٪` })
      ])
    );
  }

  parts.push(el("div", { class: "cart-list" }, rows.filter(Boolean)));

  parts.push(
    el("div", { class: "cart-summary" }, [
      el("div", { class: "cart-summary-info" }, [
        el("span", { text: `${money.format(lines.length)} قلم کالا` }),
        hasDiscount
          ? el("span", {
              class: "saving",
              text: `سود شما: ${money.format(Math.round(baseTotal - total))} تومان`
            })
          : null
      ]),
      el("div", { class: "cart-summary-total" }, [
        hasDiscount
          ? el("s", { class: "old", text: `${money.format(Math.round(baseTotal))} تومان` })
          : null,
        el("b", { text: `${money.format(Math.round(total))} تومان` })
      ])
    ])
  );

  wrap.replaceChildren(...parts);
}

async function persistCart(next) {
  try {
    await api("/api/me/cart", "PUT", { items: next });
    state.cart = next;
    renderBadges();
    return true;
  } catch (error) {
    toast(error.message, true);
    return false;
  }
}

async function addToCart(productId, unit, quantity, color) {
  const next = state.cart.map((line) => ({ ...line }));
  const prior = next.find(
    (line) => line.productId === productId && line.unit === unit && line.color === color
  );

  if (prior) prior.quantity = Math.min(MAX_QTY, Math.round((prior.quantity + quantity) * 100) / 100);
  else next.push({ productId, unit, quantity, color });

  if (await persistCart(next)) {
    toast("به سبد خرید اضافه شد.");
    go("#/cart");
  }
}

async function bumpQty(index, delta) {
  const next = state.cart.map((line) => ({ ...line }));
  const line = next[index];
  if (!line) return;

  const min = line.unit === "meter" ? 0.1 : 1;
  const value = Math.round((line.quantity + delta) * 100) / 100;
  if (value < min) return removeLine(index);

  line.quantity = Math.min(MAX_QTY, value);
  if (await persistCart(next)) renderCart();
}

async function removeLine(index) {
  const next = state.cart.filter((_, i) => i !== index);
  if (await persistCart(next)) {
    toast("از سبد خرید حذف شد.");
    renderCart();
  }
}

async function clearCart() {
  try {
    await api("/api/me/cart", "DELETE");
    state.cart = [];
    toast("سبد خرید خالی شد.");
  } catch (error) {
    toast(error.message, true);
  }
  renderBadges();
  renderCart();
}

/* ------------------------------------------------------------------ */
/* رندر عمومی                                                         */
/* ------------------------------------------------------------------ */

function renderProducts() {
  const grid = document.getElementById("productGrid");
  grid.replaceChildren(...state.products.map((product, index) => productCard(product, index)));
}

function renderFavorites() {
  const grid = document.getElementById("favoriteGrid");
  const empty = document.getElementById("favoriteEmpty");
  const items = state.favorites.map((id) => state.byId.get(id)).filter(Boolean);

  grid.replaceChildren(...items.map((product, index) => productCard(product, index)));
  grid.hidden = items.length === 0;
  empty.hidden = items.length > 0;
}

function renderCompare() {
  const wrap = document.getElementById("compareWrap");
  const empty = document.getElementById("compareEmpty");
  const clear = document.getElementById("clearCompare");
  const items = state.compare.map((id) => state.byId.get(id)).filter(Boolean);

  clear.hidden = items.length === 0;
  empty.hidden = items.length > 0;
  wrap.hidden = items.length === 0;

  if (items.length === 0) {
    wrap.replaceChildren();
    return;
  }

  const head = el("tr", {}, [el("th", { text: "ویژگی" })]);
  for (const product of items) {
    head.append(
      el("th", {}, [
        el("div", { text: product.name }),
        el("button", {
          class: "remove",
          type: "button",
          text: "حذف ✕",
          onclick: () => toggleCompare(product.id)
        })
      ])
    );
  }

  const body = el("tbody");
  for (const row of COMPARE_ROWS) {
    const values = items.map((product) => row.get(product));
    const normalized = values.map((value) => String(value ?? ""));
    const differs = new Set(normalized).size > 1;

    const tr = el("tr", {}, [el("th", { text: row.label })]);
    items.forEach((product, index) => {
      const cell = el("td", { class: differs ? "is-diff" : "" });
      if (row.colors) {
        cell.append(colorSwatches(product));
      } else if (row.money) {
        cell.textContent = `${money.format(values[index])} تومان`;
      } else {
        cell.textContent = normalized[index] || "—";
      }
      tr.append(cell);
    });
    body.append(tr);
  }

  wrap.replaceChildren(el("table", {}, [el("thead", {}, [head]), body]));
}

function renderFestivalBanner() {
  const host = document.getElementById("festivalBanner");
  const festival = state.festival;

  if (!festival || !festival.active) {
    host.replaceChildren();
    return;
  }

  host.replaceChildren(
    el("div", { class: "festival-banner" }, [
      festival.image
        ? el("img", {
            class: "festival-img",
            src: festival.image,
            alt: festival.title || "جشنواره"
          })
        : null,
      el("div", { class: "festival-overlay" }, [
        el("span", { class: "festival-chip", text: `${money.format(festival.percent)}٪ تخفیف` }),
        el("h2", { text: festival.title || "جشنواره" }),
        el("div", { class: "festival-timer" }, [
          el("span", { text: "پایان:" }),
          el("b", { "data-countdown": festival.ends_at, text: "—" })
        ])
      ])
    ])
  );
  startCountdown();
}

function renderAdmin() {
  const host = document.getElementById("adminWrap");
  const festival = state.festival || {};
  const base = festival.ends_at ? new Date(festival.ends_at) : new Date(Date.now() + 7 * 86400000);
  const { jy, jm, jd } = gregorianToJalali(
    base.getFullYear(),
    base.getMonth() + 1,
    base.getDate()
  );

  let imageUrl = festival.image || null;

  const preview = el("div", { class: "admin-preview" }, [
    imageUrl
      ? el("img", { src: imageUrl, alt: "بنر جشنواره" })
      : el("span", { text: "تصویری انتخاب نشده" })
  ]);

  const fileInput = el("input", { type: "file", accept: "image/*", class: "admin-file" });
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    try {
      toast("در حال فشرده‌سازی تصویر…");
      const dataUrl = await compressImage(file);
      const result = await api("/api/festival/image", "POST", { dataUrl });
      imageUrl = result.url;
      preview.replaceChildren(el("img", { src: imageUrl, alt: "بنر جشنواره" }));
      toast("تصویر فشرده و آپلود شد.");
    } catch (error) {
      toast(error.message, true);
    }
  });

  const titleInput = el("input", {
    class: "admin-input",
    type: "text",
    maxlength: "120",
    value: festival.title || "جشنواره شب یلدا"
  });
  const percentInput = el("input", {
    class: "admin-input",
    type: "number",
    min: "1",
    max: "90",
    value: String(festival.percent || 20)
  });
  const yearInput = el("input", {
    class: "admin-input",
    type: "number",
    min: "1300",
    max: "1500",
    value: String(jy)
  });
  const monthInput = el(
    "select",
    { class: "admin-input" },
    JALALI_MONTHS.map((name, index) =>
      el("option", {
        value: String(index + 1),
        text: name,
        selected: index + 1 === jm ? "" : null
      })
    )
  );
  const dayInput = el("input", {
    class: "admin-input",
    type: "number",
    min: "1",
    max: "31",
    value: String(jd)
  });
  const hourInput = el("input", {
    class: "admin-input",
    type: "time",
    value: `${String(base.getHours()).padStart(2, "0")}:${String(base.getMinutes()).padStart(
      2,
      "0"
    )}`
  });

  const saveButton = el("button", {
    class: "btn primary big",
    type: "button",
    text: "ذخیره و فعال‌سازی جشنواره"
  });
  saveButton.addEventListener("click", async () => {
    try {
      const [hh, mm] = (hourInput.value || "23:59").split(":").map(Number);
      const endsAt = jalaliToDate(
        Number(yearInput.value),
        Number(monthInput.value),
        Number(dayInput.value),
        hh || 0,
        mm || 0
      );
      const result = await api("/api/festival", "PUT", {
        enabled: true,
        title: titleInput.value.trim() || "جشنواره",
        percent: Number(percentInput.value),
        ends_at: endsAt.toISOString(),
        image: imageUrl
      });
      state.festival = result.festival;
      toast("جشنواره فعال شد.");
      renderAll();
      renderAdmin();
    } catch (error) {
      toast(error.message, true);
    }
  });

  const stopButton = el("button", { class: "btn ghost", type: "button", text: "لغو جشنواره" });
  stopButton.addEventListener("click", async () => {
    try {
      const result = await api("/api/festival", "DELETE");
      state.festival = result.festival;
      toast("جشنواره لغو شد.");
      renderAll();
      renderAdmin();
    } catch (error) {
      toast(error.message, true);
    }
  });

  host.replaceChildren(
    el("a", { class: "back", href: "#/", text: "→ بازگشت به فروشگاه" }),
    el("div", { class: "admin-card" }, [
      el("h1", { text: "تنظیمات جشنواره" }),
      el("p", {
        class: "hint",
        text: "با فعال‌سازی، تخفیف روی همهٔ محصولات اعمال می‌شود — به‌جز محصولاتی که تخفیف اختصاصی خودشان را دارند."
      }),

      el("div", { class: "admin-status" }, [
        el("span", { text: festival.active ? "وضعیت: فعال" : "وضعیت: غیرفعال" }),
        festival.active
          ? el("b", { text: `${money.format(festival.percent)}٪ تا ${formatJalali(festival.ends_at)}` })
          : null
      ]),

      el("div", { class: "admin-field" }, [
        el("span", { class: "field-label", text: "عنوان جشنواره" }),
        titleInput
      ]),
      el("div", { class: "admin-field" }, [
        el("span", { class: "field-label", text: "درصد تخفیف (۱ تا ۹۰)" }),
        percentInput
      ]),
      el("div", { class: "admin-field" }, [
        el("span", { class: "field-label", text: "تاریخ پایان (شمسی) و ساعت" }),
        el("div", { class: "admin-row" }, [dayInput, monthInput, yearInput, hourInput])
      ]),
      el("div", { class: "admin-field" }, [
        el("span", { class: "field-label", text: "بنر جشنواره — خودکار فشرده و فیت می‌شود" }),
        fileInput,
        preview
      ]),
      el("div", { class: "admin-actions" }, [saveButton, stopButton])
    ])
  );
}

function renderBadges() {
  document.getElementById("favBadge").textContent = String(state.favorites.length);
  document.getElementById("cmpBadge").textContent = String(state.compare.length);
  document.getElementById("cartBadge").textContent = String(state.cart.length);
  document.getElementById("statProducts").textContent = String(state.products.length);
  document.getElementById("statFavorites").textContent = String(state.favorites.length);
  document.getElementById("statCart").textContent = String(state.cart.length);
  document.getElementById("heroPill").textContent = `${money.format(state.products.length)} پارچهٔ فعال`;
}

/* ------------------------------------------------------------------ */
/* مسیریابی                                                           */
/* ------------------------------------------------------------------ */

function currentRoute() {
  const raw = location.hash.replace(/^#\/?/, "");
  const parts = raw.split("/").filter(Boolean).map(decodeURIComponent);
  if (parts[0] === "product" && parts[1]) return { view: "product", id: parts[1] };
  if (parts[0] === "list" && parts[1] && parts[2]) {
    return { view: "list", field: parts[1], value: parts[2] };
  }
  if (parts[0] === "admin") return { view: "admin" };
  if (["favorites", "compare", "cart"].includes(parts[0])) return { view: parts[0] };
  return { view: "products" };
}

function renderList(field, value) {
  const host = document.getElementById("listWrap");
  const label = FIELD_LABELS[field] || field;
  const items = state.products.filter((product) => String(product[field] ?? "") === value);

  host.replaceChildren(
    el("a", { class: "back", href: "#/", text: "→ بازگشت به محصولات" }),
    el("div", { class: "section-head row" }, [
      el("div", {}, [
        el("h2", { text: `${label}: ${value}` }),
        el("p", { class: "hint", text: `${money.format(items.length)} محصول با این مشخصه` })
      ]),
      el("a", { class: "btn ghost inline", href: "#/", text: "حذف فیلتر" })
    ]),
    items.length
      ? el(
          "div",
          { class: "grid" },
          items.map((product, index) => productCard(product, index))
        )
      : el("p", { class: "empty", text: "محصولی با این مشخصات پیدا نشد." })
  );
}

function renderRoute() {
  closeSpecsSheet();
  const route = currentRoute();
  const tabView = route.view === "product" || route.view === "list" ? "products" : route.view;

  for (const tab of document.querySelectorAll(".tab")) {
    tab.classList.toggle("is-active", tab.dataset.view === tabView);
  }
  for (const section of document.querySelectorAll(".view")) {
    section.classList.toggle("is-active", section.id === `view-${route.view}`);
  }

  if (route.view === "product") renderProductDetail(route.id);
  if (route.view === "list") renderList(route.field, route.value);
  if (route.view === "cart") renderCart();
  if (route.view === "admin") renderAdmin();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ------------------------------------------------------------------ */
/* کنش‌ها                                                              */
/* ------------------------------------------------------------------ */

async function toggleFavorite(id) {
  if (state.pending.has(id)) return;
  const wasFavorite = state.favorites.includes(id);
  heartFx = { id, mode: wasFavorite ? "break" : "beat" };
  state.pending.add(id);

  try {
    await api(`/api/me/favorites/${encodeURIComponent(id)}`, wasFavorite ? "DELETE" : "POST");
    state.favorites = wasFavorite
      ? state.favorites.filter((item) => item !== id)
      : [id, ...state.favorites];
    toast(wasFavorite ? "از علاقه‌مندی‌ها حذف شد." : "به علاقه‌مندی‌ها اضافه شد.");
  } catch (error) {
    toast(error.message, true);
  } finally {
    state.pending.delete(id);
    renderAll();
    if (currentRoute().view === "product") renderProductDetail(currentRoute().id);
  }
}

async function toggleCompare(id) {
  if (state.pending.has(id)) return;
  const inCompare = state.compare.includes(id);

  if (!inCompare && state.compare.length >= state.maxCompare) {
    toast(`حداکثر ${state.maxCompare} محصول را می‌توانید مقایسه کنید.`, true);
    return;
  }

  state.pending.add(id);

  try {
    const result = await api(`/api/me/compare/${encodeURIComponent(id)}`, inCompare ? "DELETE" : "POST");
    state.compare = result.items.slice();
    toast(inCompare ? "از لیست مقایسه حذف شد." : "به لیست مقایسه اضافه شد.");
  } catch (error) {
    toast(error.message, true);
  } finally {
    state.pending.delete(id);
    renderAll();
    if (currentRoute().view === "product") renderProductDetail(currentRoute().id);
  }
}

async function clearCompare() {
  try {
    await api("/api/me/compare", "DELETE");
    state.compare = [];
    toast("لیست مقایسه پاک شد.");
  } catch (error) {
    toast(error.message, true);
  }
  renderAll();
}

function renderAll() {
  renderFestivalBanner();
  renderProducts();
  renderFavorites();
  renderCompare();
  renderBadges();
}

/* ------------------------------------------------------------------ */
/* راه‌اندازی                                                          */
/* ------------------------------------------------------------------ */

async function init() {
  initTheme();

  for (const tab of document.querySelectorAll(".tab")) {
    tab.addEventListener("click", () => go(`#/${tab.dataset.view}`));
  }
  document.getElementById("clearCompare").addEventListener("click", clearCompare);
  document.getElementById("clearCart").addEventListener("click", clearCart);
  window.addEventListener("hashchange", renderRoute);

  try {
    const [productsResponse, meResponse, cartResponse, festivalResponse] = await Promise.all([
      api("/api/products"),
      api("/api/me"),
      api("/api/me/cart"),
      api("/api/festival")
    ]);

    state.products = productsResponse.items;
    state.byId = new Map(state.products.map((product) => [product.id, product]));
    state.favorites = meResponse.favorites.slice();
    state.compare = meResponse.compare.slice();
    state.maxCompare = meResponse.maxCompare;
    state.festival = festivalResponse.festival;
    state.cart = (cartResponse.items || []).map((line) => ({
      productId: line.productId,
      unit: line.unit,
      quantity: line.quantity,
      color: line.color
    }));

    renderAll();
    renderRoute();

    // وقتی زمان جشنواره تمام شد، تخفیف‌ها خودکار برداشته می‌شوند
    setInterval(async () => {
      const festival = state.festival;
      if (!festival || !festival.active || !festival.ends_at) return;
      if (new Date(festival.ends_at).getTime() > Date.now()) return;
      await loadFestival();
      renderAll();
      const route = currentRoute();
      if (route.view === "product") renderProductDetail(route.id);
      if (route.view === "admin") renderAdmin();
      if (route.view === "cart") renderCart();
      toast("جشنواره به پایان رسید و قیمت‌ها به حالت عادی برگشت.");
    }, 15000);
  } catch (error) {
    toast(error.message, true);
  }
}

init();

/* ثبت Service Worker برای نصب به‌عنوان PWA */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* در محیط بدون HTTPS یا localhost ثبت نمی‌شود */
    });
  });
}
