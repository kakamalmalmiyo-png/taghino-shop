(function () {
  "use strict";

  var list = document.getElementById("orderList");
  var tabs = document.querySelectorAll("#orderTabs .pf-tab");
  var status = "current";

  var LABELS = {
    current: "جاری",
    canceled: "لغو شده",
    delivered: "تحویل شده"
  };

  function render(items) {
    if (!items.length) {
      list.innerHTML =
        '<div class="pf-empty">سفارشی در بخش «' +
        LABELS[status] +
        '» ندارید.</div>';
      return;
    }

    list.innerHTML = items
      .map(function (order) {
        return (
          '<div class="pf-address"><div><b>' +
          (order.number || order.id || "سفارش") +
          "</b><small>" +
          (order.createdAt || "") +
          "</small></div></div>"
        );
      })
      .join("");
  }

  function load() {
    list.innerHTML = '<div class="pf-empty">در حال بارگذاری…</div>';

    fetch("/api/me/orders?status=" + encodeURIComponent(status), {
      headers: { accept: "application/json" }
    })
      .then(function (response) {
        if (response.status === 401) {
          location.replace("/login.html");
          return null;
        }
        return response.json();
      })
      .then(function (data) {
        if (!data) return;
        render((data && data.items) || []);
      })
      .catch(function () {
        list.innerHTML = '<div class="pf-empty">خطا در بارگذاری سفارش‌ها.</div>';
      });
  }

  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener("click", function (event) {
      status = event.currentTarget.getAttribute("data-status");
      for (var j = 0; j < tabs.length; j++) {
        tabs[j].classList.toggle("is-active", tabs[j] === event.currentTarget);
      }
      load();
    });
  }

  var params = new URLSearchParams(location.search);
  var initial = params.get("status");
  if (initial && LABELS[initial]) {
    status = initial;
    for (var k = 0; k < tabs.length; k++) {
      tabs[k].classList.toggle("is-active", tabs[k].getAttribute("data-status") === status);
    }
  }

  load();
})();
