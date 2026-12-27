# taghino-shop

فروشگاه طاقینو روی یک Worker کاملاً جدید — جدا از پروژهٔ فعلی.

## ساختار پروژه

```
taghino-shop/
├─ wrangler.toml        تنظیمات Worker
├─ package.json
├─ src/index.js         API فروشگاه
├─ data/seed.json       محصولات (از کلون محلی کپی می‌شود)
└─ public/              رابط کاربری (از کلون محلی کپی می‌شود)
```

## مرحله ۱ — ساخت فضای KV

1. داشبورد Cloudflare → **Workers & Pages** → از منوی چپ **KV**
2. **Create instance**
3. نام: `taghino-shop-kv`
4. **Create**
5. شناسهٔ نمایش‌داده‌شده (رشتهٔ ۳۲ کاراکتری) را کپی کنید
6. در `wrangler.toml` جای `PUT_KV_ID_HERE` بگذارید

## مرحله ۲ — ساخت مخزن گیت‌هاب

1. github.com → **New repository**
2. نام: `taghino-shop`
3. **Private** یا **Public** — فرقی ندارد
4. **Create repository**
5. دستورهای نمایش‌داده‌شده را بزنید، یا:

```
git init
git add .
git commit -m "init"
git branch -M main
git remote add origin https://github.com/USERNAME/taghino-shop.git
git push -u origin main
```

## مرحله ۳ — اتصال به Cloudflare

1. داشبورد → **Workers & Pages** → **Create**
2. تب **Workers** → **Connect to Git**
3. مخزن `taghino-shop` را انتخاب کنید
4. **Begin setup**
5. Build command را خالی بگذارید
6. Deploy command: `npx wrangler deploy`
7. **Deploy**

از این به بعد هر `git push` روی `main` خودکار دیپلوی می‌شود.

## مرحله ۴ — تست

آدرس Worker را باز کنید (چیزی مثل `taghino-shop.USERNAME.workers.dev`).

- فروشگاه با محصولات
- علاقه‌مندی، مقایسه، سبد خرید
- آیکون ⚙ برای تنظیمات جشنواره

## دیپلوی دستی (بدون گیت‌هاب)

```
npm install
npx wrangler login
npx wrangler deploy
```

## نکته

این Worker کاملاً مستقل است: محصولات از `data/seed.json` خوانده می‌شوند و
وضعیت کاربر در KV ذخیره می‌شود. به دیتابیس یا Worker فعلی `taghino-api`
هیچ دسترسی و وابستگی ندارد.
