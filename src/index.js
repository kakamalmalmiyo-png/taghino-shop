import PRODUCTS from "../data/seed.json";

const MAX_COMPARE = 3;
const SESSION_COOKIE = "taghino_session";
const SESSION_DAYS = 30;

/* ------------------------------------------------------------------ */
/* کمکی‌ها                                                             */
/* ------------------------------------------------------------------ */

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers
    }
  });
}

function randomId(bytes = 24) {
  const buffer = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(buffer)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeMobile(value) {
  return String(value || "")
    .replace(/[^\d]/g, "")
    .replace(/^0+/, "");
}

async function hashPassword(password, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits"
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: encoder.encode(salt), iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return "";
}

function bearer(request) {
  const header = request.headers.get("authorization") || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

function sessionToken(request) {
  return getCookie(request, SESSION_COOKIE) || bearer(request);
}

/* نشست‌های قدیمی فیلد userKey ندارند؛ از mobile بازسازی می‌شود */
function resolveUserKey(session) {
  if (!session) return "";
  if (session.userKey) return session.userKey;
  if (session.mobile) return "user:" + session.mobile;
  return "";
}

async function currentUser(request, env) {
  const token = sessionToken(request);
  if (!token) return null;
  const raw = await env.SHOP_KV.get("session:" + token);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    const userKey = resolveUserKey(session);
    if (!userKey) return null;
    const userRaw = await env.SHOP_KV.get(userKey);
    if (!userRaw) return null;
    const user = JSON.parse(userRaw);
    return {
      id: user.id,
      mobile: user.mobile || "",
      email: user.email || "",
      fullName: user.fullName || "",
      provider: user.provider || "mobile",
      hasPassword: Boolean(user.hash)
    };
  } catch {
    return null;
  }
}

async function createSession(env, user, userKey) {
  const token = randomId(24);
  await env.SHOP_KV.put(
    "session:" + token,
    JSON.stringify({ userKey, userId: user.id, createdAt: Date.now() })
  );
  return token;
}

const DEFAULT_SETTINGS = {
  phone: "09991919969",
  bale: "https://web.bale.ai/@ADAM313"
};

async function getSettings(env) {
  const saved = await readState(env, "settings", null);
  return { ...DEFAULT_SETTINGS, ...(saved || {}) };
}

function sessionCookie(token) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

async function readState(env, key, fallback) {
  const raw = await env.SHOP_KV.get(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeState(env, key, value) {
  await env.SHOP_KV.put(key, JSON.stringify(value));
}

function festivalState(f) {
  const ends = f && f.ends_at ? new Date(f.ends_at).getTime() : 0;
  const active = Boolean(f && f.enabled) && Number(f.percent) > 0 && ends > Date.now();
  return {
    enabled: Boolean(f && f.enabled),
    active,
    title: (f && f.title) || "",
    percent: active ? Number(f.percent) : 0,
    ends_at: (f && f.ends_at) || null,
    image: (f && f.image) || null
  };
}

function byId(id) {
  return PRODUCTS.find((p) => String(p.id) === String(id));
}

async function getProfile(env, userKey) {
  const saved = await readState(env, "profile:" + userKey, null);
  return (
    saved || {
      fullName: "",
      username: "",
      phone: "",
      email: "",
      firstName: "",
      lastName: "",
      nationalId: "",
      birthDate: "",
      addresses: [],
      completed: false
    }
  );
}

async function sessionOf(request, env) {
  const token = sessionToken(request);
  if (!token) return null;
  const raw = await env.SHOP_KV.get("session:" + token);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    const userKey = resolveUserKey(session);
    if (!userKey) return null;
    session.userKey = userKey;
    return session;
  } catch {
    return null;
  }
}

const GEO = [
  { name: "تهران", cities: ["تهران", "اسلامشهر", "شهریار", "ورامین", "رباطکریم", "پاکدشت", "قرچک", "پردیس", "دماوند", "فیروزکوه"] },
  { name: "البرز", cities: ["کرج", "فردیس", "نظرآباد", "هشتگرد", "اشتهارد", "طالقان", "محمدشهر"] },
  { name: "اصفهان", cities: ["اصفهان", "کاشان", "خمینیشهر", "نجفآباد", "شهرضا", "شاهینشهر", "گلپایگان", "اردستان"] },
  { name: "خراسان رضوی", cities: ["مشهد", "نیشابور", "سبزوار", "تربت حیدریه", "قوچان", "کاشمر", "گناباد", "چناران"] },
  { name: "فارس", cities: ["شیراز", "مرودشت", "کازرون", "جهرم", "فسا", "داراب", "آباده", "لار"] },
  { name: "خوزستان", cities: ["اهواز", "آبادان", "خرمشهر", "دزفول", "اندیمشک", "بهبهان", "ماهشهر", "شوشتر"] },
  { name: "آذربایجان شرقی", cities: ["تبریز", "مراغه", "مرند", "میانه", "اهر", "بناب", "سراب", "شبستر"] },
  { name: "آذربایجان غربی", cities: ["ارومیه", "خوی", "میاندوآب", "مهاباد", "بوکان", "سلماس", "نقده", "پیرانشهر"] },
  { name: "گیلان", cities: ["رشت", "بندر انزلی", "لاهیجان", "آستارا", "لنگرود", "تالش", "رودسر", "فومن"] },
  { name: "مازندران", cities: ["ساری", "بابل", "آمل", "قائمشهر", "بهشهر", "چالوس", "نوشهر", "رامسر", "تنکابن"] },
  { name: "کرمان", cities: ["کرمان", "رفسنجان", "سیرجان", "بم", "جیرفت", "بردسیر", "کهنوج"] },
  { name: "کرمانشاه", cities: ["کرمانشاه", "اسلامآباد غرب", "هرسین", "سنقر", "پاوه", "کنگاور", "جوانرود"] },
  { name: "گلستان", cities: ["گرگان", "گنبد کاووس", "علیآباد", "بندر ترکمن", "آققلا", "کردکوی", "مینودشت"] },
  { name: "همدان", cities: ["همدان", "ملایر", "نهاوند", "تویسرکان", "اسدآباد", "بهار", "کبودراهنگ"] },
  { name: "مرکزی", cities: ["اراک", "ساوه", "خمین", "محلات", "دلیجان", "شازند", "تفرش"] },
  { name: "قم", cities: ["قم", "قنوات", "جعفریه", "دستجرد", "سلفچگان"] },
  { name: "قزوین", cities: ["قزوین", "الوند", "تاکستان", "آبیک", "بوئینزهرا", "محمدیه"] },
  { name: "یزد", cities: ["یزد", "میبد", "اردکان", "بافق", "مهریز", "ابرکوه", "تفت"] },
  { name: "هرمزگان", cities: ["بندرعباس", "قشم", "میناب", "بندر لنگه", "کیش", "رودان", "پارسیان"] },
  { name: "سیستان و بلوچستان", cities: ["زاهدان", "چابهار", "زابل", "ایرانشهر", "سراوان", "خاش", "کنارک"] },
  { name: "کردستان", cities: ["سنندج", "سقز", "مریوان", "بانه", "قروه", "بیجار", "کامیاران"] },
  { name: "لرستان", cities: ["خرمآباد", "بروجرد", "دورود", "الیگودرز", "کوهدشت", "نورآباد", "ازنا"] },
  { name: "بوشهر", cities: ["بوشهر", "برازجان", "گناوه", "کنگان", "دیر", "خورموج", "جم"] },
  { name: "اردبیل", cities: ["اردبیل", "پارسآباد", "خلخال", "مشکینشهر", "گرمی", "بیلهسوار", "نمین"] },
  { name: "زنجان", cities: ["زنجان", "ابهر", "خرمدره", "قیدار", "هیدج", "صائینقلعه"] },
  { name: "سمنان", cities: ["سمنان", "شاهرود", "گرمسار", "مهدیشهر", "دامغان", "میامی"] },
  { name: "چهارمحال و بختیاری", cities: ["شهرکرد", "بروجن", "فارسان", "لردگان", "سامان", "اردل"] },
  { name: "کهگیلویه و بویراحمد", cities: ["یاسوج", "دوگنبدان", "دهدشت", "سیسخت", "لیکک"] },
  { name: "ایلام", cities: ["ایلام", "دهلران", "آبدانان", "ایوان", "مهران", "درهشهر"] },
  { name: "خراسان شمالی", cities: ["بجنورد", "شیروان", "اسفراین", "آشخانه", "گرمه", "جاجرم"] },
  { name: "خراسان جنوبی", cities: ["بیرجند", "قائن", "فردوس", "نهبندان", "بشرویه", "سربیشه"] }
];

/* ------------------------------------------------------------------ */
/* Worker                                                              */
/* ------------------------------------------------------------------ */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    const method = request.method;

    /* ---------------- صفحهٔ ورود ---------------- */

    if (path === "/login.html" || path === "/login") {
      return env.ASSETS.fetch(request);
    }

    if (path === "/profile.html" || path === "/profile") {
      const session = await sessionOf(request, env);
      if (!session) return Response.redirect(new URL("/login.html", url).toString(), 302);
      return env.ASSETS.fetch(request);
    }

    if (path === "/orders.html" || path === "/orders") {
      const session = await sessionOf(request, env);
      if (!session) return Response.redirect(new URL("/login.html", url).toString(), 302);
      return env.ASSETS.fetch(request);
    }

    if (path === "/messages.html" || path === "/messages") {
      const session = await sessionOf(request, env);
      if (!session) return Response.redirect(new URL("/login.html", url).toString(), 302);
      return env.ASSETS.fetch(request);
    }

    /* ---------------- محافظ صفحهٔ اصلی ---------------- */

    if (path === "/" || path === "/index.html") {
      const user = await currentUser(request, env);
      if (!user) return Response.redirect(new URL("/login.html", url).toString(), 302);

      const assetResponse = await env.ASSETS.fetch(request);
      const html = await assetResponse.text();
      const injected = html.includes("/nav.js")
        ? html
        : html.replace("</body>", '<script src="/nav.js"></script></body>');

      return new Response(injected, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store"
        }
      });
    }

    /* ---------------- API ---------------- */

    if (!path.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    /* ثبت‌نام */
    if (path === "/api/auth/register" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const mobile = normalizeMobile(body.mobile);
      const password = String(body.password || "");
      const fullName = String(body.fullName || "").trim();

      if (mobile.length < 10) return json({ ok: false, error: "شماره موبایل معتبر نیست." }, 400);
      if (password.length < 6) {
        return json({ ok: false, error: "رمز عبور باید حداقل ۶ نویسه باشد." }, 400);
      }
      const existingUser = await env.SHOP_KV.get("user:" + mobile);
      const existingPhone = await env.SHOP_KV.get("phone:" + mobile);

      if (existingUser || existingPhone) {
        return json(
          {
            ok: false,
            error: "این شماره قبلاً ثبت شده است. لطفاً از قسمت ورود استفاده کنید."
          },
          409
        );
      }

      const salt = randomId(16);
      const hash = await hashPassword(password, salt);
      const user = {
        id: randomId(12),
        mobile,
        fullName,
        salt,
        hash,
        createdAt: new Date().toISOString()
      };
      await env.SHOP_KV.put("user:" + mobile, JSON.stringify(user));
      await env.SHOP_KV.put("phone:" + mobile, "user:" + mobile);

      const token = await createSession(env, user, "user:" + mobile);
      return json(
        { ok: true, token, user: { id: user.id, mobile, fullName } },
        200,
        { "set-cookie": sessionCookie(token) }
      );
    }

    /* ورود */
    if (path === "/api/auth/login" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const identifier = String(body.identifier || body.mobile || body.username || "").trim();
      const password = String(body.password || "");

      if (!identifier) {
        return json({ ok: false, error: "شماره موبایل یا نام کاربری را وارد کنید." }, 400);
      }

      let userKey = "";
      const looksLikeUsername = /^[A-Za-z0-9_]{4,24}$/.test(identifier) && /[A-Za-z_]/.test(identifier);

      if (looksLikeUsername) {
        const mapped = await env.SHOP_KV.get("username:" + identifier);
        if (mapped) userKey = mapped;
      } else {
        const mobile = normalizeMobile(identifier);
        if (mobile) {
          // شماره ممکن است در پروفایل یک حساب گوگل ثبت شده باشد
          const mapped = await env.SHOP_KV.get("phone:" + mobile);
          userKey = mapped || "user:" + mobile;
        }
      }

      if (!userKey) {
        return json({ ok: false, error: "کاربری با این مشخصات پیدا نشد." }, 401);
      }

      const raw = await env.SHOP_KV.get(userKey);
      if (!raw) return json({ ok: false, error: "کاربری با این مشخصات پیدا نشد." }, 401);

      const user = JSON.parse(raw);

      if (!user.hash) {
        return json(
          { ok: false, error: "برای این حساب رمزی تعیین نشده است. با گوگل وارد شوید." },
          401
        );
      }

      const hash = await hashPassword(password, user.salt);
      if (hash !== user.hash) return json({ ok: false, error: "رمز عبور اشتباه است." }, 401);

      const token = await createSession(env, user, userKey);
      return json(
        {
          ok: true,
          token,
          user: { id: user.id, mobile: user.mobile || "", email: user.email || "", fullName: user.fullName || "" }
        },
        200,
        { "set-cookie": sessionCookie(token) }
      );
    }

    /* ورود با گوگل — شروع */
    if (path === "/api/auth/google" && method === "GET") {
      const clientId = env.GOOGLE_CLIENT_ID;
      if (!clientId) {
        return json({ ok: false, error: "ورود با گوگل هنوز پیکربندی نشده است." }, 500);
      }

      const redirectUri = new URL("/api/auth/google/callback", url).toString();
      const state = randomId(16);
      const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      authUrl.searchParams.set("client_id", clientId);
      authUrl.searchParams.set("redirect_uri", redirectUri);
      authUrl.searchParams.set("response_type", "code");
      authUrl.searchParams.set("scope", "openid email profile");
      authUrl.searchParams.set("state", state);
      authUrl.searchParams.set("prompt", "select_account");

      return new Response(null, {
        status: 302,
        headers: {
          location: authUrl.toString(),
          "set-cookie": `taghino_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`
        }
      });
    }

    /* ورود با گوگل — بازگشت */
    if (path === "/api/auth/google/callback" && method === "GET") {
      const clientId = env.GOOGLE_CLIENT_ID;
      const clientSecret = env.GOOGLE_CLIENT_SECRET;
      const failUrl = new URL("/login.html?error=google", url).toString();

      if (!clientId || !clientSecret) return Response.redirect(failUrl, 302);

      const code = url.searchParams.get("code") || "";
      const state = url.searchParams.get("state") || "";
      const savedState = getCookie(request, "taghino_oauth_state");

      if (!code || !state || state !== savedState) return Response.redirect(failUrl, 302);

      const redirectUri = new URL("/api/auth/google/callback", url).toString();

      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code"
        })
      });

      if (!tokenResponse.ok) return Response.redirect(failUrl, 302);
      const tokens = await tokenResponse.json();

      const infoResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
        headers: { authorization: "Bearer " + tokens.access_token }
      });

      if (!infoResponse.ok) return Response.redirect(failUrl, 302);
      const info = await infoResponse.json();

      const email = String(info.email || "").toLowerCase();
      if (!email) return Response.redirect(failUrl, 302);

      const reservedBy = await env.SHOP_KV.get("email:" + email);
      if (reservedBy && reservedBy !== "emailuser:" + email) {
        return Response.redirect(new URL("/login.html?error=email_used", url).toString(), 302);
      }

      let userRaw = await env.SHOP_KV.get("emailuser:" + email);
      let user;
      if (userRaw) {
        user = JSON.parse(userRaw);
      } else {
        user = {
          id: randomId(12),
          email,
          mobile: "",
          fullName: info.name || email.split("@")[0],
          provider: "google",
          createdAt: new Date().toISOString()
        };
        await env.SHOP_KV.put("emailuser:" + email, JSON.stringify(user));
      }

      await env.SHOP_KV.put("email:" + email, "emailuser:" + email);

      const token = await createSession(env, user, "emailuser:" + email);
      const profile = await getProfile(env, "emailuser:" + email);
      const target = profile.completed ? "/" : "/profile.html";

      return new Response(null, {
        status: 302,
        headers: { location: target, "set-cookie": sessionCookie(token) }
      });
    }

    /* ورود با ایمیل — درخواست کد */
    if (path === "/api/auth/email/request" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        return json({ ok: false, error: "آدرس ایمیل معتبر نیست." }, 400);
      }
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await env.SHOP_KV.put(
        "emailcode:" + email,
        JSON.stringify({ code, expires: Date.now() + 10 * 60 * 1000 }),
        { expirationTtl: 600 }
      );
      return json({ ok: true, devCode: code });
    }

    /* ورود با ایمیل — تأیید کد */
    if (path === "/api/auth/email/verify" && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || "").trim().toLowerCase();
      const code = String(body.code || "").trim();

      const raw = await env.SHOP_KV.get("emailcode:" + email);
      if (!raw) return json({ ok: false, error: "کد منقضی شده است. دوباره درخواست کنید." }, 400);

      const record = JSON.parse(raw);
      if (record.code !== code) return json({ ok: false, error: "کد وارد شده درست نیست." }, 401);

      await env.SHOP_KV.delete("emailcode:" + email);

      let userRaw = await env.SHOP_KV.get("emailuser:" + email);
      let user;
      if (userRaw) {
        user = JSON.parse(userRaw);
      } else {
        user = {
          id: randomId(12),
          email,
          mobile: "",
          fullName: email.split("@")[0],
          provider: "email",
          createdAt: new Date().toISOString()
        };
        await env.SHOP_KV.put("emailuser:" + email, JSON.stringify(user));
      }

      const token = await createSession(env, user, "emailuser:" + email);
      return json(
        { ok: true, token, user: { id: user.id, email: user.email, fullName: user.fullName } },
        200,
        { "set-cookie": sessionCookie(token) }
      );
    }

    /* تنظیمات ورود */
    if (path === "/api/settings" && method === "GET") {
      return json({ settings: await getSettings(env) });
    }

    /* نشست */
    if (path === "/api/auth/session" && method === "GET") {
      const user = await currentUser(request, env);
      if (!user) return json({ ok: false, error: "unauthorized" }, 401);
      return json({ ok: true, user });
    }

    /* خروج */
    if (path === "/api/auth/logout" && method === "POST") {
      const token = sessionToken(request);
      if (token) await env.SHOP_KV.delete("session:" + token);
      return json({ ok: true }, 200, {
        "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`
      });
    }

    /* ---------------- محصولات ---------------- */

    if (path === "/api/products" && method === "GET") {
      return json({ items: PRODUCTS });
    }

    /* ---------------- بازنشانی کامل (فقط با توکن) ---------------- */

    if (path === "/api/admin/reset" && method === "POST") {
      const provided = request.headers.get("x-reset-token") || "";
      if (!env.RESET_TOKEN || provided !== env.RESET_TOKEN) {
        return json({ ok: false, error: "forbidden" }, 403);
      }

      let deleted = 0;
      let cursor = undefined;

      for (;;) {
        const page = await env.SHOP_KV.list({ cursor });
        for (const key of page.keys) {
          await env.SHOP_KV.delete(key.name);
          deleted++;
        }
        if (page.list_complete) break;
        cursor = page.cursor;
      }

      return json({ ok: true, deleted });
    }

    /* ---------------- سفارش‌ها و پیام‌ها ---------------- */

    if (path === "/api/me/orders" && method === "GET") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const status = String(url.searchParams.get("status") || "");
      const all = await readState(env, "orders:" + session.userKey, []);
      const items = status ? all.filter((o) => o.status === status) : all;
      return json({ ok: true, items });
    }

    if (path === "/api/me/notifications" && method === "GET") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const items = await readState(env, "notifications:" + session.userKey, []);
      return json({ ok: true, items });
    }

    /* ---------------- بنرها ---------------- */

    if (path === "/api/banners" && method === "GET") {
      const banners = await readState(env, "banners", []);
      return json({ banners });
    }

    if (path === "/api/banners" && method === "POST") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);

      const body = await request.json().catch(() => ({}));
      const image = String(body.image || "");
      const link = String(body.link || "").trim();

      if (!image) return json({ ok: false, error: "تصویر بنر لازم است." }, 400);
      if (image.length > 3000000) return json({ ok: false, error: "حجم تصویر بیش از حد مجاز است." }, 400);

      const banners = await readState(env, "banners", []);
      banners.push({
        id: randomId(8),
        image,
        link,
        title: String(body.title || "").trim().slice(0, 80),
        createdAt: Date.now()
      });
      await writeState(env, "banners", banners);
      return json({ ok: true, banners });
    }

    const bannerMatch = path.match(/^\/api\/banners\/([^/]+)$/);
    if (bannerMatch && method === "DELETE") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);

      const id = decodeURIComponent(bannerMatch[1]);
      const banners = await readState(env, "banners", []);
      const next = banners.filter((b) => b.id !== id);
      await writeState(env, "banners", next);
      return json({ ok: true, banners: next });
    }

    if (path === "/api/categories" && method === "GET") {
      const types = new Map();

      for (const product of PRODUCTS) {
        const type = product.product_type || "سایر";
        const material = product.material || "سایر";
        if (!types.has(type)) types.set(type, new Map());
        const materials = types.get(type);
        materials.set(material, (materials.get(material) || 0) + 1);
      }

      const categories = Array.from(types.entries()).map(([name, materials]) => {
        const list = Array.from(materials.entries()).map(([material, count]) => ({
          name: material,
          count
        }));
        return {
          name,
          count: list.reduce((sum, item) => sum + item.count, 0),
          materials: list
        };
      });

      categories.sort((a, b) => b.count - a.count);
      return json({ categories });
    }

    const productMatch = path.match(/^\/api\/products\/([^/]+)$/);
    if (productMatch && method === "GET") {
      const item = byId(decodeURIComponent(productMatch[1]));
      if (!item) return json({ ok: false, error: "محصول یافت نشد." }, 404);
      return json({ item });
    }

    /* ---------------- وضعیت کاربر ---------------- */

    if (path === "/api/me" && method === "GET") {
      const session = await sessionOf(request, env);
      if (!session) {
        return json({ favorites: [], compare: [], cartCount: 0, maxCompare: MAX_COMPARE });
      }
      const favorites = await readState(env, "favorites:" + session.userKey, []);
      const compare = await readState(env, "compare:" + session.userKey, []);
      const cart = await readState(env, "cart:" + session.userKey, []);
      return json({ favorites, compare, cartCount: cart.length, maxCompare: MAX_COMPARE });
    }

    /* ---------------- پروفایل ---------------- */

    if (path === "/api/geo" && method === "GET") {
      return json({ provinces: GEO });
    }

    if (path === "/api/username/check" && method === "GET") {
      const username = String(url.searchParams.get("u") || "").trim();
      if (!/^[A-Za-z0-9_]{4,24}$/.test(username)) {
        return json({ ok: true, available: false, reason: "format" });
      }
      const taken = await env.SHOP_KV.get("username:" + username);
      return json({ ok: true, available: !taken });
    }

    if (path === "/api/me/profile" && method === "GET") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const profile = await getProfile(env, session.userKey);
      const user = await currentUser(request, env);

      // ایمیل حساب (گوگل یا ایمیل) همیشه در پروفایل نمایش داده می‌شود
      if (user && user.email && !profile.email) profile.email = user.email;
      if (user && user.mobile && !profile.phone) profile.phone = user.mobile;

      return json({ ok: true, profile, account: user });
    }

    /* تغییر رمز عبور */
    if (path === "/api/me/password" && method === "POST") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);

      const body = await request.json().catch(() => ({}));
      const newPassword = String(body.newPassword || "");
      const currentPassword = String(body.currentPassword || "");

      if (newPassword.length < 6) {
        return json({ ok: false, error: "رمز جدید باید حداقل ۶ نویسه باشد." }, 400);
      }

      const userRaw = await env.SHOP_KV.get(session.userKey);
      if (!userRaw) return json({ ok: false, error: "حساب پیدا نشد." }, 404);
      const user = JSON.parse(userRaw);

      if (user.hash) {
        if (!currentPassword) {
          return json({ ok: false, error: "رمز فعلی را وارد کنید." }, 400);
        }
        const check = await hashPassword(currentPassword, user.salt);
        if (check !== user.hash) {
          return json({ ok: false, error: "رمز فعلی درست نیست." }, 401);
        }
      }

      const salt = randomId(16);
      user.salt = salt;
      user.hash = await hashPassword(newPassword, salt);
      await env.SHOP_KV.put(session.userKey, JSON.stringify(user));

      return json({ ok: true });
    }

    /* حذف حساب کاربری */
    if (path === "/api/me" && method === "DELETE") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);

      const profile = await getProfile(env, session.userKey);
      if (profile.username) await env.SHOP_KV.delete("username:" + profile.username);
      if (profile.nationalId) await env.SHOP_KV.delete("national:" + profile.nationalId);

      await env.SHOP_KV.delete("profile:" + session.userKey);
      await env.SHOP_KV.delete(session.userKey);
      await env.SHOP_KV.delete("session:" + sessionToken(request));

      return json({ ok: true }, 200, {
        "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`
      });
    }

    if (path === "/api/me/profile" && method === "PUT") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);

      const body = await request.json().catch(() => ({}));
      const profile = await getProfile(env, session.userKey);

      const fullName = String(body.fullName || "").trim();
      const username = String(body.username || "").trim();
      const phone = String(body.phone || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const firstName = String(body.firstName || "").trim();
      const lastName = String(body.lastName || "").trim();
      const nationalId = String(body.nationalId || "").trim();
      const birthDate = String(body.birthDate || "").trim();

      if (nationalId && !/^\d{10}$/.test(nationalId)) {
        return json({ ok: false, error: "کد ملی باید ۱۰ رقم باشد." }, 400);
      }

      if (nationalId && nationalId !== profile.nationalId) {
        const takenId = await env.SHOP_KV.get("national:" + nationalId);
        if (takenId && takenId !== session.userKey) {
          return json({ ok: false, error: "این کد ملی قبلاً ثبت شده است." }, 409);
        }
        if (profile.nationalId) await env.SHOP_KV.delete("national:" + profile.nationalId);
        await env.SHOP_KV.put("national:" + nationalId, session.userKey);
      }

      if (username && !/^[A-Za-z0-9_]{4,24}$/.test(username)) {
        return json({ ok: false, error: "نام کاربری باید ۴ تا ۲۴ نویسهٔ انگلیسی باشد." }, 400);
      }

      if (username && username !== profile.username) {
        const taken = await env.SHOP_KV.get("username:" + username);
        if (taken && taken !== session.userKey) {
          return json({ ok: false, error: "این نام کاربری قبلاً انتخاب شده است." }, 409);
        }
        if (profile.username) await env.SHOP_KV.delete("username:" + profile.username);
        await env.SHOP_KV.put("username:" + username, session.userKey);
      }

      // شمارهٔ تماس در هر حسابی که ثبت شود، برای ثبت‌نام‌های بعدی قفل می‌شود
      if (phone) {
        const digits = normalizeMobile(phone);
        const currentDigits = normalizeMobile(profile.phone);

        if (digits && digits !== currentDigits) {
          const takenBy = await env.SHOP_KV.get("phone:" + digits);
          if (takenBy && takenBy !== session.userKey) {
            return json(
              {
                ok: false,
                error: "این شماره قبلاً برای حساب دیگری ثبت شده است."
              },
              409
            );
          }
          if (currentDigits) await env.SHOP_KV.delete("phone:" + currentDigits);
          await env.SHOP_KV.put("phone:" + digits, session.userKey);
        }
      }

      if (fullName) profile.fullName = fullName;
      if (username) profile.username = username;
      if (phone) profile.phone = phone;
      // ایمیل حساب گوگل یا ایمیل، شناسهٔ ورود است و قابل تغییر نیست
      const emailLocked = session.userKey.indexOf("emailuser:") === 0;

      if (email && !emailLocked) {
        const takenEmail = await env.SHOP_KV.get("email:" + email);
        if (takenEmail && takenEmail !== session.userKey) {
          return json(
            { ok: false, error: "این ایمیل قبلاً برای حساب دیگری ثبت شده است." },
            409
          );
        }
        if (profile.email && profile.email !== email) {
          await env.SHOP_KV.delete("email:" + profile.email);
        }
        await env.SHOP_KV.put("email:" + email, session.userKey);
        profile.email = email;
      }
      if (firstName) profile.firstName = firstName;
      if (lastName) profile.lastName = lastName;
      if (nationalId) profile.nationalId = nationalId;
      if (birthDate) profile.birthDate = birthDate;
      profile.completed = Boolean(
        profile.fullName && profile.username && profile.phone && profile.addresses.length
      );

      await writeState(env, "profile:" + session.userKey, profile);
      return json({ ok: true, profile });
    }

    if (path === "/api/me/addresses" && method === "POST") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);

      const body = await request.json().catch(() => ({}));
      const profile = await getProfile(env, session.userKey);

      const address = {
        id: randomId(8),
        province: String(body.province || "").trim(),
        city: String(body.city || "").trim(),
        street: String(body.street || "").trim(),
        plaque: String(body.plaque || "").trim(),
        floor: String(body.floor || "").trim(),
        postalCode: String(body.postalCode || "").trim()
      };

      if (!address.province || !address.city || !address.street || !address.plaque) {
        return json({ ok: false, error: "استان، شهر، خیابان و پلاک الزامی است." }, 400);
      }

      profile.addresses.push(address);
      profile.completed = Boolean(
        profile.fullName && profile.username && profile.phone && profile.addresses.length
      );

      await writeState(env, "profile:" + session.userKey, profile);
      return json({ ok: true, profile });
    }

    const addressMatch = path.match(/^\/api\/me\/addresses\/([^/]+)$/);

    if (addressMatch && method === "PUT") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);

      const body = await request.json().catch(() => ({}));
      const profile = await getProfile(env, session.userKey);
      const id = decodeURIComponent(addressMatch[1]);
      const index = profile.addresses.findIndex((a) => a.id === id);
      if (index === -1) return json({ ok: false, error: "آدرس پیدا نشد." }, 404);

      const current = profile.addresses[index];
      const next = {
        id: current.id,
        province: String(body.province || current.province).trim(),
        city: String(body.city || current.city).trim(),
        street: String(body.street || current.street).trim(),
        plaque: String(body.plaque || current.plaque).trim(),
        floor: body.floor === undefined ? current.floor : String(body.floor).trim(),
        postalCode:
          body.postalCode === undefined ? current.postalCode : String(body.postalCode).trim()
      };

      if (!next.province || !next.city || !next.street || !next.plaque) {
        return json({ ok: false, error: "استان، شهر، خیابان و پلاک الزامی است." }, 400);
      }

      profile.addresses[index] = next;
      await writeState(env, "profile:" + session.userKey, profile);
      return json({ ok: true, profile });
    }

    if (addressMatch && method === "DELETE") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);

      const profile = await getProfile(env, session.userKey);
      const id = decodeURIComponent(addressMatch[1]);
      profile.addresses = profile.addresses.filter((a) => a.id !== id);
      profile.completed = Boolean(
        profile.fullName && profile.username && profile.phone && profile.addresses.length
      );

      await writeState(env, "profile:" + session.userKey, profile);
      return json({ ok: true, profile });
    }

    /* ---------------- علاقه‌مندی ---------------- */

    if (path === "/api/me/favorites" && method === "GET") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const ids = await readState(env, "favorites:" + session.userKey, []);
      return json({ items: ids.map(byId).filter(Boolean) });
    }

    if (path === "/api/me/favorites" && method === "DELETE") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      await writeState(env, "favorites:" + session.userKey, []);
      return json({ ok: true, count: 0 });
    }

    const favMatch = path.match(/^\/api\/me\/favorites\/([^/]+)$/);
    if (favMatch) {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const id = decodeURIComponent(favMatch[1]);
      if (!byId(id)) return json({ ok: false, error: "محصول یافت نشد." }, 404);
      let ids = await readState(env, "favorites:" + session.userKey, []);

      if (method === "POST") {
        if (!ids.includes(id)) ids = [id, ...ids];
      } else if (method === "DELETE") {
        ids = ids.filter((x) => x !== id);
      } else {
        return json({ ok: false, error: "متد مجاز نیست." }, 405);
      }

      await writeState(env, "favorites:" + session.userKey, ids);
      return json({ ok: true, count: ids.length });
    }

    /* ---------------- مقایسه ---------------- */

    if (path === "/api/me/compare" && method === "GET") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const ids = await readState(env, "compare:" + session.userKey, []);
      return json({ items: ids.map(byId).filter(Boolean), max: MAX_COMPARE });
    }

    if (path === "/api/me/compare" && method === "DELETE") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      await writeState(env, "compare:" + session.userKey, []);
      return json({ ok: true, items: [], count: 0 });
    }

    const cmpMatch = path.match(/^\/api\/me\/compare\/([^/]+)$/);
    if (cmpMatch) {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const id = decodeURIComponent(cmpMatch[1]);
      if (!byId(id)) return json({ ok: false, error: "محصول یافت نشد." }, 404);
      let ids = await readState(env, "compare:" + session.userKey, []);

      if (method === "POST") {
        if (!ids.includes(id)) {
          if (ids.length >= MAX_COMPARE) {
            return json({ ok: false, error: "حداکثر ۳ محصول را می‌توانید مقایسه کنید." }, 409);
          }
          ids.push(id);
        }
      } else if (method === "DELETE") {
        ids = ids.filter((x) => x !== id);
      } else {
        return json({ ok: false, error: "متد مجاز نیست." }, 405);
      }

      await writeState(env, "compare:" + session.userKey, ids);
      return json({ ok: true, items: ids, count: ids.length });
    }

    /* ---------------- سبد خرید ---------------- */

    if (path === "/api/me/cart" && method === "GET") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const lines = await readState(env, "cart:" + session.userKey, []);
      const items = lines
        .map((line) => {
          const product = byId(line.productId);
          return product ? { ...line, ...product } : null;
        })
        .filter(Boolean);
      return json({ items });
    }

    if (path === "/api/me/cart" && method === "PUT") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      const body = await request.json().catch(() => ({}));
      const incoming = Array.isArray(body.items) ? body.items : [];
      const normalized = [];

      for (const item of incoming) {
        const product = byId(item.productId);
        if (!product) return json({ ok: false, error: "محصول نامعتبر در سبد خرید." }, 400);
        const unit = item.unit === "roll" ? "roll" : "meter";
        const quantity = Number(item.quantity);
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return json({ ok: false, error: "تعداد نامعتبر است." }, 400);
        }
        normalized.push({
          productId: product.id,
          unit,
          quantity,
          color: String(item.color || "")
        });
      }

      await writeState(env, "cart:" + session.userKey, normalized);
      return json({ ok: true, count: normalized.length });
    }

    if (path === "/api/me/cart" && method === "DELETE") {
      const session = await sessionOf(request, env);
      if (!session) return json({ ok: false, error: "unauthorized" }, 401);
      await writeState(env, "cart:" + session.userKey, []);
      return json({ ok: true, count: 0 });
    }

    /* ---------------- جشنواره ---------------- */

    if (path === "/api/festival" && method === "GET") {
      const f = await readState(env, "festival", null);
      return json({ festival: festivalState(f) });
    }

    if (path === "/api/festival" && method === "PUT") {
      const body = await request.json().catch(() => ({}));
      const percent = Math.round(Number(body.percent));
      if (!Number.isFinite(percent) || percent < 1 || percent > 90) {
        return json({ ok: false, error: "درصد تخفیف باید بین ۱ تا ۹۰ باشد." }, 400);
      }
      const endsAt = body.ends_at ? new Date(body.ends_at) : null;
      if (!endsAt || Number.isNaN(endsAt.getTime()) || endsAt.getTime() <= Date.now()) {
        return json({ ok: false, error: "تاریخ پایان معتبر نیست." }, 400);
      }
      await writeState(env, "festival", {
        enabled: body.enabled !== false,
        title: String(body.title || "جشنواره").slice(0, 120),
        percent,
        ends_at: endsAt.toISOString(),
        image: body.image ? String(body.image) : null
      });
      return json({ ok: true });
    }

    if (path === "/api/festival" && method === "DELETE") {
      await writeState(env, "festival", null);
      return json({ ok: true });
    }

    return json({ ok: false, error: "مسیر یافت نشد." }, 404);
  }
};
