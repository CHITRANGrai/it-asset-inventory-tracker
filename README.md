# IT Asset Inventory Tracker

Simple web app to log and track IT assets (laptops, printers, peripherals) with serial number, assigned user, and status (`in use` / `spare` / `repair`).

Built for IT Support internships — maps to day-to-day **asset inventory maintenance**.

## Features

- Add / edit / delete assets
- Filter by type, status, or search (serial, user, tag)
- Status summary cards
- Data saved in browser `localStorage` (demo-friendly, no backend)
- Export CSV

## Run locally

```bash
npm install
npm run dev
```

## Deploy

Static Vite build on Vercel (`npm run build` → `dist`).

## Live

https://it-asset-inventory-tracker.vercel.app
