(function () {
  "use strict";

  var sheet = document.getElementById("sheet");
  var form = document.getElementById("authForm");
  var sheetTitle = document.getElementById("sheetTitle");
  var nameField = document.getElementById("nameField");
  var submitBtn = document.getElementById("submitBtn");
  var switchMode = document.getElementById("switchMode");
  var formError = document.getElementById("formError");
  var toastBox = document.getElementById("toast");

  var mode = "login";
  var toastTimer = null;

  function toast(text) {
    toastBox.textContent = text;
    toastBox.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastBox.hidden = true;
    }, 2800);
  }

  function openSheet(nextMode) {
    mode = nextMode || "login";
    var isRegister = mode === "register";
    sheetTitle.textContent = isRegister ? "ثبت نام در طاقینو" : "ورود با رمز عبور";
    nameField.hidden = !isRegister;
    submitBtn.textContent = isRegister ? "ثبت نام" : "ورود";
    switchMode.textContent = isRegister ? "قبلاً ثبت نام کرده‌ام" : "ثبت نام کنید";
    formError.hidden = true;
    sheet.hidden = false;
  }

  function closeSheet() {
    sheet.hidden = true;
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

  /* ---------------- ورود / ثبت‌نام ---------------- */

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    formError.hidden = true;

    var data = new FormData(form);
    var payload = {
      mobile: String(data.get("mobile") || "").trim(),
      password: String(data.get("password") || "")
    };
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

      if (!response.ok || !result.ok) {
        throw new Error(result.error || "عملیات ناموفق بود.");
      }

      if (result.token) localStorage.setItem("taghino.session", result.token);
      localStorage.setItem("taghino.bio", "1");
      location.replace("/");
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
      location.replace("/");
    } catch (error) {
      toast("ورود با اثر انگشت انجام نشد. با رمز عبور وارد شوید.");
      openSheet("login");
    }
  });

  /* ---------------- شبکه‌های اجتماعی ---------------- */

  var socials = document.querySelectorAll(".social");
  for (var i = 0; i < socials.length; i++) {
    socials[i].addEventListener("click", function (event) {
      var kind = event.currentTarget.getAttribute("data-social");
      if (kind === "phone") {
        openSheet("login");
        return;
      }
      toast("ورود با " + (kind === "google" ? "گوگل" : "تلگرام") + " به‌زودی فعال می‌شود.");
    });
  }
})();
