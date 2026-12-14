# Deployment guide

The site has three parts. All three have free tiers.

| Part | Service | What it does |
|---|---|---|
| Database | **MongoDB Atlas** | Stores your content and uploaded files |
| API (`backend/`) | **Render** | Login, saving edits, uploads, resume and chatbot |
| Website (repo root) | **Vercel** | The public site, `/admin` and `/resume` |

Set them up in this order: database, then API, then website. It takes about 20 minutes.

---

## 1. MongoDB Atlas (database)

1. Sign up at <https://www.mongodb.com/atlas> and create a free **M0** cluster.
2. **Database Access** → *Add New Database User*. Choose a username and a password (avoid `@ : / ?` in the password, or URL-encode them).
3. **Network Access** → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`). Render's IP addresses change, so this is required.
4. **Database** → *Connect* → *Drivers*. Copy the connection string and add the database name `portfolio` before the `?`:

   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/portfolio?retryWrites=true&w=majority
   ```

You don't need to create any collections. The API fills the database with the starter content the first time it starts.

## 2. Render (API)

1. Sign up at <https://render.com> with GitHub.
2. **New** → **Web Service** → pick the `Project-Portfolio-` repository.
3. Settings:

   | Setting | Value |
   |---|---|
   | Root Directory | `backend` |
   | Runtime | Node |
   | Build Command | `npm install` |
   | Start Command | `npm start` |
   | Instance type | Free |

4. **Environment** → add these variables:

   | Key | Value |
   |---|---|
   | `MONGODB_URI` | The Atlas string from step 1 |
   | `ADMIN_USERNAME` | Your admin login name, e.g. `praveen` |
   | `ADMIN_PASSWORD` | A long, strong password |
   | `JWT_SECRET` | A long random string, e.g. the output of `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `CORS_ORIGINS` | Your Vercel address(es), comma-separated, e.g. `https://praveenkumar-portfolio.vercel.app,http://localhost:3000`. You can fill this in after step 3. |
   | `GROQ_API_KEY` | *Optional.* A free key from <https://console.groq.com> gives the chatbot fuller answers. Without it, the built-in search answers. |
   | `GEMINI_API_KEY` | *Optional* backup model key |

5. Click **Create Web Service**. When the log shows `MongoDB connected` and `API listening`, open `https://<your-service>.onrender.com/health`. It should return `{"ok":true,"db":true,...}`.

Copy the service URL. You need it for Vercel.

> **Cold starts:** free Render services sleep after 15 minutes without traffic, and the first request then takes 30–60 seconds. The site still shows content straight away from built-in data. To keep the API awake, add a free monitor at <https://uptimerobot.com> that requests `https://<your-service>.onrender.com/health` every 5 minutes.

## 3. Vercel (website)

1. Sign up at <https://vercel.com> with GitHub.
2. **Add New** → **Project** → import `Project-Portfolio-`. Vercel detects Next.js; leave the Root Directory as `./`.
3. **Environment Variables**:

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | Your Render URL, e.g. `https://praveen-portfolio-api.onrender.com` (no trailing slash) |
   | `NEXT_PUBLIC_SITE_URL` | The site's public address, e.g. `https://praveenkumar-portfolio.vercel.app` or your custom domain |
   | `NEXT_PUBLIC_GA_ID` | *Optional* Google Analytics 4 ID (`G-XXXXXXX`). Leave it out to disable analytics. |

4. Click **Deploy**.
5. Go back to Render and make sure `CORS_ORIGINS` contains the exact Vercel address (with `https://`, no trailing slash). Save; Render redeploys.

`NEXT_PUBLIC_*` values are built into the site, so after changing one in Vercel, open **Deployments** → **⋯** → **Redeploy**.

## 4. First login and editing

1. Open `https://<your-site>/admin` and sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.
2. Each tab (Profile, Projects, Experience, Research & Patents, Skills, Education, Stats, Recognitions, Leadership) edits one section. Click **Save** in the bottom bar; the change is live straight away.
3. **Profile → Profile photo**: upload a real photo to replace the placeholder "PK" avatar.
4. **Resume** tab: use the generated resume, edit it as a document, or upload your PDF.
5. **Account** tab → *Reset all content* restores the starter content from `backend/src/seed-data.js`.

## 5. Custom domain (optional)

1. Vercel → Project → **Settings → Domains** → add your domain and follow the DNS instructions.
2. Set `NEXT_PUBLIC_SITE_URL` in Vercel to the new address and redeploy.
3. Add the new address to `CORS_ORIGINS` on Render.

## Troubleshooting

| Problem | Fix |
|---|---|
| Admin says *"Cannot reach the API"* | The API is waking up: wait 30–60 s and retry. If it persists, check `NEXT_PUBLIC_API_URL` and redeploy Vercel. |
| Admin says *"NEXT_PUBLIC_API_URL is not set"* | Add it in Vercel and **redeploy**. |
| Saving or login fails in the browser with a CORS error | `CORS_ORIGINS` on Render must exactly match the site address, e.g. `https://xyz.vercel.app`. |
| Render log: `Missing env` | `MONGODB_URI`, `ADMIN_PASSWORD` and `JWT_SECRET` are all required. |
| Render log: `MongoServerError: bad auth` / timeout | Check the Atlas user and password, and that Network Access allows `0.0.0.0/0`. |
| Login: *"Wrong username or password"* | The values are case-sensitive. After changing them on Render, wait for the redeploy to finish. |
| Edits don't show on the site | Hard-refresh the page. The site loads cached data first, then live data from the API. |

## Updating the code

Push to the `main` branch on GitHub. Vercel and Render both redeploy automatically.
