# Deployment guide: Praveen Kumar S portfolio

The site has three parts, and each has a free plan.

| Part | Service | What it does |
|---|---|---|
| Database | **MongoDB Atlas** | Stores the portfolio content and uploaded files |
| Backend API (`backend/` folder) | **Render** | Login, saving edits, uploads, resume and chatbot |
| Website (repo root) | **Vercel** | The public site, `/admin` and `/resume` |

Set them up in this order: **database, then backend, then website, then connect them.** It takes about 20–30 minutes.

> **Where the keys go:** none of the secret values are stored in this repository. `.env.example` and `backend/.env.example` only show the variable names, with empty values. You enter the real values on the Render and Vercel dashboards. Never commit a real `.env` file.

---

## Values you need to create

| # | Value | Where to get it | Where to enter it | Required? |
|---|---|---|---|---|
| 1 | `MONGODB_URI` | MongoDB Atlas (Step 1) | Render | **Yes** |
| 2 | `ADMIN_USERNAME` | You choose it (e.g. `praveen`) | Render | **Yes** |
| 3 | `ADMIN_PASSWORD` | You choose it (long and strong) | Render | **Yes** |
| 4 | `JWT_SECRET` | You generate it (Step 2) | Render | **Yes** |
| 5 | `CORS_ORIGINS` | Your Vercel site address | Render | **Yes** |
| 6 | `NEXT_PUBLIC_API_URL` | Your Render backend address | Vercel | **Yes** |
| 7 | `NEXT_PUBLIC_SITE_URL` | Your Vercel site address | Vercel | **Yes** |
| 8 | `GROQ_API_KEY` | <https://console.groq.com> (free) | Render | Optional: better chatbot answers and full resume tailoring |
| 9 | `GEMINI_API_KEY` | <https://aistudio.google.com> (free) | Render | Optional: backup chatbot model |
| 10 | `NEXT_PUBLIC_GA_ID` | Google Analytics 4 | Vercel | Optional: visitor stats |
| 11 | `CHAT_RATE_PER_MIN` | Default `20` | Render | Optional: chat messages allowed per visitor per minute |

---

## Step 1: MongoDB Atlas (database)

1. Go to <https://www.mongodb.com/atlas>, sign up and create a free **M0** cluster.
2. Open **Database Access**, click **Add New Database User**, and enter a username and password.
   Avoid `@ : / ?` in the password, or URL-encode those characters.
3. Open **Network Access**, click **Add IP Address**, and choose **Allow access from anywhere** (`0.0.0.0/0`).
   Render's IP addresses change, so this is required.
4. Open **Database**, click **Connect**, then **Drivers**, and copy the connection string.
   Add the database name `portfolio` before the `?`:

   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/portfolio?retryWrites=true&w=majority
   ```

   This is your **`MONGODB_URI`**.

You don't need to create any collections. The backend fills the database with the starter content (from `backend/src/seed-data.js`) the first time it starts.

## Step 2: Generate `JWT_SECRET`

Run this in any terminal that has Node.js installed and copy the output:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

This long random string signs the admin login tokens. Keep it secret.

## Step 3: Chatbot API keys (optional)

The chatbot **works without any key**, using a built-in search over the portfolio data. A key gives it fuller, more natural answers.

**Groq (recommended, free):**
1. Go to <https://console.groq.com> and sign in.
2. Open **API Keys**, click **Create API Key**, and copy it. This is your **`GROQ_API_KEY`**.

**Gemini (optional backup, free):**
1. Go to <https://aistudio.google.com> and click **Get API key**.
2. Click **Create API key** and copy it. This is your **`GEMINI_API_KEY`**.

If both keys are set, Groq is tried first and Gemini is used if Groq fails. If both fail, the built-in search answers.

## Step 4: Render (backend API)

1. Go to <https://render.com> and sign in with GitHub.
2. Click **New**, then **Web Service**, and pick the **`Project-Portfolio-`** repository.
3. Settings:

   | Setting | Value |
   |---|---|
   | Name | e.g. `praveen-portfolio-api` |
   | Root Directory | `backend` |
   | Runtime | Node |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance type | Free |

4. Under **Environment**, add these variables:

   ```
   MONGODB_URI       = (from Step 1)
   ADMIN_USERNAME    = praveen
   ADMIN_PASSWORD    = (your strong password)
   JWT_SECRET        = (from Step 2)
   CORS_ORIGINS      = http://localhost:3000          ← you update this in Step 6
   GROQ_API_KEY      = (from Step 3, or leave empty)
   GEMINI_API_KEY    = (from Step 3, or leave empty)
   ```

5. Click **Create Web Service** and wait until the log shows `MongoDB connected` and `API listening`.
6. Check it by opening `https://<your-service>.onrender.com/health` in a browser. It should show:

   ```json
   {"ok":true,"db":true,"time":...}
   ```

