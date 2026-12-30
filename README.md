<div align="center">

# Praveen Kumar S · Portfolio

**A personal portfolio with a built-in admin panel and an AI chatbot.**
You edit everything from the browser, with no code changes or redeploys.

[![Next.js](https://img.shields.io/badge/Next.js-14-000?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=000)](https://react.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-3-38BDF8?logo=tailwindcss&logoColor=fff)](https://tailwindcss.com)
[![Express](https://img.shields.io/badge/Express-4-444?logo=express)](https://expressjs.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=fff)](https://www.mongodb.com/atlas)

</div>

---

## Features

| | |
|---|---|
| **Futuristic red / black / grey theme** | Light-grey base, a circuit-board hero where current pulses run along PCB traces into a neural network that fires in waves, a scroll-driven circuit rail (resistor → capacitor → AI chip → LED, with a live oscilloscope), tilt cards and count-up stats |
| **Admin panel** (`/admin`) | Edit your profile, projects, experience, research and patents, skills, education, stats, recognitions and leadership. Changes go live as soon as you save |
| **Image uploads** | Profile photo with a built-in editor (crop, zoom, rotate, flip, straighten, colour adjustments, preview), project screenshots and recognition photos (certificates, events), shown in a lightbox |
| **Resume** (`/resume`) | Built from your portfolio data, edited in the browser like a document, or uploaded as a PDF |
| **Tailor resume** (`/admin`) | Paste or upload a job description (PDF, Word, text or screenshot) and get an ATS-scored resume rewritten from your real portfolio facts, editable and downloadable as PDF or Word. Nothing is saved. Works best with a Groq key |
| **Visitor stats** (`/admin`) | Page views, visitors, devices, referrers, most-opened projects and chatbot questions, counted by your own backend without cookies |
| **AI chatbot** | Answers questions about you from your own portfolio data. It works with no API keys; add a free Groq key for fuller answers |
| **Responsive** | Mobile menu, bottom-sheet popups and a touch-friendly admin panel |

## Architecture

```
Next.js frontend (Vercel)  ──HTTPS/JSON──▶  Express API (Render)  ──▶  MongoDB Atlas
  /  /admin  /resume                          content · auth · files      contents · files (GridFS)
                                              · resume · chat
```

The site renders straight away from the built-in content in `backend/src/seed-data.js` (or a local cache) and then swaps in live data from the API, so visitors see content even while the free Render instance is waking up.

## Project structure

```
app/                 page.js (home), admin/, resume/, globals.css, sitemap, robots
components/site/     Hero, Navbar, Projects, Sections, ChatWidget, effects, circuit (side rail)
components/admin/    schema.js (editable fields), fields.jsx, ResumeEditor, TailorResume, VisitorStats
components/resume/   Resume document and page
lib/                 api.js, site.js, theme.js
backend/src/         server.js (API), chat.js (chatbot), tailor.js + ats.js (resume tailoring), seed-data.js (starter content)
```

## Run locally

```bash
# API
cd backend
cp .env.example .env        # fill in MONGODB_URI, ADMIN_PASSWORD, JWT_SECRET
npm install
npm run dev                 # http://localhost:10000

# Frontend (new terminal, repo root)
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:10000
yarn install                # or: npm install
yarn dev                    # http://localhost:3000
```

Sign in at `http://localhost:3000/admin` with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

## Deploy

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for step-by-step setup of MongoDB Atlas, Render and Vercel.
