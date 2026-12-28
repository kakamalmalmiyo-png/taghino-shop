(function () {
  "use strict";

  var state = {
    profile: null,
    account: null,
    geo: [],
    usernameOk: false,
    editingId: null,
    renderedOnce: false
  };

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

  var addressList = document.getElementById("addressList");
  var addressForm = document.getElementById("addressForm");
  var addressError = document.getElementById("addressError");

  var addressState = { province: "", city: "" };
  var provinceBtn = document.getElementById("provinceBtn");
  var cityBtn = document.getElementById("cityBtn");
  var provinceValue = document.getElementById("provinceValue");
  var cityValue = document.getElementById("cityValue");

  var picker = document.getElementById("pfPicker");
  var pickerTitle = document.getElementById("pfPickerTitle");
  var pickerSearch = document.getElementById("pfPickerSearch");
  var pickerList = document.getElementById("pfPickerList");
  var pickerOptions = [];
  var pickerCallback = null;

  var passwordSheet = document.getElementById("passwordSheet");
  var passwordError = document.getElementById("passwordError");
  var settingsSheet = document.getElementById("settingsSheet");
  var festError = document.getElementById("festError");
  var toastBox = document.getElementById("toast");

  /* قفل کردن صفحهٔ زیرین وقتی شیتی باز است */
  function syncLock() {
    var open =
      document.querySelector(".pf-sheet:not([hidden])") ||
      document.querySelector(".pf-picker:not([hidden])");
    document.body.classList.toggle("tg-locked", Boolean(open));
  }

  var lockObserver = new MutationObserver(syncLock);
  var sheetNodes = document.querySelectorAll(".pf-sheet");
  for (var s = 0; s < sheetNodes.length; s++) {
    lockObserver.observe(sheetNodes[s], { attributes: true, attributeFilter: ["hidden"] });
  }

  /* ---------------- تاریخ شمسی ---------------- */

  var JALALI_MONTHS = [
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

  function gregorianToJalali(gy, gm, gd) {
    var gDays = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    var jy = gy <= 1600 ? 0 : 979;
    gy -= gy <= 1600 ? 621 : 1600;
    var gy2 = gm > 2 ? gy + 1 : gy;
    var days =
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
    var jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    var jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
    return { jy: jy, jm: jm, jd: jd };
  }

  function jalaliToGregorian(jy, jm, jd) {
    var gy = jy > 979 ? 1600 : 621;
    jy -= jy > 979 ? 979 : 0;
    var days =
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
    var gd = days + 1;
    var leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
    var monthDays = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var gm = 1;
    for (; gm <= 12 && gd > monthDays[gm]; gm++) gd -= monthDays[gm];
    return { gy: gy, gm: gm, gd: gd };
  }

  function jalaliMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    var g = jalaliToGregorian(jy, 12, 30);
    var back = gregorianToJalali(g.gy, g.gm, g.gd);
    return back.jm === 12 && back.jd === 30 ? 30 : 29;
  }

  function birthText(j) {
    return j.jd + " " + JALALI_MONTHS[j.jm - 1] + " " + j.jy;
  }

  function setBirthDate(iso) {
    var text = document.getElementById("birthDateText");
    if (!text) return;

    if (!iso) {
      state.birth = null;
      text.value = "";
      return;
    }

    var date = new Date(iso);
    if (isNaN(date.getTime())) {
      state.birth = null;
      text.value = "";
      return;
    }

    var j = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
    state.birth = { jy: j.jy, jm: j.jm, jd: j.jd };
    text.value = birthText(state.birth);
  }

  function readBirthDate() {
    if (!state.birth) return "";

    var g = jalaliToGregorian(state.birth.jy, state.birth.jm, state.birth.jd);
    var pad = function (n) {
      return String(n).padStart(2, "0");
    };
    return g.gy + "-" + pad(g.gm) + "-" + pad(g.gd);
  }

  var calView = null;

  function renderCalendar(jy, jm) {
    var box = document.getElementById("birthCalendar");
    if (!box) return;

    calView = { jy: jy, jm: jm };

    var days = jalaliMonthLength(jy, jm);
    var first = jalaliToGregorian(jy, jm, 1);
    var dow = (new Date(first.gy, first.gm - 1, first.gd).getDay() + 1) % 7;

    var html =
      '<div class="pf-cal-head">' +
      '<button type="button" data-cal="prev">‹</button>' +
      "<b>" +
      JALALI_MONTHS[jm - 1] +
      " " +
      jy +
      "</b>" +
      '<button type="button" data-cal="next">›</button>' +
      '</div><div class="pf-cal-grid">';

    var dows = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
    for (var i = 0; i < 7; i++) html += '<span class="pf-cal-dow">' + dows[i] + "</span>";

    for (var e = 0; e < dow; e++) html += '<span class="pf-cal-day is-empty"></span>';

    for (var d = 1; d <= days; d++) {
      var selected =
        state.birth && state.birth.jy === jy && state.birth.jm === jm && state.birth.jd === d;
      html +=
        '<button type="button" class="pf-cal-day' +
        (selected ? " is-selected" : "") +
        '" data-day="' +
        d +
        '">' +
        d +
        "</button>";
    }

    html += "</div>";
    box.innerHTML = html;
  }

  function openCalendar() {
    var box = document.getElementById("birthCalendar");
    if (!box) return;

    if (!box.hidden) {
      box.hidden = true;
      return;
    }

    var now = new Date();
    var today = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    var base = state.birth || { jy: today.jy - 25, jm: 1, jd: 1 };

    renderCalendar(base.jy, base.jm);
    box.hidden = false;
  }

  var birthBtn = document.getElementById("birthDateBtn");
  var birthText = document.getElementById("birthDateText");
  var birthCal = document.getElementById("birthCalendar");

  if (birthBtn) birthBtn.addEventListener("click", openCalendar);
  if (birthText) birthText.addEventListener("click", openCalendar);

  if (birthCal) {
    birthCal.addEventListener("click", function (event) {
      var target = event.target;
      if (!target.getAttribute) return;

      var nav = target.getAttribute("data-cal");
      if (nav === "prev" || nav === "next") {
        var jy = calView.jy;
        var jm = calView.jm + (nav === "next" ? 1 : -1);
        if (jm < 1) {
          jm = 12;
          jy--;
        }
        if (jm > 12) {
          jm = 1;
          jy++;
        }
        renderCalendar(jy, jm);
        return;
      }

      var day = target.getAttribute("data-day");
      if (day) {
        state.birth = { jy: calView.jy, jm: calView.jm, jd: Number(day) };
        document.getElementById("birthDateText").value = birthText(state.birth);
        birthCal.hidden = true;
      }
    });
  }

  function formatJalali(iso) {
    if (!iso) return "—";
    var date = new Date(iso);
    if (isNaN(date.getTime())) return "—";
    var j = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
    return j.jd + " " + JALALI_MONTHS[j.jm - 1] + " " + j.jy;
  }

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

  /* ---------------- راهنمای گام‌به‌گام ---------------- */

  function switchTab(name) {
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle("is-active", tabs[i].getAttribute("data-tab") === name);
    }
    var panels = document.querySelectorAll(".pf-panel");
    for (var j = 0; j < panels.length; j++) {
      var active = panels[j].getAttribute("data-panel") === name;
      panels[j].classList.toggle("is-active", active);
      panels[j].hidden = !active;
    }
  }

  function guide(element, text, ms) {
    if (!element) return;

    element.classList.add("pf-guide");

    var tip = document.createElement("span");
    tip.className = "pf-guide-tip";
    tip.textContent = text;
    element.appendChild(tip);

    setTimeout(function () {
      element.classList.remove("pf-guide");
      if (tip.parentNode) tip.remove();
    }, ms || 2600);
  }

  function missingMessage(p) {
    if (!p) return "پروفایلت رو تکمیل کن";
    if (!p.fullName) return "نام نمایشی‌ات را وارد کن";
    if (!p.username) return "یک نام کاربری انگلیسی انتخاب کن";
    if (!p.phone) return "شماره تماس را وارد کن";
    if (!p.addresses || !p.addresses.length) return "یک آدرس ثبت کن";
    return "پروفایلت رو تکمیل کن";
  }

  /* ---------------- تب‌ها ---------------- */

  var tabs = document.querySelectorAll(".pf-tab");
  for (var t = 0; t < tabs.length; t++) {
    tabs[t].addEventListener("click", function (event) {
      var name = event.currentTarget.getAttribute("data-tab");
      for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle("is-active", tabs[i] === event.currentTarget);
      }
      var panels = document.querySelectorAll(".pf-panel");
      for (var j = 0; j < panels.length; j++) {
        var active = panels[j].getAttribute("data-panel") === name;
        panels[j].classList.toggle("is-active", active);
        panels[j].hidden = !active;
      }
    });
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
    var a = state.account || {};
    if (!p) return;

    document.getElementById("rowFullName").textContent = p.fullName || "—";
    document.getElementById("rowUsername").textContent = p.username || "—";
    document.getElementById("rowNationalId").textContent = p.nationalId || "—";
    document.getElementById("rowBirthDate").textContent = formatJalali(p.birthDate);
    document.getElementById("rowPhone").textContent = p.phone || a.mobile || "—";
    document.getElementById("rowEmail").textContent = p.email || a.email || "—";

    document.getElementById("emailBadge").textContent = p.email || a.email ? "ثبت شده" : "ثبت نشده";
    document.getElementById("phoneBadge").textContent = p.phone || a.mobile ? "تایید شده" : "ثبت نشده";

    fullNameInput.value = p.fullName || "";
    usernameInput.value = p.username || "";
    document.getElementById("nationalId").value = p.nationalId || "";
    setBirthDate(p.birthDate);
    document.getElementById("phone").value = p.phone || a.mobile || "";

    var emailInput = document.getElementById("email");
    emailInput.value = p.email || a.email || "";

    var emailLocked = a.provider === "google" || a.provider === "email";
    emailInput.readOnly = emailLocked;
    emailInput.style.opacity = emailLocked ? "0.65" : "1";
    emailInput.style.cursor = emailLocked ? "not-allowed" : "text";
    emailInput.title = emailLocked ? "ایمیل حساب گوگل قابل تغییر نیست" : "";

    var emailField = emailInput.closest(".pf-field");
    var oldHint = emailField && emailField.querySelector(".pf-lock-hint");
    if (emailLocked && emailField && !oldHint) {
      var hint = document.createElement("small");
      hint.className = "pf-hint pf-lock-hint";
      hint.textContent = "این ایمیل همان حساب گوگل شماست و قابل تغییر نیست.";
      emailField.appendChild(hint);
    } else if (!emailLocked && oldHint) {
      oldHint.remove();
    }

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

    // اگر اطلاعات شناسایی خالی است، فرم از اول باز باشد
    if (!state.renderedOnce) {
      state.renderedOnce = true;
      var identityEmpty = !p.fullName || !p.username;
      if (identityEmpty) {
        document.getElementById("infoForm").hidden = false;
        document.getElementById("infoDisplay").hidden = true;
        document.getElementById("editInfoBtn").hidden = true;
      }
    }

    var hasPassword = Boolean(a.hasPassword);
    document.getElementById("passwordTitle").textContent = hasPassword
      ? "تغییر رمز عبور"
      : "تعیین رمز عبور";
    document.getElementById("passwordSub").textContent = hasPassword
      ? "********"
      : "هنوز رمزی تعیین نکرده‌اید";
    document.getElementById("currentPasswordField").hidden = !hasPassword;

    document.getElementById("servicesSub").textContent =
      a.provider === "google" ? "گوگل متصل است" : "ورود با موبایل و رمز عبور";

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
      state.account = data.account || null;
      render();

      // راهنمایی رمز عبور وقتی از نوار پایین روی آدمک زده شده
      var params = new URLSearchParams(location.search);
      if (params.get("guide") === "password" && !(state.account && state.account.hasPassword)) {
        switchTab("security");
        setTimeout(function () {
          guide(document.getElementById("changePasswordBtn"), "از اینجا رمزتو تعیین کن", 2800);
        }, 400);
      }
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
    })
    .catch(function () {
      /* بی‌اهمیت */
    });

  /* ---------------- انتخابگر جستجوپذیر ---------------- */

  function renderPickerList(filter) {
    var query = String(filter || "").trim();
    var items = pickerOptions.filter(function (option) {
      return !query || option.indexOf(query) !== -1;
    });

    if (!items.length) {
      pickerList.innerHTML = '<div class="pf-empty">موردی پیدا نشد.</div>';
      return;
    }

    pickerList.innerHTML = items
      .map(function (option) {
        return (
          '<button type="button" class="pf-picker-item" data-value="' +
          esc(option) +
          '">' +
          esc(option) +
          "</button>"
        );
      })
      .join("");
  }

  function openPicker(title, options, callback) {
    pickerTitle.textContent = title;
    pickerOptions = options.slice();
    pickerCallback = callback;
    pickerSearch.value = "";
    renderPickerList("");
    picker.hidden = false;
    syncLock();
    setTimeout(function () {
      pickerSearch.focus();
    }, 60);
  }

  function closePicker() {
    picker.hidden = true;
    pickerCallback = null;
    syncLock();
  }

  pickerSearch.addEventListener("input", function () {
    renderPickerList(pickerSearch.value);
  });

  pickerList.addEventListener("click", function (event) {
    var value = event.target.getAttribute && event.target.getAttribute("data-value");
    if (value === null || value === undefined) return;
    if (pickerCallback) pickerCallback(value);
    closePicker();
  });

  document.getElementById("pfPickerClose").addEventListener("click", closePicker);
  document.querySelector(".pf-picker-backdrop").addEventListener("click", closePicker);

  function citiesOf(provinceName) {
    for (var i = 0; i < state.geo.length; i++) {
      if (state.geo[i].name === provinceName) return state.geo[i].cities || [];
    }
    return [];
  }

  function setProvince(name) {
    addressState.province = name || "";
    provinceValue.textContent = name || "انتخاب استان";
    addressState.city = "";
    cityValue.textContent = "انتخاب شهر";
  }

  function setCity(name) {
    addressState.city = name || "";
    cityValue.textContent = name || "انتخاب شهر";
  }

  provinceBtn.addEventListener("click", function () {
    openPicker(
      "انتخاب استان",
      state.geo.map(function (p) {
        return p.name;
      }),
      setProvince
    );
  });

  cityBtn.addEventListener("click", function () {
    if (!addressState.province) {
      toast("اول استان را انتخاب کنید.");
      return;
    }
    openPicker("انتخاب شهر", citiesOf(addressState.province), setCity);
  });

  /* ---------------- ویرایش اطلاعات ---------------- */

  document.getElementById("editInfoBtn").addEventListener("click", function () {
    document.getElementById("infoDisplay").hidden = true;
    document.getElementById("infoForm").hidden = false;
    document.getElementById("editInfoBtn").hidden = true;
    fullNameInput.focus();
  });

  document.getElementById("cancelInfo").addEventListener("click", function () {
    document.getElementById("infoForm").hidden = true;
    document.getElementById("infoDisplay").hidden = false;
    document.getElementById("editInfoBtn").hidden = false;
    render();
  });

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

  async function saveProfile(payload) {
    var response = await fetch("/api/me/profile", {
      method: "PUT",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(payload)
    });
    var result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || "ذخیره نشد.");
    state.profile = result.profile;
    return result.profile;
  }

  document.getElementById("saveInfo").addEventListener("click", async function () {
    var payload = {
      fullName: fullNameInput.value.trim(),
      username: usernameInput.value.trim(),
      nationalId: document.getElementById("nationalId").value.trim(),
      birthDate: readBirthDate()
    };

    var unchanged = state.profile && payload.username === (state.profile.username || "");
    if (payload.username && !state.usernameOk && !unchanged) {
      toast("نام کاربری معتبر یا آزاد نیست.");
      return;
    }

    try {
      await saveProfile(payload);
      document.getElementById("infoForm").hidden = true;
      document.getElementById("infoDisplay").hidden = false;
      document.getElementById("editInfoBtn").hidden = false;
      render();
      toast("اطلاعات ذخیره شد.");

      // راهنمایی به سمت ثبت آدرس
      if (!state.profile.addresses || !state.profile.addresses.length) {
        switchTab("addresses");
        setTimeout(function () {
          guide(document.getElementById("addAddressBtn"), "از اینجا آدرس ثبت کنید", 2800);
        }, 350);
      }
    } catch (error) {
      toast(error.message);
    }
  });

  document.getElementById("saveContact").addEventListener("click", async function () {
    var payload = {
      phone: document.getElementById("phone").value.trim(),
      email: document.getElementById("email").value.trim()
    };

    try {
      await saveProfile(payload);
      render();
      toast("اطلاعات تماس ذخیره شد.");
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
      setProvince(address.province || "");
      setCity(address.city || "");
      document.getElementById("street").value = address.street || "";
      document.getElementById("plaque").value = address.plaque || "";
      document.getElementById("floor").value = address.floor || "";
      document.getElementById("postalCode").value = address.postalCode || "";
    } else {
      state.editingId = null;
      addressForm.reset();
      setProvince("");
      setCity("");
    }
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

  addressForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    addressError.hidden = true;

    var payload = {
      province: addressState.province,
      city: addressState.city,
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
    var url = editing ? "/api/me/addresses/" + encodeURIComponent(editing) : "/api/me/addresses";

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

  /* ---------------- تغییر رمز ---------------- */

  document.getElementById("changePasswordBtn").addEventListener("click", function () {
    passwordError.hidden = true;
    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("repeatPassword").value = "";
    passwordSheet.hidden = false;
  });

  document.getElementById("passwordClose").addEventListener("click", function () {
    passwordSheet.hidden = true;
  });

  passwordSheet.addEventListener("click", function (event) {
    if (event.target === passwordSheet) passwordSheet.hidden = true;
  });

  document.getElementById("passwordForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    passwordError.hidden = true;

    var current = document.getElementById("currentPassword").value;
    var next = document.getElementById("newPassword").value;
    var repeat = document.getElementById("repeatPassword").value;

    if (next.length < 6) {
      passwordError.textContent = "رمز جدید باید حداقل ۶ نویسه باشد.";
      passwordError.hidden = false;
      return;
    }

    if (next !== repeat) {
      passwordError.textContent = "رمز جدید و تکرار آن یکسان نیستند.";
      passwordError.hidden = false;
      return;
    }

    try {
      var response = await fetch("/api/me/password", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next })
      });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "تغییر رمز ناموفق بود.");
      passwordSheet.hidden = true;
      toast("رمز عبور تغییر کرد.");
      load();
    } catch (error) {
      passwordError.textContent = error.message;
      passwordError.hidden = false;
    }
  });

  /* ---------------- حذف حساب ---------------- */

  document.getElementById("deleteAccountBtn").addEventListener("click", async function () {
    var sure = window.confirm("حساب کاربری شما و همهٔ اطلاعاتش حذف شود؟ این کار برگشت‌پذیر نیست.");
    if (!sure) return;

    try {
      var response = await fetch("/api/me", { method: "DELETE" });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "حذف نشد.");
      location.replace("/login.html");
    } catch (error) {
      toast(error.message);
    }
  });

  /* ---------------- حباب ---------------- */

  var bubbleToggle = false;

  function showBubble() {
    if (!state.profile) return;

    var account = state.account || {};
    var needPassword = !account.hasPassword;
    var incomplete = !state.profile.completed;

    if (!incomplete && !needPassword) return;

    if (needPassword && (!incomplete || bubbleToggle)) {
      bubble.textContent = "برای ورود راحت‌تر رمز عبور ثبت کنید";
    } else {
      bubble.textContent = missingMessage(state.profile);
    }

    bubbleToggle = !bubbleToggle;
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

  var settingsBtn = document.getElementById("settingsBtn");

  if (settingsBtn) settingsBtn.addEventListener("click", function () {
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
  });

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

  /* ---------------- مدیریت بنرها ---------------- */

  var bannersSheet = document.getElementById("bannersSheet");
  var bannerError = document.getElementById("bannerError");
  var bannerList = document.getElementById("bannerList");

  function renderBanners(list) {
    if (!list.length) {
      bannerList.innerHTML = '<div class="pf-empty">هنوز بنری اضافه نشده است.</div>';
      return;
    }

    bannerList.innerHTML = list
      .map(function (banner) {
        return (
          '<div class="pf-banner-item"><img src="' +
          banner.image +
          '" alt=""><div><b>' +
          esc(banner.title || "بدون عنوان") +
          "</b><small>" +
          esc(banner.link || "بدون مسیر") +
          '</small></div><button type="button" data-banner="' +
          esc(banner.id) +
          '">حذف</button></div>'
        );
      })
      .join("");
  }

  function loadBanners() {
    fetch("/api/banners")
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        renderBanners((data && data.banners) || []);
      })
      .catch(function () {
        /* بی‌اهمیت */
      });
  }

  document.getElementById("bannersBtn").addEventListener("click", function () {
    bannerError.hidden = true;
    bannersSheet.hidden = false;
    loadBanners();
  });

  document.getElementById("bannersClose").addEventListener("click", function () {
    bannersSheet.hidden = true;
  });

  bannersSheet.addEventListener("click", function (event) {
    if (event.target === bannersSheet) bannersSheet.hidden = true;
  });

  bannerList.addEventListener("click", async function (event) {
    var id = event.target.getAttribute && event.target.getAttribute("data-banner");
    if (!id) return;

    try {
      var response = await fetch("/api/banners/" + encodeURIComponent(id), { method: "DELETE" });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "حذف نشد.");
      renderBanners(result.banners || []);
      toast("بنر حذف شد.");
    } catch (error) {
      toast(error.message);
    }
  });

  async function compressImage(file, maxWidth, quality) {
    var bitmap = await createImageBitmap(file);
    var scale = Math.min(1, maxWidth / bitmap.width);
    var canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    var q = quality;
    var url = canvas.toDataURL("image/jpeg", q);
    while (url.length > 900000 && q > 0.4) {
      q -= 0.1;
      url = canvas.toDataURL("image/jpeg", q);
    }
    return url;
  }

  document.getElementById("bannerAdd").addEventListener("click", async function () {
    bannerError.hidden = true;

    var fileInput = document.getElementById("bannerFile");
    var file = fileInput.files && fileInput.files[0];
    var link = document.getElementById("bannerLink").value.trim();
    var title = document.getElementById("bannerTitle").value.trim();

    if (!file) {
      bannerError.textContent = "یک تصویر انتخاب کنید.";
      bannerError.hidden = false;
      return;
    }

    try {
      toast("در حال فشرده‌سازی تصویر…");
      var image = await compressImage(file, 1200, 0.82);

      var response = await fetch("/api/banners", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ image: image, link: link, title: title })
      });
      var result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "افزودن نشد.");

      renderBanners(result.banners || []);
      fileInput.value = "";
      document.getElementById("bannerLink").value = "";
      document.getElementById("bannerTitle").value = "";
      toast("بنر اضافه شد.");
    } catch (error) {
      bannerError.textContent = error.message;
      bannerError.hidden = false;
    }
  });

  /* ---------------- خروج ---------------- */

  function doLogout() {
    var done = false;

    function go() {
      if (done) return;
      done = true;
      location.replace("/login.html");
    }

    try {
      fetch("/api/auth/logout", { method: "POST" })
        .catch(function () {
          /* بی‌اهمیت */
        })
        .then(go);
    } catch (error) {
      /* بی‌اهمیت */
    }

    setTimeout(go, 1500);
  }

  document.getElementById("logoutBtn").addEventListener("click", doLogout);
  document.getElementById("logoutRow").addEventListener("click", doLogout);

  load();
})();