7. **Copy the Render URL**, e.g. `https://praveen-portfolio-api.onrender.com`. You need it in Step 5.

## Step 5: Vercel (website)

1. Go to <https://vercel.com> and sign in with GitHub.
2. Click **Add New**, then **Project**, and import **`Project-Portfolio-`**.
   Vercel detects Next.js. Leave the Root Directory as `./`.
3. Under **Environment Variables**, add:

   ```
   NEXT_PUBLIC_API_URL   = https://<your-service>.onrender.com      (no slash at the end)
   NEXT_PUBLIC_SITE_URL  = https://<your-project>.vercel.app
   NEXT_PUBLIC_GA_ID     = (optional; leave it out to disable analytics)
   ```

   You may not know the exact Vercel address until the first deploy. Deploy once, copy the address, update `NEXT_PUBLIC_SITE_URL`, and then redeploy.

4. Click **Deploy** and copy the site address, e.g. `https://praveenkumar-portfolio.vercel.app`.

## Step 6: Connect the website and the backend (CORS)

The backend only accepts browser requests from the addresses listed in `CORS_ORIGINS`.

1. On Render, open your service, then **Environment**, and set:

   ```
   CORS_ORIGINS = https://<your-project>.vercel.app,http://localhost:3000
   ```

   Use the exact address, with `https://` and without a trailing slash. Separate multiple addresses with commas.
2. Click **Save**. Render redeploys automatically; wait for it to finish.

## Step 7: First login and content

1. Open `https://<your-project>.vercel.app/admin`.
2. Log in with `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
   On the free plan the first request can take 30–60 seconds while Render wakes up. If you see "Cannot reach the API", wait and try again.
3. Each tab edits one section of the site:
   - **Profile**: name, roles, about, contact details and **profile photo**. Upload Praveen's real photo here to replace the "PK" placeholder. You can crop, rotate and adjust it, then approve the preview and click **Save**.
   - **Projects**, **Experience**, **Research & Patents**, **Skills**, **Education**, **Stats**, **Recognitions**, **Leadership**: add, edit, reorder, duplicate or delete items, and upload screenshots and certificate photos.
   - **Resume**: use the resume built automatically from the portfolio data, edit it as a document, or upload a PDF.
   - **Tailor resume**: paste or upload a job description to get a matching resume with an ATS score. Without a `GROQ_API_KEY` or `GEMINI_API_KEY` it only reorders content instead of rewriting it. Nothing is saved, so download before leaving the tab.
   - **Visitor stats**: page views, visitors, devices, referrers, project opens and the latest chatbot questions (the last 300 are stored).
   - **Account**: log out, or **Reset all content** back to the starter data.
4. Click **Save** in the bottom bar. Changes are live on the site straight away.

## Step 8: Optional extras

### Keep the backend awake
Free Render services sleep after 15 minutes without traffic, and the first visit afterwards is slow. The site still shows content straight away from built-in data, but admin and chat wait for the backend.
1. Go to <https://uptimerobot.com> and create a free account.
2. Click **Add New Monitor**, choose type **HTTP(s)**, enter the URL `https://<your-service>.onrender.com/health`, and set the interval to **5 minutes**.

