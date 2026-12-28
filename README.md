# EV Charge – React + TypeScript frontend

React (Vite) UI for the Spring Boot `ev-management-system` backend.
Stack: **TypeScript · Tailwind CSS · Framer Motion · react-icons**. Main colour: purple.

## Run
```bash
npm install
npm run dev          # http://localhost:5173  (proxies /api -> http://localhost:8080)
npm run build        # type-check + production build -> dist/
```
Different backend: `BACKEND_URL=http://host:8080 npm run dev`.
Demo logins: driver@ev.com/driver123, operator@ev.com/operator123, admin@ev.com/admin123.

## Design
- Light / dark toggle in the top bar (saved in localStorage, follows system on first visit).
- Colour = meaning: purple primary · green start/pay/available · blue charging/info · amber reset/cancel/pending · red stop/delete/faulted · cyan connect.
- Dashboard: animated gauge (chargers online), active-charging card, live status bars, stat tiles.
- Every page has a live image banner; chargers, stations and vehicles have image cards; users have avatars.

## Changing images
All image links are in `src/lib/images.ts`. If a link fails, `SmartImage` falls back to a picsum.photos image, then to a purple gradient.

## Structure
```
src/api.ts  auth.tsx  theme.tsx  hooks.ts  types.ts
src/components/ui.tsx        Card, Page, Badge, Button, Table, Gauge, SmartImage ...
src/components/ThemeToggle.tsx
src/lib/images.ts
src/pages/*.tsx
```
Backend/OCPP notes are unchanged from before (see `.env.example`).
"# evfrontend" 
