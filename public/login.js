(function () {
  "use strict";

  var sheet = document.getElementById("sheet");
  var form = document.getElementById("authForm");
  var sheetTitle = document.getElementById("sheetTitle");
  var nameField = document.getElementById("nameField");
  var submitBtn = document.getElementById("submitBtn");
  var switchMode = document.getElementById("switchMode");
  var formError = document.getElementById("formError");

  var emailSheet = document.getElementById("emailSheet");
  var emailForm = document.getElementById("emailForm");
  var codeField = document.getElementById("codeField");
  var emailNote = document.getElementById("emailNote");
  var emailError = document.getElementById("emailError");
  var emailSend = document.getElementById("emailSend");
  var emailVerify = document.getElementById("emailVerify");

  var toastBox = document.getElementById("toast");
  var mode = "login";
  var toastTimer = null;
  var settings = { phone: "09991919969", bale: "https://web.bale.ai/@ADAM313" };

  if (location.search.indexOf("error=google") !== -1) {
    setTimeout(function () {
      toast("ورود با گوگل انجام نشد. دوباره تلاش کنید.");
    }, 300);
  }

  async function goAfterLogin() {
    try {
      var response = await fetch("/api/me/profile", { headers: { accept: "application/json" } });
      var data = await response.json();
      if (data && data.ok && data.profile && data.profile.completed) {
        location.replace("/");
        return;
      }
    } catch (error) {
      /* بی‌اهمیت */
    }
    location.replace("/profile.html");
  }

  function toast(text) {
    toastBox.textContent = text;
    toastBox.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastBox.hidden = true;
    }, 2800);
  }

  /* ---------------- تنظیمات ---------------- */

  fetch("/api/settings")
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      if (data && data.settings) settings = data.settings;
    })
    .catch(function () {
      /* پیش‌فرض‌ها می‌مانند */
    });

  /* ---------------- فرم ورود / ثبت‌نام ---------------- */

  function openSheet(nextMode) {
    mode = nextMode || "login";
    var isRegister = mode === "register";
    sheetTitle.textContent = isRegister ? "ثبت نام در طاقینو" : "ورود با رمز عبور";
    nameField.hidden = !isRegister;
    submitBtn.textContent = isRegister ? "ثبت نام" : "ورود";
    switchMode.textContent = isRegister ? "قبلاً ثبت نام کرده‌ام" : "ثبت نام کنید";
    formError.hidden = true;

    // انتخاب موبایل/نام کاربری فقط در حالت ورود معنا دارد
    var modeBox = document.getElementById("loginMode");
    if (modeBox) modeBox.hidden = isRegister;
    if (isRegister) applyMode("mobile");

    sheet.hidden = false;
  }

  function closeSheet() {
    sheet.hidden = true;
  }

  /* ---------------- انتخاب موبایل یا نام کاربری ---------------- */

  var loginMode = "mobile";
  var modeButtons = document.querySelectorAll("#loginMode button");

  function applyMode(mode) {
    loginMode = mode;

    for (var i = 0; i < modeButtons.length; i++) {
      modeButtons[i].classList.toggle(
        "is-active",
        modeButtons[i].getAttribute("data-mode") === mode
      );
    }

    var input = document.getElementById("identifier");
    var label = document.getElementById("identifierLabel");

    if (mode === "username") {
      label.textContent = "نام کاربری";
      input.placeholder = "mohsen_rz";
      input.setAttribute("inputmode", "text");
      input.setAttribute("dir", "ltr");
    } else {
      label.textContent = "شماره موبایل";
      input.placeholder = "09xxxxxxxxx";
      input.setAttribute("inputmode", "numeric");
      input.setAttribute("dir", "ltr");
    }
  }

  for (var m = 0; m < modeButtons.length; m++) {
    modeButtons[m].addEventListener("click", function (event) {
      applyMode(event.currentTarget.getAttribute("data-mode"));
    });
  }

  document.getElementById("passBtn").addEventListener("click", function () {
    openSheet("login");
  });

  document.getElementById("registerLink").addEventListener("click", function () {
    openSheet("register");
  });

  document.getElementById("sheetClose").addEventListener("click", closeSheet);

  sheet.addEventListener("click", function (event) {
    if (event.target === sheet) closeSheet();
  });

  switchMode.addEventListener("click", function () {
    openSheet(mode === "login" ? "register" : "login");
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    formError.hidden = true;

    var data = new FormData(form);
    var identifier = String(data.get("identifier") || "").trim();
    var password = String(data.get("password") || "");

    // ثبت‌نام همیشه با شماره موبایل است؛ ورود می‌تواند موبایل یا نام کاربری باشد
    var payload =
      mode === "register"
        ? { mobile: identifier, password: password }
        : { identifier: identifier, password: password };

    if (mode === "register") payload.fullName = String(data.get("fullName") || "").trim();

    submitBtn.disabled = true;

    try {
      var response = await fetch("/api/auth/" + (mode === "register" ? "register" : "login"), {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(payload)
      });
      var result = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || !result.ok) throw new Error(result.error || "عملیات ناموفق بود.");

      if (result.token) localStorage.setItem("taghino.session", result.token);
      localStorage.setItem("taghino.bio", "1");
      goAfterLogin();
    } catch (error) {
      formError.textContent = error.message;
      formError.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });

  /* ---------------- ورود با اثر انگشت ---------------- */

  document.getElementById("bioBtn").addEventListener("click", async function () {
    if (!window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) {
      toast("دستگاه شما از اثر انگشت پشتیبانی نمی‌کند.");
      openSheet("login");
      return;
    }

    var available = false;
    try {
      available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch (error) {
      available = false;
    }

    if (!available) {
      toast("اثر انگشت روی این دستگاه فعال نیست.");
      openSheet("login");
      return;
    }

    if (!localStorage.getItem("taghino.bio")) {
      toast("ابتدا یک بار با رمز عبور وارد شوید تا اثر انگشت فعال شود.");
      openSheet("login");
      return;
    }

    try {
      var challenge = crypto.getRandomValues(new Uint8Array(32));
      var assertion = await navigator.credentials.get({
        publicKey: {
          challenge: challenge,
          timeout: 60000,
          userVerification: "required",
          allowCredentials: []
        }
      });
      if (!assertion) throw new Error("تأیید نشد.");
      goAfterLogin();
    } catch (error) {
      toast("ورود با اثر انگشت انجام نشد. با رمز عبور وارد شوید.");
      openSheet("login");
    }
  });

  /* ---------------- ورود با جیمیل ---------------- */

  function openEmail() {
    emailError.hidden = true;
    emailNote.hidden = true;
    codeField.hidden = true;
    emailVerify.hidden = true;
    emailSend.hidden = false;
    emailSheet.hidden = false;
  }

  function closeEmail() {
    emailSheet.hidden = true;
  }

  document.getElementById("emailClose").addEventListener("click", closeEmail);

  emailSheet.addEventListener("click", function (event) {
    if (event.target === emailSheet) closeEmail();
  });

  emailSend.addEventListener("click", async function () {
    emailError.hidden = true;
    var email = String(new FormData(emailForm).get("email") || "").trim();

    if (!email) {
      emailError.textContent = "آدرس جیمیل را وارد کنید.";
      emailError.hidden = false;
      return;
    }

    emailSend.disabled = true;

    try {
      var response = await fetch("/api/auth/email/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email })
      });
      var result = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || !result.ok) throw new Error(result.error || "ارسال کد ناموفق بود.");

      codeField.hidden = false;
      emailVerify.hidden = false;
      emailSend.hidden = true;

      if (result.devCode) {
        emailNote.textContent = "کد تأیید: " + result.devCode;
        emailNote.hidden = false;
      }
    } catch (error) {
      emailError.textContent = error.message;
      emailError.hidden = false;
    } finally {
      emailSend.disabled = false;
    }
  });

  emailVerify.addEventListener("click", async function () {
    emailError.hidden = true;
    var data = new FormData(emailForm);
    var email = String(data.get("email") || "").trim();
    var code = String(data.get("code") || "").trim();

    if (!code) {
      emailError.textContent = "کد تأیید را وارد کنید.";
      emailError.hidden = false;
      return;
    }

    emailVerify.disabled = true;

    try {
      var response = await fetch("/api/auth/email/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email, code: code })
      });
      var result = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || !result.ok) throw new Error(result.error || "کد تأیید نشد.");

      if (result.token) localStorage.setItem("taghino.session", result.token);
      goAfterLogin();
    } catch (error) {
      emailError.textContent = error.message;
      emailError.hidden = false;
    } finally {
      emailVerify.disabled = false;
    }
  });

  /* ---------------- سه آیکون پایین ---------------- */

  var socials = document.querySelectorAll(".social");
  for (var i = 0; i < socials.length; i++) {
    socials[i].addEventListener("click", function (event) {
      var kind = event.currentTarget.getAttribute("data-social");

      if (kind === "phone") {
        location.href = "tel:" + settings.phone;
        return;
      }

      if (kind === "bale") {
        window.open(settings.bale, "_blank", "noopener");
        return;
      }

      if (kind === "google") {
        location.href = "/api/auth/google";
      }
    });
  }
})();