### Google Analytics
1. At <https://analytics.google.com>, create a **GA4 property** and a **Web data stream** for your site address.
2. Copy the **Measurement ID** (`G-XXXXXXXXXX`).
3. In Vercel, set `NEXT_PUBLIC_GA_ID` to that ID and redeploy.
   Analytics only loads on the address in `NEXT_PUBLIC_SITE_URL`, never on `/admin`, and not for visitors whose browser sends Do-Not-Track or Global Privacy Control.

### Custom domain
1. In Vercel, open the project, then **Settings**, then **Domains**. Add the domain and follow the DNS instructions.
2. In Vercel, set `NEXT_PUBLIC_SITE_URL` to the new address and **redeploy**.
3. On Render, add the new address to `CORS_ORIGINS`, e.g.
   `https://praveenkumar.in,https://www.praveenkumar.in,https://<your-project>.vercel.app`.

---

## Important notes

- Vercel builds `NEXT_PUBLIC_*` values into the site. After changing one, the site keeps the old value until you redeploy it: open **Deployments**, click **⋯** on the latest deployment, then **Redeploy**.
- Render variables take effect after the automatic redeploy that follows **Save**.
- To change the admin password, update `ADMIN_PASSWORD` on Render. Existing logins expire within 12 hours.
- Pushing to the `main` branch on GitHub redeploys both Vercel and Render automatically.

---

## Run locally (optional)

```bash
# 1) Backend
cd backend
cp .env.example .env          # fill in MONGODB_URI, ADMIN_PASSWORD, JWT_SECRET (and optional keys)
npm install
npm run dev                   # http://localhost:10000

# 2) Website (new terminal, repo root)
cp .env.example .env.local    # set NEXT_PUBLIC_API_URL=http://localhost:10000
npm install                   # or: yarn install
npm run dev                   # http://localhost:3000
```

Log in at <http://localhost:3000/admin>. Keep `http://localhost:3000` in `CORS_ORIGINS`.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Admin shows *"Cannot reach the API"* | The backend is waking up: wait 30–60 s and retry. If it persists, check `NEXT_PUBLIC_API_URL` (exact Render URL, no trailing slash) and redeploy Vercel. |
| Admin shows *"NEXT_PUBLIC_API_URL is not set"* | Add it in Vercel, then **redeploy**. |
| Login or saving fails with a CORS error in the browser console | `CORS_ORIGINS` on Render must exactly match the site address (`https://…`, no trailing slash). |
| Render log: `Missing env: MONGODB_URI, ADMIN_PASSWORD and JWT_SECRET are required` | Add all three on Render under **Environment**. |
| Render log: `bad auth` or connection timeout | Check the Atlas username and password in `MONGODB_URI`, and that Network Access allows `0.0.0.0/0`. |
| *"Wrong username or password"* | The values are case-sensitive. After changing them on Render, wait for the redeploy to finish. |
| *"Session expired"* in admin | Logins last 12 hours. Log in again. |
| The chatbot gives short, search-style answers | No working `GROQ_API_KEY` or `GEMINI_API_KEY`. Add a key on Render, or check the key in the Render logs (`chat model failed: …`). |
| Edits don't show on the site | Hard-refresh the page (Ctrl+Shift+R). The site loads cached data first, then live data from the backend. |
| Sitemap or link previews show the wrong address | Set `NEXT_PUBLIC_SITE_URL` in Vercel and redeploy. |

---

## Final checklist

- [ ] Atlas cluster created, database user added, `0.0.0.0/0` allowed
- [ ] `MONGODB_URI` copied (with `/portfolio` before the `?`)
- [ ] `JWT_SECRET` generated
- [ ] Render service deployed with root `backend`, and `/health` shows `"db":true`
- [ ] Vercel project deployed with `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL`
- [ ] `CORS_ORIGINS` on Render set to the Vercel address
- [ ] Logged in at `/admin` and uploaded a profile photo
- [ ] (Optional) `GROQ_API_KEY` / `GEMINI_API_KEY` added on Render
- [ ] (Optional) UptimeRobot monitor, Google Analytics, custom domain
