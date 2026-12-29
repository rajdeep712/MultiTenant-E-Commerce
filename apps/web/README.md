# Marketly — Frontend

Marketing/landing site for **Marketly**, a free multitenant eCommerce platform.
Built with the **Next.js App Router**, **React 19**, **TypeScript**, **Tailwind CSS v4**,
**shadcn/ui**, and **Framer Motion**.

> This frontend talks to a separate backend API. There is no database in this repository.

## Tech stack

- **Next.js (App Router)** — server components, file-based routing, and the Metadata API for SEO
- **React 19** + **TypeScript**
- **Tailwind CSS v4** (via `@tailwindcss/postcss`)
- **shadcn/ui** (new-york style) + **lucide-react** icons
- **Framer Motion** for the hero ecosystem animation

## Project structure

```
app/
  layout.tsx      Root layout: SEO metadata, fonts, <html>/<body> (server component)
  page.tsx        Home page: composes the landing sections (server component)
  globals.css     Tailwind v4 theme tokens, fonts, custom animations
  icon.svg        Favicon (Next.js file convention)
components/
  landing/        Landing page sections (interactive ones are client components)
  ui/             shadcn/ui primitives
hooks/
  use-in-view.ts  Shared scroll-reveal IntersectionObserver hook
lib/
  utils.ts        cn() helper
```

Server components (`app/layout.tsx`, `app/page.tsx`, the footer) render on the server.
Interactive sections are isolated client islands marked with `"use client"`, so only the
JavaScript that needs to hydrate ships to the browser.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Delivery quotes at checkout

Set `SHIPPING_SIMULATOR_URL` in the Marketly **backend** environment to the simulator's HTTPS origin. Set `SHIPPING_SIMULATOR_API_TOKEN` to the same random value of at least 32 characters in both the backend and simulator environments. The token is used only for server-to-server quotes. Apply the `20261230120000_checkout_shipping_quotes` Prisma migration before starting the updated Marketly backend.

For the 10-minute checkout holds, also apply `20261230130000_checkout_stock_holds` and run the backend's `pnpm worker` process alongside the API. The worker reconciles expired and cancelled checkouts with Cashfree every minute. Configure `BACKEND_PUBLIC_URL` on the backend with the tunnel's public HTTPS origin so new Cashfree sessions use that origin for webhooks.

## Scripts

| Command        | Description                       |
| -------------- | --------------------------------- |
| `pnpm dev`     | Start the dev server              |
| `pnpm build`   | Production build                  |
| `pnpm start`   | Serve the production build        |
| `pnpm lint`    | Lint the project                  |
