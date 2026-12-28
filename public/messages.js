(function () {
  "use strict";

  var list = document.getElementById("messageList");

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  fetch("/api/me/notifications", { headers: { accept: "application/json" } })
    .then(function (response) {
      if (response.status === 401) {
        location.replace("/login.html");
        return null;
      }
      return response.json();
    })
    .then(function (data) {
      if (!data) return;
      var items = (data && data.items) || [];

      if (!items.length) {
        list.innerHTML = '<div class="pf-empty">پیامی برای شما ثبت نشده است.</div>';
        return;
      }

      list.innerHTML = items
        .map(function (item) {
          return (
            '<div class="pf-address"><div><b>' +
            esc(item.title || "اعلان") +
            "</b><small>" +
            esc(item.body || "") +
            "</small></div></div>"
          );
        })
        .join("");
    })
    .catch(function () {
      list.innerHTML = '<div class="pf-empty">خطا در بارگذاری پیام‌ها.</div>';
    });
})();
