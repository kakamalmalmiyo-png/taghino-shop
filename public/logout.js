(function () {
  "use strict";

  var CSS = [
    ".tg-logout{display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--line);border-radius:12px;background:var(--surface);cursor:pointer;transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease}",
    ".tg-logout:hover{transform:translateY(-1px) scale(1.06);border-color:#e02020;box-shadow:0 10px 22px -14px rgba(224,32,32,.95)}",
    ".tg-logout:active{transform:scale(.95)}",
    ".tg-logout svg{width:20px;height:20px;display:block}",
    "body.tg-exit{animation:tgExit .72s cubic-bezier(.4,0,.6,1) forwards;transform-origin:center center;pointer-events:none}",
    "@keyframes tgExit{0%{transform:scale(1);opacity:1;filter:blur(0)}55%{transform:scale(.9) rotate(-1deg);opacity:.75;filter:blur(1px)}100%{transform:scale(.6) rotate(-3deg);opacity:0;filter:blur(8px)}}"
  ].join("\n");

  var style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  var ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="9.5" y="3" width="10.5" height="18" rx="2" fill="#b5763a" stroke="#7a4a1f" stroke-width="1.2"/>' +
    '<circle cx="17.2" cy="12" r="1" fill="#5a3413"/>' +
    '<path d="M8.5 12H2.5" stroke="#e02020" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M5.5 8.8 2.2 12l3.3 3.2" fill="none" stroke="#e02020" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  function mount() {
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
    button.innerHTML = ICON;

    button.addEventListener("click", function () {
      document.body.classList.add("tg-exit");
      setTimeout(function () {
        fetch("/api/auth/logout", { method: "POST" })
          .catch(function () {
            /* بی‌اهمیت */
          })
          .then(function () {
            location.replace("/login.html");
          });
      }, 700);
    });

    actions.prepend(button);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }

  var observer = new MutationObserver(function () {
    mount();
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
