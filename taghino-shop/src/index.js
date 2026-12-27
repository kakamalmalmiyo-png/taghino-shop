import PRODUCTS from "../data/seed.json";

const MAX_COMPARE = 4;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";

    if (!path.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    const method = request.method;

    /* ---------------- محصولات ---------------- */

    if (path === "/api/products" && method === "GET") {
      return json({ items: PRODUCTS });
    }

    const productMatch = path.match(/^\/api\/products\/([^/]+)$/);
    if (productMatch && method === "GET") {
      const item = byId(decodeURIComponent(productMatch[1]));
      if (!item) return json({ ok: false, error: "محصول یافت نشد." }, 404);
      return json({ item });
    }

    /* ---------------- وضعیت کاربر ---------------- */

    if (path === "/api/me" && method === "GET") {
      const favorites = await readState(env, "favorites", []);
      const compare = await readState(env, "compare", []);
      const cart = await readState(env, "cart", []);
      return json({
        favorites,
        compare,
        cartCount: cart.length,
        maxCompare: MAX_COMPARE
      });
    }

    /* ---------------- علاقه‌مندی ---------------- */

    if (path === "/api/me/favorites" && method === "GET") {
      const ids = await readState(env, "favorites", []);
      return json({ items: ids.map(byId).filter(Boolean) });
    }

    const favMatch = path.match(/^\/api\/me\/favorites\/([^/]+)$/);
    if (favMatch) {
      const id = decodeURIComponent(favMatch[1]);
      if (!byId(id)) return json({ ok: false, error: "محصول یافت نشد." }, 404);
      let ids = await readState(env, "favorites", []);

      if (method === "POST") {
        if (!ids.includes(id)) ids = [id, ...ids];
      } else if (method === "DELETE") {
        ids = ids.filter((x) => x !== id);
      } else {
        return json({ ok: false, error: "متد مجاز نیست." }, 405);
      }

      await writeState(env, "favorites", ids);
      return json({ ok: true, count: ids.length });
    }

    /* ---------------- مقایسه ---------------- */

    if (path === "/api/me/compare" && method === "GET") {
      const ids = await readState(env, "compare", []);
      return json({ items: ids.map(byId).filter(Boolean), max: MAX_COMPARE });
    }

    if (path === "/api/me/compare" && method === "DELETE") {
      await writeState(env, "compare", []);
      return json({ ok: true, items: [], count: 0 });
    }

    const cmpMatch = path.match(/^\/api\/me\/compare\/([^/]+)$/);
    if (cmpMatch) {
      const id = decodeURIComponent(cmpMatch[1]);
      if (!byId(id)) return json({ ok: false, error: "محصول یافت نشد." }, 404);
      let ids = await readState(env, "compare", []);

      if (method === "POST") {
        if (!ids.includes(id)) {
          if (ids.length >= MAX_COMPARE) {
            return json({ ok: false, error: "حداکثر ۴ محصول را می‌توانید مقایسه کنید." }, 409);
          }
          ids.push(id);
        }
      } else if (method === "DELETE") {
        ids = ids.filter((x) => x !== id);
      } else {
        return json({ ok: false, error: "متد مجاز نیست." }, 405);
      }

      await writeState(env, "compare", ids);
      return json({ ok: true, items: ids, count: ids.length });
    }

    /* ---------------- سبد خرید ---------------- */

    if (path === "/api/me/cart" && method === "GET") {
      const lines = await readState(env, "cart", []);
      const items = lines
        .map((line) => {
          const product = byId(line.productId);
          return product ? { ...line, ...product } : null;
        })
        .filter(Boolean);
      return json({ items });
    }

    if (path === "/api/me/cart" && method === "PUT") {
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

      await writeState(env, "cart", normalized);
      return json({ ok: true, count: normalized.length });
    }

    if (path === "/api/me/cart" && method === "DELETE") {
      await writeState(env, "cart", []);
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
