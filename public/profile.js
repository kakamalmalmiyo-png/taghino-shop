(function () {
  "use strict";

  var state = { profile: null, geo: [], usernameOk: false };
  var checkTimer = null;
  var toastTimer = null;

  var avatarWrap = document.querySelector(".avatar-wrap");
  var bubble = document.getElementById("bubble");
  var progressBar = document.getElementById("progressBar");
  var heroTitle = document.getElementById("heroTitle");
  var heroSub = document.getElementById("heroSub");

  var fullNameInput = document.getElementById("fullName");
  var usernameInput = document.getElementById("username");
  var usernameWrap = usernameInput.parentElement;
  var usernameMark = document.getElementById("usernameMark");
  var usernameHint = document.getElementById("usernameHint");
  var phoneInput = document.getElementById("phone");

  var addressList = document.getElementById("addressList");
  var addressForm = document.getElementById("addressForm");
  var addressError = document.getElementById("addressError");
  var provinceInput = document.getElementById("province");
  var cityInput = document.getElementById("city");
  var provinceList = document.getElementById("provinceList");
  var cityList = document.getElementById("cityList");

  var toastBox = document.getElementById("toast");

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(text) {
    toastBox.textContent = text;
    toastBox.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastBox.hidden = true;
    }, 2600);
  }

  /* ---------------- رندر ---------------- */

  function renderAddresses(list) {
    if (!list.length) {
      addressList.innerHTML = '<div class="pf-empty">هنوز آدرسی ثبت نکرده‌اید.</div>';
      return;
    }

    addressList.innerHTML = list
      .map(function (a) {
        return (
          '<div class="pf-address"><div>' +
          "<b>" +
          esc(a.province) +
          "، " +
          esc(a.city) +
          "</b>" +
          "<small>" +
          esc(a.street) +
          " — پلاک " +
          esc(a.plaque) +
          (a.floor ? " — " + esc(a.floor) : "") +
          "</small>" +
          (a.postalCode ? "<small>کد پستی: " + esc(a.postalCode) + "</small>" : "") +
          '</div><button type="button" data-del="' +
          esc(a.id) +
          '">حذف</button></div>'
        );
      })
      .join("");
  }

  function render() {
    var p = state.profile;
    if (!p) return;

    fullNameInput.value = p.fullName || "";
    usernameInput.value = p.username || "";
    phoneInput.value = p.phone || "";

    var steps = 0;
    if (p.fullName) steps++;
    if (p.username) steps++;
    if (p.phone) steps++;
    if (p.addresses && p.addresses.length) steps++;
    progressBar.style.width = (steps / 4) * 100 + "%";

    if (p.completed) {
      avatarWrap.classList.remove("is-active");
      bubble.hidden = true;
      heroTitle.textContent = "پروفایل شما کامل است";
      heroSub.textContent = "همه‌چیز آماده است — خرید خود را شروع کنید.";
    } else {
      avatarWrap.classList.add("is-active");
      heroTitle.textContent = "پروفایل خود را تکمیل کنید";
      heroSub.textContent = "برای ثبت سفارش، اطلاعات و آدرس را کامل کنید.";
    }

    if (p.username) {
      usernameWrap.classList.add("is-ok");
      usernameMark.textContent = "✓";
      state.usernameOk = true;
    }

    renderAddresses(p.addresses || []);
  }

  /* ---------------- بارگذاری ---------------- */

  async function load() {
    try {
      var response = await fetch("/api/me/profile", { headers: { accept: "application/json" } });
      if (response.status === 401) {
        location.replace("/login.html");
        return;
      }
      var data = await response.json();
      if (!data.ok) throw new Error(data.error || "خطا در بارگذاری");
      state.profile = data.profile;
      render();
    } catch (error) {
      toast(error.message);
    }
  }

  fetch("/api/geo")
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      state.geo = data.provinces || [];
      provinceList.innerHTML = state.geo
        .map(function (p) {
          return '<option value="' + esc(p.name) + '"></option>';
        })
        .join("");
    })
    .catch(function () {
      /* بی‌اهمیت */
    });

  /* ---------------- نام کاربری ---------------- */

  usernameInput.addEventListener("input", function () {
    var value = usernameInput.value.trim();

    usernameWrap.classList.remove("is-ok", "is-bad");
    usernameMark.textContent = "";
    usernameHint.classList.remove("is-bad");
    usernameHint.textContent = "۴ تا ۲۴ نویسهٔ انگلیسی، عدد یا زیرخط";
    state.usernameOk = false;

    if (!value) return;

    if (!/^[A-Za-z0-9_]{4,24}$/.test(value)) {
      usernameWrap.classList.add("is-bad");
      usernameMark.textContent = "✕";
      usernameHint.classList.add("is-bad");
      usernameHint.textContent = "فقط حروف انگلیسی، عدد و زیرخط — بین ۴ تا ۲۴ نویسه";
      return;
    }

    clearTimeout(checkTimer);
    checkTimer = setTimeout(function () {
      fetch("/api/username/check?u=" + encodeURIComponent(value))
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          if (usernameInput.value.trim() !== value) return;
          if (data.available) {
            usernameWrap.classList.add("is-ok");
            usernameMark.textContent = "✓";
            state.usernameOk = true;
          } else {
            usernameWrap.classList.add("is-bad");
            usernameMark.textContent = "✕";
            usernameHint.classList.add("is-bad");
            usernameHint.textContent = "این نام کاربری قبلاً انتخاب شده است";
          }
        })
        .catch(function () {
          /* بی‌اهمیت */
        });
    }, 400);
  });

  /* ---------------- ذخیرهٔ پروفایل ---------------- */

  document.getElementById("saveProfile").addEventListener("click", async function () {
    var payload = {
      fullName: fullNameInput.value.trim(),
      username: usernameInput.value.trim(),
      phone: phoneInput.value.trim()
    };

    var unchanged = state.profile && payload.username === (state.profile.username || "");
    if (payload.username && !state.usernameOk && !unchanged) {
      toast("نام کاربری معتبر یا آزاد نیست.");
      return;
    }

    try {
      var response = await fetch("/api/me/profile", {
        method: "PUT",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload)
      });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "ذخیره نشد.");
      state.profile = result.profile;
      render();
      toast("اطلاعات ذخیره شد.");
    } catch (error) {
      toast(error.message);
    }
  });

  /* ---------------- آدرس‌ها ---------------- */

  document.getElementById("addAddressBtn").addEventListener("click", function () {
    addressForm.hidden = false;
    provinceInput.focus();
  });

  document.getElementById("cancelAddress").addEventListener("click", function () {
    addressForm.hidden = true;
    addressForm.reset();
    addressError.hidden = true;
  });

  provinceInput.addEventListener("input", function () {
    var name = provinceInput.value.trim();
    var found = null;
    for (var i = 0; i < state.geo.length; i++) {
      if (state.geo[i].name === name) {
        found = state.geo[i];
        break;
      }
    }
    cityList.innerHTML = found
      ? found.cities
          .map(function (city) {
            return '<option value="' + esc(city) + '"></option>';
          })
          .join("")
      : "";
    if (!found) cityInput.value = "";
  });

  addressForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    addressError.hidden = true;

    var payload = {
      province: provinceInput.value.trim(),
      city: cityInput.value.trim(),
      street: document.getElementById("street").value.trim(),
      plaque: document.getElementById("plaque").value.trim(),
      floor: document.getElementById("floor").value.trim(),
      postalCode: document.getElementById("postalCode").value.trim()
    };

    if (!payload.province || !payload.city || !payload.street || !payload.plaque) {
      addressError.textContent = "استان، شهر، خیابان و پلاک الزامی است.";
      addressError.hidden = false;
      return;
    }

    try {
      var response = await fetch("/api/me/addresses", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload)
      });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "ثبت نشد.");
      state.profile = result.profile;
      addressForm.reset();
      addressForm.hidden = true;
      render();
      toast("آدرس ثبت شد.");
    } catch (error) {
      addressError.textContent = error.message;
      addressError.hidden = false;
    }
  });

  addressList.addEventListener("click", async function (event) {
    var id = event.target.getAttribute && event.target.getAttribute("data-del");
    if (!id) return;

    try {
      var response = await fetch("/api/me/addresses/" + encodeURIComponent(id), {
        method: "DELETE",
        headers: { accept: "application/json" }
      });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "حذف نشد.");
      state.profile = result.profile;
      render();
      toast("آدرس حذف شد.");
    } catch (error) {
      toast(error.message);
    }
  });

  /* ---------------- حباب هر ۲۰ ثانیه ---------------- */

  function showBubble() {
    if (!state.profile || state.profile.completed) return;
    bubble.hidden = false;
    setTimeout(function () {
      bubble.hidden = true;
    }, 4200);
  }

  setInterval(showBubble, 20000);
  setTimeout(showBubble, 2500);

  /* ---------------- خروج ---------------- */

  document.getElementById("logoutBtn").addEventListener("click", function () {
    fetch("/api/auth/logout", { method: "POST" })
      .catch(function () {
        /* بی‌اهمیت */
      })
      .then(function () {
        location.replace("/login.html");
      });
  });

  load();
})();
