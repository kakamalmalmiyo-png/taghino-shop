/* ------------------------------------------------------------------ */
/* جستجوی هوشمند فروشگاه                                              */
/* ------------------------------------------------------------------ */
/* - نوار جستجو در بالای صفحهٔ خانه                                    */
/* - جستجو در نام، کد، نوع پارچه، جنس، کشور، توضیحات، رنگ‌ها،          */
/*   همهٔ مشخصات (attributes_json) و هر فیلد دیگری                     */
/* - جستجوی عددی: «۱۲۵» یا «125» → محصولاتی که عرضشان ۱۲۵ است          */
/* - ارقام فارسی/عربی خودکار به لاتین تبدیل می‌شوند                     */
/* ------------------------------------------------------------------ */

(function () {
  "use strict";

  var BAR_ID = "tgSearchBar";
  var STYLE_ID = "tgSearchStyle";
  var faNumber = new Intl.NumberFormat("fa-IR");

  var PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  var ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

  /* ---------------- نرمال‌سازی متن ---------------- */

  function normalizeDigits(value) {
    var text = String(value == null ? "" : value);
    var out = "";
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var p = PERSIAN_DIGITS.indexOf(ch);
      if (p >= 0) {
        out += String(p);
        continue;
      }
      var a = ARABIC_DIGITS.indexOf(ch);
      if (a >= 0) {
        out += String(a);
        continue;
      }
      out += ch;
    }
    return out;
  }

  function normalize(value) {
    return normalizeDigits(value)
      .replace(/[\u064A\u0649]/g, "ی") /* ي و ى → ی */
      .replace(/\u0643/g, "ک") /* ك → ک */
      .replace(/[\u0623\u0625\u0622]/g, "ا") /* أ إ آ → ا */
      .replace(/[\u064B-\u0652\u0640]/g, "") /* اعراب و کشیده */
      .replace(/[\u200c\u200d\u200e\u200f]/g, " ") /* نیم‌فاصله و کنترلی‌ها */
      .replace(/[،؛,]/g, " ")
      .replace(/\s+/g, " ")
      .toLowerCase()
      .trim();
  }

  function digitsOnly(value) {
    return normalizeDigits(value).replace(/[^\d.]/g, "");
  }

  /* ---------------- ساخت ایندکس جستجو ---------------- */

  var indexCache = new Map();

  function attributeValues(product) {
    var attrs = product.attributes_json;
    if (typeof attrs === "string") {
      try {
        attrs = JSON.parse(attrs);
      } catch (error) {
        attrs = null;
      }
    }
    var values = [];
    if (attrs && typeof attrs === "object") {
      Object.keys(attrs).forEach(function (key) {
        var value = attrs[key];
        if (value === null || value === undefined) return;
        if (typeof value === "object") {
          values.push(JSON.stringify(value));
          return;
        }
        values.push(String(value));
      });
    }
    return values;
  }

  function buildIndex(product) {
    var parts = [];
    var push = function (value) {
      if (value === null || value === undefined) return;
      var text = String(value).trim();
      if (text) parts.push(text);
    };

    push(product.name);
    push(product.code);
    push(product.product_type);
    push(product.material);
    push(product.country);
    push(product.description);
    push(product.width);
    if (product.width) parts.push("عرض " + product.width + " سانتی‌متر");

    (product.colors || []).forEach(function (color) {
      if (!color) return;
      push(color.name);
      push(color.code);
    });

    attributeValues(product).forEach(push);

    /* هر فیلد متنی یا عددی دیگری که در محصول باشد */
    Object.keys(product).forEach(function (key) {
      if (key === "attributes_json" || key === "colors" || key === "images_json") return;
      var value = product[key];
      if (typeof value === "string" || typeof value === "number") push(value);
    });

    return normalize(parts.join(" "));
  }

  function indexOf(product) {
    var key = product && product.id ? String(product.id) : "";
    if (key && indexCache.has(key)) return indexCache.get(key);
    var built = buildIndex(product || {});
    if (key) indexCache.set(key, built);
    return built;
  }

  function numericValues(product) {
    var list = [];
    var add = function (value) {
      if (value === null || value === undefined) return;
      var text = digitsOnly(value);
      if (!text) return;
      var number = Number(text);
      if (isFinite(number)) list.push(String(number));
    };

    add(product.width);
    add(product.meter_price);
    add(product.roll_price);
    add(product.meter_stock);
    add(product.roll_stock);
    attributeValues(product).forEach(add);
    return list;
  }

  /* ---------------- تطبیق ---------------- */

  function matchesQuery(product, tokens) {
    var blob = indexOf(product);
    var width = digitsOnly(product.width);
    var code = normalize(product.code);
    var numbers = null;

    for (var i = 0; i < tokens.length; i++) {
      var token = tokens[i];

      if (/^\d+$/.test(token)) {
        /* جستجوی عددی: عرض، کد، یا هر مقدار عددی دیگر (قیمت/موجودی/مشخصات) */
        if (width && width.indexOf(token) >= 0) continue;
        if (code && code.indexOf(token) >= 0) continue;

        if (numbers === null) numbers = numericValues(product);
        var hit = false;
        for (var j = 0; j < numbers.length; j++) {
          if (numbers[j] === token) {
            hit = true;
            break;
          }
        }
        if (hit) continue;
        return false;
      }

      if (blob.indexOf(token) < 0) return false;
    }

    return true;
  }

  /* ---------------- استایل ---------------- */

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;

    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".tg-search{position:relative;z-index:5;margin:0 0 14px}",
      ".tg-search-field{display:flex;align-items:center;gap:10px;height:52px;padding:0 14px;border:1px solid var(--line-strong);border-radius:16px;background:var(--surface);backdrop-filter:blur(14px);transition:border-color .18s ease,box-shadow .18s ease}",
      ".tg-search-field:focus-within{border-color:var(--accent);box-shadow:var(--glow)}",
      ".tg-search-icon{display:grid;place-items:center;flex:0 0 auto;color:var(--muted)}",
      ".tg-search-icon svg{width:20px;height:20px;display:block}",
      "#tgSearchInput{flex:1;min-width:0;height:100%;border:0;background:transparent;color:var(--ink);font:inherit;font-size:14.5px;outline:none}",
      "#tgSearchInput::placeholder{color:var(--muted)}",
      "#tgSearchInput::-webkit-search-cancel-button,#tgSearchInput::-webkit-search-decoration{display:none}",
      ".tg-search-clear{display:grid;place-items:center;flex:0 0 auto;width:26px;height:26px;border:0;border-radius:50%;background:var(--surface-2);color:var(--muted);font-size:17px;line-height:1;cursor:pointer;transition:color .15s ease,background .15s ease}",
      ".tg-search-clear:hover{color:var(--ink);background:var(--line-strong)}",
      ".tg-search-meta{margin:8px 4px 0;font-size:12.5px;color:var(--muted)}",
      ".tg-search-empty{margin:18px 0;padding:22px;text-align:center;border:1px dashed var(--line-strong);border-radius:16px;color:var(--muted);font-size:13.5px}",
      ".tg-search [hidden],.tg-search-empty[hidden]{display:none!important}"
    ].join("\n");

    document.head.append(style);
  }

  /* ---------------- ساخت نوار جستجو ---------------- */

  function buildBar() {
    if (document.getElementById(BAR_ID)) return true;

    var view = document.getElementById("view-products");
    if (!view) return false;

    var bar = document.createElement("div");
    bar.id = BAR_ID;
    bar.className = "tg-search";
    bar.innerHTML =
      '<div class="tg-search-field">' +
      '<span class="tg-search-icon" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
      '<circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path>' +
      "</svg></span>" +
      '<input id="tgSearchInput" type="search" autocomplete="off" enterkeyhint="search" ' +
      'placeholder="جستجو در نام، کد، جنس، کشور، عرض، رنگ…" aria-label="جستجوی محصول">' +
      '<button id="tgSearchClear" class="tg-search-clear" type="button" aria-label="پاک کردن جستجو" hidden>×</button>' +
      "</div>" +
      '<div class="tg-search-meta" id="tgSearchMeta" hidden></div>';

    view.insertBefore(bar, view.firstChild);

    var input = bar.querySelector("#tgSearchInput");
    var clear = bar.querySelector("#tgSearchClear");
    var timer = null;

    input.addEventListener("input", function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(applySearch, 120);
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        input.value = "";
        applySearch();
      }
    });

    clear.addEventListener("click", function () {
      input.value = "";
      input.focus();
      applySearch();
    });

    return true;
  }

  /* ---------------- اعمال جستجو ---------------- */

  function applySearch() {
    var grid = document.getElementById("productGrid");
    if (!grid || typeof productCard !== "function") return;

    var input = document.getElementById("tgSearchInput");
    var query = normalize(input ? input.value : "");
    var tokens = query ? query.split(" ").filter(Boolean) : [];

    var products =
      typeof state !== "undefined" && state && Array.isArray(state.products) ? state.products : [];

    var items = tokens.length
      ? products.filter(function (product) {
          return matchesQuery(product, tokens);
        })
      : products;

    grid.replaceChildren.apply(
      grid,
      items.map(function (product, index) {
        return productCard(product, index);
      })
    );

    var clear = document.getElementById("tgSearchClear");
    if (clear) clear.hidden = !query;

    var meta = document.getElementById("tgSearchMeta");
    if (meta) {
      if (!query) {
        meta.hidden = true;
        meta.textContent = "";
      } else {
        meta.hidden = false;
        meta.textContent = items.length
          ? faNumber.format(items.length) + " محصول پیدا شد"
          : "محصولی با این مشخصات پیدا نشد";
      }
    }

    var empty = document.getElementById("tgSearchEmpty");
    if (!empty) {
      empty = document.createElement("p");
      empty.id = "tgSearchEmpty";
      empty.className = "tg-search-empty";
      empty.textContent = "محصولی با این مشخصات پیدا نشد. کلمهٔ دیگری را امتحان کنید.";
      grid.parentNode.insertBefore(empty, grid.nextSibling);
    }
    empty.hidden = !(query && items.length === 0);
  }

  /* ---------------- جایگزینی رندر محصولات ---------------- */

  function hookRender() {
    if (typeof window.renderProducts !== "function") return;
    if (window.renderProducts.__tgSearch) return;

    var wrapped = function () {
      applySearch();
    };
    wrapped.__tgSearch = true;
    window.renderProducts = wrapped;
  }

  /* ---------------- راه‌اندازی ---------------- */

  function boot() {
    injectStyle();
    if (!buildBar()) {
      setTimeout(boot, 120);
      return;
    }
    hookRender();
    applySearch();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* اگر بعد از بارگذاری، رندر دوباره جایگزین شد، دوباره وصل می‌شویم */
  setInterval(function () {
    hookRender();
  }, 2000);
})();
