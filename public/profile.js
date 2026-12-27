(function () {
  "use strict";

  var state = { profile: null, geo: [], usernameOk: false, editingId: null };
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

  var settingsSheet = document.getElementById("settingsSheet");
  var festError = document.getElementById("festError");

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

  /* ---------------- پیام دقیق کمبود پروفایل ---------------- */

  function missingMessage(p) {
    if (!p) return "پروفایلت رو تکمیل کن";
    if (!p.fullName) return "نام نمایشی‌ات را وارد کن";
    if (!p.username) return "یک نام کاربری انگلیسی انتخاب کن";
    if (!p.phone) return "شماره تماس را وارد کن";
    if (!p.addresses || !p.addresses.length) return "یک آدرس ثبت کن";
    return "پروفایلت رو تکمیل کن";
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
          '</div><div class="pf-address-actions">' +
          '<button type="button" data-edit="' +
          esc(a.id) +
          '">ویرایش</button>' +
          '<button type="button" data-del="' +
          esc(a.id) +
          '">حذف</button>' +
          "</div></div>"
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
      heroSub.textContent = missingMessage(p);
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

      if (state.profile.completed) {
        toast("پروفایل کامل شد — به فروشگاه می‌رویم…");
        setTimeout(function () {
          location.replace("/");
        }, 1400);
      } else {
        toast("اطلاعات ذخیره شد. " + missingMessage(state.profile));
      }
    } catch (error) {
      toast(error.message);
    }
  });

  /* ---------------- آدرس‌ها ---------------- */

  function openAddressForm(address) {
    addressForm.hidden = false;
    addressError.hidden = true;

    if (address) {
      state.editingId = address.id;
      provinceInput.value = address.province || "";
      cityInput.value = address.city || "";
      document.getElementById("street").value = address.street || "";
      document.getElementById("plaque").value = address.plaque || "";
      document.getElementById("floor").value = address.floor || "";
      document.getElementById("postalCode").value = address.postalCode || "";
      provinceInput.dispatchEvent(new Event("input"));
      cityInput.value = address.city || "";
    } else {
      state.editingId = null;
      addressForm.reset();
    }

    provinceInput.focus();
  }

  document.getElementById("addAddressBtn").addEventListener("click", function () {
    openAddressForm(null);
  });

  document.getElementById("cancelAddress").addEventListener("click", function () {
    addressForm.hidden = true;
    addressForm.reset();
    state.editingId = null;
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

    var editing = state.editingId;
    var url = editing
      ? "/api/me/addresses/" + encodeURIComponent(editing)
      : "/api/me/addresses";

    try {
      var response = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload)
      });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "ثبت نشد.");
      state.profile = result.profile;
      state.editingId = null;
      addressForm.reset();
      addressForm.hidden = true;
      render();
      toast(editing ? "آدرس ویرایش شد." : "آدرس ثبت شد.");
    } catch (error) {
      addressError.textContent = error.message;
      addressError.hidden = false;
    }
  });

  addressList.addEventListener("click", async function (event) {
    var target = event.target;
    if (!target.getAttribute) return;

    var editId = target.getAttribute("data-edit");
    if (editId) {
      var list = (state.profile && state.profile.addresses) || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === editId) {
          openAddressForm(list[i]);
          break;
        }
      }
      return;
    }

    var delId = target.getAttribute("data-del");
    if (!delId) return;

    try {
      var response = await fetch("/api/me/addresses/" + encodeURIComponent(delId), {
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
    bubble.textContent = missingMessage(state.profile);
    bubble.hidden = false;
    setTimeout(function () {
      bubble.hidden = true;
    }, 4200);
  }

  setInterval(showBubble, 20000);
  setTimeout(showBubble, 2500);

  /* ---------------- تنظیمات ---------------- */

  function toLocalInput(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    var pad = function (n) {
      return String(n).padStart(2, "0");
    };
    return (
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      "T" +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes())
    );
  }

  function openSettings() {
    festError.hidden = true;
    settingsSheet.hidden = false;

    fetch("/api/festival")
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        var f = (data && data.festival) || {};
        document.getElementById("festTitle").value = f.title || "";
        document.getElementById("festPercent").value = f.percent || "";
        document.getElementById("festEnds").value = toLocalInput(f.ends_at);
      })
      .catch(function () {
        /* بی‌اهمیت */
      });
  }

  document.getElementById("settingsBtn").addEventListener("click", openSettings);

  document.getElementById("settingsClose").addEventListener("click", function () {
    settingsSheet.hidden = true;
  });

  settingsSheet.addEventListener("click", function (event) {
    if (event.target === settingsSheet) settingsSheet.hidden = true;
  });

  document.getElementById("festSave").addEventListener("click", async function () {
    festError.hidden = true;

    var title = document.getElementById("festTitle").value.trim() || "جشنواره";
    var percent = Number(document.getElementById("festPercent").value);
    var endsValue = document.getElementById("festEnds").value;

    if (!endsValue) {
      festError.textContent = "تاریخ پایان را انتخاب کنید.";
      festError.hidden = false;
      return;
    }

    try {
      var response = await fetch("/api/festival", {
        method: "PUT",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          enabled: true,
          title: title,
          percent: percent,
          ends_at: new Date(endsValue).toISOString()
        })
      });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "ذخیره نشد.");
      toast("جشنواره فعال شد.");
      settingsSheet.hidden = true;
    } catch (error) {
      festError.textContent = error.message;
      festError.hidden = false;
    }
  });

  document.getElementById("festStop").addEventListener("click", async function () {
    try {
      var response = await fetch("/api/festival", { method: "DELETE" });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "لغو نشد.");
      toast("جشنواره لغو شد.");
      settingsSheet.hidden = true;
    } catch (error) {
      festError.textContent = error.message;
      festError.hidden = false;
    }
  });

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
