(function () {
  "use strict";

  var CSS = [
    "body.tg-has-nav{padding-bottom:84px}",
    ".tg-nav{position:fixed;inset-inline:0;bottom:0;z-index:60;display:flex;justify-content:space-around;gap:4px;max-width:720px;margin:0 auto;padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:rgba(17,22,30,.95);backdrop-filter:blur(16px) saturate(140%);border-top:1px solid rgba(255,255,255,.1);box-shadow:0 -12px 30px -20px rgba(0,0,0,.9)}",
    ".tg-nav-item{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;flex:1;padding:6px 2px;border-radius:12px;color:#8d97a8;text-decoration:none;font-size:10.5px;transition:color .18s ease,background .18s ease}",
    ".tg-nav-item svg{width:22px;height:22px;display:block}",
    ".tg-nav-item:hover,.tg-nav-item.is-active{color:#2fd4a7;background:rgba(47,212,167,.08)}",
    ".tg-hand{position:absolute;top:-7px;inset-inline-end:8px;width:20px;height:20px;display:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.5))}",
    ".tg-nav-profile.needs .tg-hand{display:block;transform-origin:70% 85%;animation:tgHand 1.6s ease-in-out infinite}",
    "@keyframes tgHand{0%,100%{transform:rotate(0)}50%{transform:rotate(-24deg)}}",
    ".tg-bubble{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);margin-bottom:12px;padding:6px 12px;border-radius:12px;background:linear-gradient(140deg,#2fd4a7,#7c9cff);color:#04231b;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 12px 26px -14px rgba(47,212,167,.9);animation:tgBubble .3s ease both}",
    ".tg-bubble::after{content:'';position:absolute;bottom:-5px;left:50%;margin-left:-5px;width:10px;height:10px;background:#7c9cff;transform:rotate(45deg);border-radius:2px}",
    "@keyframes tgBubble{from{opacity:0;transform:translate(-50%,6px) scale(.9)}}",
    ".tg-logout{display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--line);border-radius:12px;background:var(--surface);cursor:pointer;transition:transform .2s ease,border-color .2s ease}",
    ".tg-logout:hover{transform:translateY(-1px) scale(1.06);border-color:#e02020}",
    ".tg-logout svg{width:20px;height:20px;display:block;overflow:visible}",
    ".tg-logout:hover .tg-arrow{animation:tgArrow .8s ease-in-out infinite}",
    "@keyframes tgArrow{0%,100%{transform:translateX(0)}50%{transform:translateX(-3.5px)}}",
    "body.tg-exit{animation:tgExit .85s cubic-bezier(.55,0,.75,0) forwards;transform-origin:var(--tg-exit-x,50%) var(--tg-exit-y,50%);pointer-events:none;overflow:hidden}",
    "@keyframes tgExit{0%{transform:scale(1);opacity:1;filter:blur(0)}55%{transform:scale(.6);opacity:.85;filter:blur(2px)}100%{transform:scale(.04);opacity:0;filter:blur(12px)}}",
    "body.tg-has-nav .pdp-buybar{bottom:90px}",
    "body.tg-has-nav .pdp{padding-bottom:10px}",
    "body.tg-has-nav .toast,body.tg-has-nav .tg-toast,body.tg-has-nav .pf-toast{bottom:96px !important}",
    "body.tg-has-nav .tg-bar{bottom:96px !important}",
    "body.tg-has-nav .sheet-body{padding-bottom:96px}",
    ".table-wrap{overflow-x:visible !important}",
    ".table-wrap table{min-width:0 !important;width:100% !important;font-size:11px !important;table-layout:fixed}",
    ".table-wrap th,.table-wrap td{padding:7px 5px !important;font-size:11px !important;word-break:break-word}",
    ".table-wrap thead th{font-size:10.5px !important;white-space:normal !important}",
    ".table-wrap tbody th{width:78px !important;font-size:10px !important}",
    ".table-wrap .remove{font-size:10px !important}",
    ".gallery{display:flex !important;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding-bottom:8px;scrollbar-width:thin}",
    ".gallery::-webkit-scrollbar{height:4px}",
    ".gallery::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:4px}",
    ".gallery > *{flex:0 0 auto !important;width:82% !important;height:250px !important;grid-column:auto !important;scroll-snap-align:center;border-radius:14px;cursor:zoom-in}",
    ".gallery > :first-child{width:100% !important;height:300px !important}",
    ".tg-lightbox{position:fixed;inset:0;z-index:220;display:grid;place-items:center;padding:18px;background:rgba(0,0,0,.94);animation:tgLbIn .2s ease both}",
    "@keyframes tgLbIn{from{opacity:0}}",
    ".tg-lightbox .tg-lb-view{width:min(92vw,900px);height:min(78vh,700px);border-radius:16px;background-size:cover;background-position:center;box-shadow:0 30px 80px -30px rgba(0,0,0,.9)}",
    ".tg-lightbox img.tg-lb-view{object-fit:contain;background:#000}",
    ".tg-lightbox .tg-lb-close{position:absolute;top:18px;inset-inline-end:18px;width:40px;height:40px;border:1px solid rgba(255,255,255,.25);border-radius:12px;background:rgba(255,255,255,.08);color:#fff;font-size:20px;line-height:1;cursor:pointer;z-index:3}",
    ".tg-lb-nav{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center}",
    ".tg-lb-nav:hover{background:rgba(255,255,255,.2)}",
    ".tg-lb-prev{left:14px}",
    ".tg-lb-next{right:14px}",
    ".tg-lb-count{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);z-index:3;padding:4px 14px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;direction:ltr}",
    "html.tg-locked,body.tg-locked{overflow:hidden !important;overscroll-behavior:none;touch-action:none}",
    "html.tg-locked .topbar,body.tg-locked .topbar{pointer-events:none}",
    "html.tg-locked .tg-nav,body.tg-locked .tg-nav{pointer-events:none}",
    ".sheet-overlay,.tg-lightbox,.tg-modal{touch-action:auto}",
    "#view-favorites .section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}",
    ".tg-clear-fav{padding:7px 14px;border:1px solid color-mix(in srgb,var(--danger) 40%,transparent);border-radius:999px;background:color-mix(in srgb,var(--danger) 10%,transparent);color:var(--danger);font:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;transition:0.18s ease}",
    ".tg-clear-fav:hover{background:color-mix(in srgb,var(--danger) 18%,transparent);transform:translateY(-1px)}",
    ".topbar .tabs{display:none !important}",
    ".tg-nav-item.has-items{color:#2fd4a7}",
    ".tg-nav-item.has-items svg{filter:drop-shadow(0 2px 0 rgba(0,0,0,.55)) drop-shadow(0 0 10px rgba(47,212,167,.75));transform:translateY(-1px) scale(1.06)}",
    ".tg-nav-badge{position:absolute;top:0;inset-inline-end:16%;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:linear-gradient(140deg,#ff5d8f,#ff3b6b);color:#fff;font-size:9.5px;font-weight:800;display:grid;place-items:center;box-shadow:0 2px 6px rgba(0,0,0,.55)}",
    ".tg-nav-item.is-bouncing svg{animation:tgCartBounce 1.5s ease-in-out}",
    "@keyframes tgCartBounce{0%,100%{transform:translateY(0) scale(1.06)}20%{transform:translateY(-7px) scale(1.12)}40%{transform:translateY(0) scale(1.06)}60%{transform:translateY(-4px) scale(1.1)}80%{transform:translateY(0) scale(1.06)}}",
    ".tg-nav-item:hover svg,.tg-nav-item:active svg,.tg-nav-item:focus-visible svg{animation:tgNavHop .55s ease-in-out 5}",
    "@keyframes tgNavHop{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}",
    ".tg-cat-fab{position:fixed;bottom:96px;left:14px;z-index:70;display:grid;place-items:center;width:56px;height:56px;border:1px solid var(--line-strong);border-radius:50%;background:linear-gradient(140deg,var(--accent),var(--accent-2));color:var(--accent-ink);cursor:pointer;box-shadow:0 16px 34px -16px rgba(47,212,167,.95);transition:transform .2s ease,box-shadow .2s ease}",
    ".tg-cat-fab:hover{transform:translateY(-3px) scale(1.05);box-shadow:0 22px 40px -18px rgba(47,212,167,1)}",
    ".tg-cat-fab:active{transform:scale(.95)}",
    ".tg-cat-fab svg{width:26px;height:26px;display:block}",
    "body.tg-locked .tg-cat-fab{pointer-events:none;opacity:.5}",
    ".tg-mega{position:fixed;inset:0;z-index:150;display:flex;justify-content:center;align-items:flex-start;padding:64px 12px 12px;background:rgba(0,0,0,.62);backdrop-filter:blur(3px);animation:tgLbIn .18s ease both}",
    ".tg-mega[hidden]{display:none !important}",
    ".tg-mega-panel{display:flex;width:min(96vw,900px);max-height:78vh;border:1px solid var(--line-strong);border-radius:18px;background:var(--solid);overflow:hidden;box-shadow:0 30px 80px -30px rgba(0,0,0,.95)}",
    ".tg-mega-side{flex:0 0 180px;overflow-y:auto;border-inline-end:1px solid var(--line);background:var(--surface)}",
    ".tg-mega-side button{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:12px 14px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:12.5px;text-align:right;cursor:pointer}",
    ".tg-mega-side button small{font-size:10.5px;opacity:.7}",
    ".tg-mega-side button.is-active{background:var(--surface-2);color:var(--accent);font-weight:700}",
    ".tg-mega-body{flex:1;overflow-y:auto;padding:16px}",
    ".tg-mega-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}",
    ".tg-mega-head h3{margin:0;font-size:14px;font-weight:800}",
    ".tg-mega-head a{color:var(--accent);font-size:12px;text-decoration:none;font-weight:700}",
    ".tg-mega-cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}",
    ".tg-mega-col h4{margin:0 0 6px;font-size:12.5px;color:var(--accent);font-weight:800}",
    ".tg-mega-col a{display:block;padding:5px 0;color:var(--muted);font-size:12px;text-decoration:none}",
    ".tg-mega-col a:hover{color:var(--ink)}",
    ".shop-hero{display:none !important}",
    ".tg-banners{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin-bottom:16px;padding-bottom:6px;scrollbar-width:thin}",
    ".tg-banners::-webkit-scrollbar{height:4px}",
    ".tg-banners::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:4px}",
    ".tg-banner{flex:0 0 auto;width:88%;scroll-snap-align:center;display:block;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--solid);text-decoration:none;transition:transform .2s ease,border-color .2s ease}",
    ".tg-banner:hover{transform:translateY(-2px);border-color:var(--line-strong)}",
    ".tg-banner img{display:block;width:100%;height:168px;object-fit:cover}",
    ".tg-banner span{display:block;padding:8px 12px;font-size:12px;color:var(--muted)}",
    ".tg-menu-btn{display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);cursor:pointer;flex:0 0 auto}",
    ".tg-menu-btn svg{width:20px;height:20px;display:block}",
    ".tg-drawer{position:fixed;inset:0;z-index:190;pointer-events:none}",
    ".tg-drawer.is-open{pointer-events:auto}",
    ".tg-drawer-backdrop{position:absolute;inset:0;background:rgba(0,0,0,.62);opacity:0;transition:opacity .25s ease}",
    ".tg-drawer.is-open .tg-drawer-backdrop{opacity:1}",
    ".tg-drawer-panel{position:absolute;top:0;bottom:0;right:0;width:min(84vw,300px);display:flex;flex-direction:column;background:var(--solid);border-inline-start:1px solid var(--line-strong);transform:translateX(100%);transition:transform .28s cubic-bezier(.2,.7,.3,1);overflow-y:auto;box-shadow:-20px 0 60px -30px rgba(0,0,0,.9)}",
    ".tg-drawer.is-open .tg-drawer-panel{transform:translateX(0)}",
    ".tg-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px;border-bottom:1px solid var(--line)}",
    ".tg-drawer-head b{font-size:15px;font-weight:800}",
    ".tg-drawer-close{width:32px;height:32px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);font-size:18px;line-height:1;cursor:pointer}",
    ".tg-drawer-item{display:flex;align-items:center;gap:10px;width:100%;padding:14px 16px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--ink);font:inherit;font-size:13.5px;text-align:right;text-decoration:none;cursor:pointer}",
    ".tg-drawer-item:hover{background:var(--surface)}",
    ".tg-di{font-size:17px;line-height:1}",
    ".tg-arrow{margin-inline-start:auto;color:var(--muted);transition:transform .2s ease}",
    ".tg-drawer-item.is-open .tg-arrow{transform:rotate(-90deg)}",
    ".tg-drawer-sub{display:flex;flex-direction:column;background:var(--surface)}",
    ".tg-drawer-sub[hidden]{display:none !important}",
    ".tg-drawer-sub a{padding:11px 16px;color:var(--muted);font-size:12.5px;text-decoration:none;border-bottom:1px solid var(--line)}",
    ".tg-drawer-sub a:hover{color:var(--accent)}"
  ].join("\n");

  var style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  var ICONS = {
    shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5 12 3l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 20.3c-.4 0-.8-.1-1.1-.4C7.6 17.1 4 14.1 4 10.4 4 7.9 6 6 8.4 6c1.4 0 2.7.7 3.6 1.8C12.9 6.7 14.2 6 15.6 6 18 6 20 7.9 20 10.4c0 3.7-3.6 6.7-6.9 9.5-.3.3-.7.4-1.1.4z"/></svg>',
    compare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 8.5h13M14 5.5l3.5 3-3.5 3M19.5 15.5h-13M10 12.5l-3.5 3 3.5 3"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c0-3.6 3.2-6 7.2-6s7.2 2.4 7.2 6"/></svg>',
    hand: '<svg viewBox="0 0 24 24"><path d="M8 11V5.6a1.4 1.4 0 0 1 2.8 0V10m0-.4V4.4a1.4 1.4 0 0 1 2.8 0V10m0-.4V5.6a1.4 1.4 0 0 1 2.8 0V12m0-2.2a1.4 1.4 0 0 1 2.8 0v4.4c0 3.4-2.6 6.2-6 6.2h-1.6c-2 0-3.4-.9-4.4-2.4L5 14.6a1.5 1.5 0 0 1 2.5-1.6L8.8 15" fill="#f2c94c" stroke="#c99a2e" stroke-width="1.1" stroke-linejoin="round"/></svg>',
    door: '<svg viewBox="0 0 24 24"><rect x="9.5" y="3" width="10.5" height="18" rx="2" fill="#b5763a" stroke="#7a4a1f" stroke-width="1.2"/><circle cx="17.2" cy="12" r="1" fill="#5a3413"/><g class="tg-arrow"><path d="M8.5 12H2.5" stroke="#e02020" stroke-width="2.2" stroke-linecap="round"/><path d="M5.5 8.8 2.2 12l3.3 3.2" fill="none" stroke="#e02020" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g></svg>'
  };

  var profileComplete = null;
  var needPassword = false;
  var bubbleToggle = false;
  var bubbleTimer = null;

  /* هر تغییری در سبد یا علاقه‌مندی، بلافاصله نشانگر پایین را به‌روز می‌کند */
  var nativeFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    var method = (init && init.method) || (input && input.method) || "GET";

    return nativeFetch.apply(this, arguments).then(function (response) {
      if (method !== "GET") {
        if (url.indexOf("/api/me/cart") !== -1) setTimeout(checkCart, 120);
        if (url.indexOf("/api/me/favorites") !== -1) setTimeout(checkCart, 120);
      }
      return response;
    });
  };

  function buildNav() {
    if (document.getElementById("tgNav")) return;

    var nav = document.createElement("nav");
    nav.id = "tgNav";
    nav.className = "tg-nav";
    nav.innerHTML =
      '<a class="tg-nav-item" href="/">' + ICONS.shop + "<span>فروشگاه</span></a>" +
      '<a class="tg-nav-item" id="tgNavCart" href="/#/cart">' + ICONS.cart + "<span>سبد</span></a>" +
      '<a class="tg-nav-item" href="/#/favorites">' + ICONS.heart + "<span>علاقه‌مندی</span></a>" +
      '<a class="tg-nav-item" href="/#/compare">' + ICONS.compare + "<span>مقایسه</span></a>" +
      '<a class="tg-nav-item tg-nav-profile" id="tgNavProfile" href="/profile.html">' +
      ICONS.user +
      "<span>حساب من</span>" +
      '<i class="tg-hand">' + ICONS.hand + "</i>" +
      '<b class="tg-bubble" hidden>پروفایلت رو تکمیل کن</b>' +
      "</a>";

    document.body.appendChild(nav);
    document.body.classList.add("tg-has-nav");

    var path = location.pathname + location.hash;
    var items = nav.querySelectorAll(".tg-nav-item");
    for (var i = 0; i < items.length; i++) {
      var href = items[i].getAttribute("href");
      if (href === "/" && (path === "/" || path === "/#/")) items[i].classList.add("is-active");
      if (href !== "/" && path.indexOf(href.replace("/#", "#")) !== -1) items[i].classList.add("is-active");
    }
  }

  function showBubble() {
    var item = document.getElementById("tgNavProfile");
    if (!item) return;

    var incomplete = profileComplete === false;
    if (!incomplete && !needPassword) return;

    var bubble = item.querySelector(".tg-bubble");
    if (!bubble) return;

    if (needPassword && (!incomplete || bubbleToggle)) {
      bubble.textContent = "برای ورود راحت‌تر رمز عبور ثبت کنید";
    } else {
      bubble.textContent = "پروفایلت رو تکمیل کن";
    }

    bubbleToggle = !bubbleToggle;
    bubble.hidden = false;

    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () {
      bubble.hidden = true;
    }, 4200);
  }

  function checkProfile() {
    fetch("/api/me/profile", { headers: { accept: "application/json" } })
      .then(function (response) {
        if (response.status === 401) return null;
        return response.json();
      })
      .then(function (data) {
        if (!data || !data.ok) return;

        profileComplete = Boolean(data.profile && data.profile.completed);
        needPassword = !(data.account && data.account.hasPassword);

        var item = document.getElementById("tgNavProfile");
        if (!item) return;

        item.setAttribute(
          "href",
          needPassword ? "/profile.html?guide=password" : "/profile.html"
        );

        if (profileComplete && !needPassword) {
          item.classList.remove("needs");
          var bubble = item.querySelector(".tg-bubble");
          if (bubble) bubble.hidden = true;
        } else {
          item.classList.add("needs");
          setTimeout(showBubble, 2000);
          setInterval(showBubble, 20000);
        }
      })
      .catch(function () {
        /* بی‌اهمیت */
      });
  }

  function buildLogout() {
    if (document.getElementById("tgLogout")) return;

    var actions = document.querySelector(".top-actions");
    if (!actions) {
      var header = document.querySelector(".topbar") || document.querySelector("header");
      if (!header) return;
      actions = document.createElement("div");
      actions.className = "top-actions";
      header.appendChild(actions);
    }

    var button = document.createElement("button");
    button.id = "tgLogout";
    button.type = "button";
    button.className = "tg-logout";
    button.title = "خروج از حساب";
    button.setAttribute("aria-label", "خروج از حساب");
    button.innerHTML = ICONS.door;

    button.addEventListener("click", function () {
      var rect = button.getBoundingClientRect();
      document.documentElement.style.setProperty("--tg-exit-x", rect.left + rect.width / 2 + "px");
      document.documentElement.style.setProperty("--tg-exit-y", rect.top + rect.height / 2 + "px");
      document.body.classList.add("tg-exit");

      setTimeout(function () {
        fetch("/api/auth/logout", { method: "POST" })
          .catch(function () {
            /* بی‌اهمیت */
          })
          .then(function () {
            location.replace("/login.html");
          });
      }, 780);
    });

    actions.prepend(button);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var categoryTree = null;

  function buildCategoryButton() {
    if (document.getElementById("tgCatBtn")) return;

    var button = document.createElement("button");
    button.id = "tgCatBtn";
    button.type = "button";
    button.className = "tg-cat-fab";
    button.title = "دسته‌بندی";
    button.setAttribute("aria-label", "دسته‌بندی");
    button.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect x="3" y="3" width="8" height="8" rx="2.6" fill="currentColor"/>' +
      '<circle cx="17" cy="7" r="4" fill="currentColor"/>' +
      '<circle cx="7" cy="17" r="4" fill="currentColor"/>' +
      '<rect x="13" y="13" width="8" height="8" rx="2.6" fill="currentColor"/>' +
      "</svg>";
    button.addEventListener("click", openMega);

    document.body.appendChild(button);
  }

  function openMega() {
    var existing = document.getElementById("tgMega");
    if (existing) {
      closeMega();
      return;
    }

    var box = document.createElement("div");
    box.id = "tgMega";
    box.className = "tg-mega";
    box.innerHTML =
      '<div class="tg-mega-panel"><div class="tg-mega-side" id="tgMegaSide"></div><div class="tg-mega-body" id="tgMegaBody"></div></div>';
    document.body.appendChild(box);

    box.addEventListener("click", function (event) {
      if (event.target === box) {
        box.remove();
        syncLock();
      }
    });

    syncLock();
    loadCategories();
  }

  function loadCategories() {
    if (categoryTree) {
      renderMega(categoryTree, categoryTree[0] && categoryTree[0].name);
      return;
    }

    fetch("/api/categories")
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        categoryTree = data.categories || [];
        renderMega(categoryTree, categoryTree[0] && categoryTree[0].name);
      })
      .catch(function () {
        /* بی‌اهمیت */
      });
  }

  function renderMega(tree, activeName) {
    var side = document.getElementById("tgMegaSide");
    var body = document.getElementById("tgMegaBody");
    if (!side || !body) return;

    side.innerHTML = tree
      .map(function (category) {
        return (
          '<button type="button" data-type="' +
          esc(category.name) +
          '" class="' +
          (category.name === activeName ? "is-active" : "") +
          '"><span>' +
          esc(category.name) +
          "</span><small>" +
          category.count +
          "</small></button>"
        );
      })
      .join("");

    var active = null;
    for (var i = 0; i < tree.length; i++) {
      if (tree[i].name === activeName) {
        active = tree[i];
        break;
      }
    }
    if (!active) active = tree[0];

    if (!active) {
      body.innerHTML = '<div class="tg-mega-col">دسته‌ای وجود ندارد.</div>';
      return;
    }

    body.innerHTML =
      '<div class="tg-mega-head"><h3>' +
      esc(active.name) +
      '</h3><a href="/#/list/product_type/' +
      encodeURIComponent(active.name) +
      '">همهٔ ' +
      esc(active.name) +
      " ›</a></div>" +
      '<div class="tg-mega-cols">' +
      active.materials
        .map(function (material) {
          return (
            '<div class="tg-mega-col"><h4>' +
            esc(material.name) +
            '</h4><a href="/#/list/material/' +
            encodeURIComponent(material.name) +
            '">' +
            esc(material.name) +
            " (" +
            material.count +
            ")</a></div>"
          );
        })
        .join("") +
      "</div>";
  }

  function closeDrawer() {
    var box = document.getElementById("tgDrawer");
    if (box) box.remove();
    syncLock();
  }

  function openDrawer() {
    if (document.getElementById("tgDrawer")) return;

    var box = document.createElement("div");
    box.id = "tgDrawer";
    box.className = "tg-drawer is-open";
    box.innerHTML =
      '<div class="tg-drawer-backdrop"></div>' +
      '<aside class="tg-drawer-panel">' +
      '<div class="tg-drawer-head"><b>منوی طاقینو</b><button class="tg-drawer-close" type="button" aria-label="بستن">×</button></div>' +
      '<a class="tg-drawer-item" href="/"><span class="tg-di">🏠</span>خانه (فروشگاه)</a>' +
      '<button class="tg-drawer-item" type="button" data-toggle="orders"><span class="tg-di">📦</span>سفارش‌ها<span class="tg-arrow">‹</span></button>' +
      '<div class="tg-drawer-sub" id="tgSubOrders" hidden>' +
      '<a href="/orders.html?status=current">جاری</a>' +
      '<a href="/orders.html?status=canceled">لغو شده</a>' +
      '<a href="/orders.html?status=delivered">تحویل شده</a>' +
      "</div>" +
      '<a class="tg-drawer-item" href="/#/favorites"><span class="tg-di">♥</span>علاقه‌مندی‌ها</a>' +
      '<a class="tg-drawer-item" href="/messages.html"><span class="tg-di">🔔</span>پیام‌ها (اعلان‌ها)</a>' +
      '<a class="tg-drawer-item" href="/profile.html"><span class="tg-di">⚙</span>تنظیمات (حساب کاربری)</a>' +
      "</aside>";

    document.body.appendChild(box);
    syncLock();

    box.querySelector(".tg-drawer-backdrop").addEventListener("click", closeDrawer);
    box.querySelector(".tg-drawer-close").addEventListener("click", closeDrawer);

    var toggle = box.querySelector('[data-toggle="orders"]');
    toggle.addEventListener("click", function () {
      var sub = document.getElementById("tgSubOrders");
      sub.hidden = !sub.hidden;
      toggle.classList.toggle("is-open", !sub.hidden);
    });

    var links = box.querySelectorAll("a");
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener("click", closeDrawer);
    }
  }

  function buildMenuButton() {
    var header = document.querySelector(".topbar") || document.querySelector("header");
    if (!header || document.getElementById("tgMenuBtn")) return;

    var button = document.createElement("button");
    button.id = "tgMenuBtn";
    button.type = "button";
    button.className = "tg-menu-btn";
    button.setAttribute("aria-label", "منو");
    button.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    button.addEventListener("click", openDrawer);

    header.insertBefore(button, header.firstChild);
  }

  function syncLock() {
    var open =
      document.querySelector(".sheet-overlay.is-open") ||
      document.querySelector(".sheet-overlay:not([hidden])") ||
      document.querySelector(".tg-lightbox") ||
      document.querySelector(".tg-mega") ||
      document.querySelector(".tg-drawer.is-open") ||
      document.querySelector(".tg-modal");

    var locked = Boolean(open);
    document.body.classList.toggle("tg-locked", locked);
    document.documentElement.classList.toggle("tg-locked", locked);
  }

  setInterval(syncLock, 250);

  function openLightbox(node) {
    var existing = document.querySelector(".tg-lightbox");
    if (existing) existing.remove();

    var gallery = node.closest ? node.closest(".gallery") : null;
    var items = gallery
      ? Array.prototype.slice.call(gallery.querySelectorAll(".gallery-img"))
      : [node];
    var index = items.indexOf(node);
    if (index < 0) index = 0;

    var box = document.createElement("div");
    box.className = "tg-lightbox";

    var view = document.createElement("div");
    view.className = "tg-lb-view";

    var close = document.createElement("button");
    close.className = "tg-lb-close";
    close.type = "button";
    close.textContent = "×";
    close.setAttribute("aria-label", "بستن");

    var prev = document.createElement("button");
    prev.className = "tg-lb-nav tg-lb-prev";
    prev.type = "button";
    prev.textContent = "‹";
    prev.setAttribute("aria-label", "تصویر قبلی");

    var next = document.createElement("button");
    next.className = "tg-lb-nav tg-lb-next";
    next.type = "button";
    next.textContent = "›";
    next.setAttribute("aria-label", "تصویر بعدی");

    var counter = document.createElement("span");
    counter.className = "tg-lb-count";

    function paint() {
      var current = items[index];
      view.innerHTML = "";
      view.style.backgroundImage = "";

      if (current.tagName === "IMG") {
        var img = document.createElement("img");
        img.src = current.currentSrc || current.src;
        img.alt = current.alt || "";
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "contain";
        img.style.display = "block";
        view.appendChild(img);
      } else {
        view.style.backgroundImage = current.style.backgroundImage;
        view.style.backgroundSize = "cover";
        view.style.backgroundPosition = "center";
      }

      counter.textContent = index + 1 + " / " + items.length;
      var many = items.length > 1;
      prev.style.display = many ? "grid" : "none";
      next.style.display = many ? "grid" : "none";
      counter.style.display = many ? "block" : "none";
    }

    function go(step) {
      if (items.length < 2) return;
      index = (index + step + items.length) % items.length;
      paint();
    }

    function shut() {
      box.remove();
      syncLock();
    }

    prev.addEventListener("click", function (event) {
      event.stopPropagation();
      go(-1);
    });

    next.addEventListener("click", function (event) {
      event.stopPropagation();
      go(1);
    });

    close.addEventListener("click", shut);

    box.addEventListener("click", function (event) {
      if (event.target === box) shut();
    });

    var startX = null;
    box.addEventListener("touchstart", function (event) {
      startX = event.touches[0].clientX;
    });
    box.addEventListener("touchend", function (event) {
      if (startX === null) return;
      var delta = event.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(delta) > 45) go(delta > 0 ? -1 : 1);
    });

    document.addEventListener("keydown", function onKey(event) {
      if (!document.body.contains(box)) {
        document.removeEventListener("keydown", onKey);
        return;
      }
      if (event.key === "ArrowLeft") go(1);
      if (event.key === "ArrowRight") go(-1);
      if (event.key === "Escape") shut();
    });

    box.appendChild(view);
    box.appendChild(prev);
    box.appendChild(next);
    box.appendChild(counter);
    box.appendChild(close);
    document.body.appendChild(box);
    syncLock();

    paint();
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var image = target.closest(".gallery-img");
    if (image) {
      event.preventDefault();
      openLightbox(image);
    }
  });

  function checkCart() {
    fetch("/api/me", { headers: { accept: "application/json" } })
      .then(function (response) {
        if (response.status === 401) return null;
        return response.json();
      })
      .then(function (data) {
        if (!data) return;
        var item = document.getElementById("tgNavCart");
        if (!item) return;

        var count = Number(data.cartCount) || 0;
        var badge = item.querySelector(".tg-nav-badge");

        if (count > 0) {
          item.classList.add("has-items");
          if (!badge) {
            badge = document.createElement("b");
            badge.className = "tg-nav-badge";
            item.appendChild(badge);
          }
          badge.textContent = count > 99 ? "99+" : String(count);
        } else {
          item.classList.remove("has-items");
          if (badge) badge.remove();
        }
      })
      .catch(function () {
        /* بی‌اهمیت */
      });
  }

  function bounceCart() {
    var item = document.getElementById("tgNavCart");
    if (!item || !item.classList.contains("has-items")) return;
    item.classList.add("is-bouncing");
    setTimeout(function () {
      item.classList.remove("is-bouncing");
    }, 1600);
  }

  var bannersLoaded = false;

  function buildBanners() {
    var hero = document.querySelector(".shop-hero");
    if (hero) hero.style.display = "none";

    var grid = document.querySelector("#productGrid");
    if (!grid) return;
    if (document.getElementById("tgBanners") || bannersLoaded) return;

    bannersLoaded = true;

    var box = document.createElement("div");
    box.id = "tgBanners";
    box.className = "tg-banners";
    grid.parentNode.insertBefore(box, grid);

    fetch("/api/banners")
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        var list = (data && data.banners) || [];
        if (!list.length) {
          box.remove();
          return;
        }
        box.innerHTML = list
          .map(function (banner) {
            return (
              '<a class="tg-banner" href="' +
              esc(banner.link || "#/") +
              '"><img src="' +
              banner.image +
              '" alt="' +
              esc(banner.title || "") +
              '" loading="lazy">' +
              (banner.title ? "<span>" + esc(banner.title) + "</span>" : "") +
              "</a>"
            );
          })
          .join("");
      })
      .catch(function () {
        box.remove();
      });
  }

  function buildFavoritesClear() {
    var head = document.querySelector("#view-favorites .section-head");
    if (!head || document.getElementById("tgClearFavorites")) return;

    var button = document.createElement("button");
    button.id = "tgClearFavorites";
    button.type = "button";
    button.className = "tg-clear-fav";
    button.textContent = "پاک کردن لیست";

    button.addEventListener("click", function () {
      if (!window.confirm("همهٔ علاقه‌مندی‌ها پاک شوند؟")) return;
      fetch("/api/me/favorites", { method: "DELETE" })
        .then(function () {
          location.reload();
        })
        .catch(function () {
          /* بی‌اهمیت */
        });
    });

    head.appendChild(button);
  }

  function closeMega() {
    var box = document.getElementById("tgMega");
    if (box) box.remove();
    syncLock();
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest) return;

    var sideButton = target.closest(".tg-mega-side button");
    if (sideButton) {
      renderMega(categoryTree || [], sideButton.getAttribute("data-type"));
      return;
    }

    var megaLink = target.closest(".tg-mega a");
    if (megaLink) closeMega();
  });

  window.addEventListener("hashchange", closeMega);

  function boot() {
    buildNav();
    buildLogout();
    buildFavoritesClear();
    buildCategoryButton();
    buildMenuButton();
    buildBanners();
    checkProfile();
    checkCart();
    setInterval(checkCart, 15000);
    setInterval(bounceCart, 20000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  var observer = new MutationObserver(function () {
    buildNav();
    buildLogout();
    buildFavoritesClear();
    buildCategoryButton();
    buildMenuButton();
    buildBanners();
    syncLock();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "hidden", "style"]
  });
})();
