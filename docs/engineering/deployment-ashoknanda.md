# Kid T — Production Hosting Guide (`ashoknanda.online`)

This guide deploys the full Kid T stack using **Render** (API, PostgreSQL, Landing & Admin Panel) and **GitHub Pages** (Parent & Driver Flutter Web apps), mapped to subdomains under `ashoknanda.online`.

## Target Subdomains

| URL | Service | Hosting |
| :--- | :--- | :--- |
| `https://kidt.ashoknanda.online` | Landing Website, Play Store Legal Pages & Admin Panel | Render (`kid-t-web`) |
| `https://api.kidt.ashoknanda.online` | NestJS API + PostgreSQL | Render (`kid-t-api` + `kid-t-postgres`) |
| `https://ashok-nanda.github.io/kid-t/parent/` | Parent App (Flutter Web) | GitHub Pages (`.github/workflows/deploy-pages.yml`) |
| `https://ashok-nanda.github.io/kid-t/driver/` | Auto Driver App (Flutter Web) | GitHub Pages (`.github/workflows/deploy-pages.yml`) |

## Step 1 — Deploy API, PostgreSQL & Web on Render (1-Click Blueprint)

1. Open: `https://render.com/deploy?repo=https://github.com/Ashok-Nanda/kid-t`
2. Sign in with GitHub and approve the blueprint (`render.yaml`).
3. Render automatically provisions:
   - `kid-t-postgres` (PostgreSQL database)
   - `kid-t-api` (NestJS API; runs `prisma migrate deploy` on boot)
   - `kid-t-web` (Next.js Landing + Policies + Admin Panel)
4. In Render Dashboard → `kid-t-web` & `kid-t-api` → **Settings → Custom Domains**, copy the generated `*.onrender.com` target hostnames.

## Step 2 — Add DNS Records on `ashoknanda.online`

Add these `CNAME` records in your `ashoknanda.online` DNS provider (Cloudflare / GoDaddy / Namecheap):

| Type | Name / Host | Target / Value |
| :--- | :--- | :--- |
| `CNAME` | `kidt` | `<your-kid-t-web>.onrender.com` |
| `CNAME` | `api.kidt` | `<your-kid-t-api>.onrender.com` |

*(SSL certificates are issued automatically by Render once DNS propagates.)*

## Step 3 — Enable GitHub Pages for Parent & Driver Web Apps

1. Go to `https://github.com/Ashok-Nanda/kid-t/settings/pages`.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. The workflow `.github/workflows/deploy-pages.yml` runs automatically on push to `main` and publishes:
   - Parent App: `https://ashok-nanda.github.io/kid-t/parent/`
   - Driver App: `https://ashok-nanda.github.io/kid-t/driver/`

## Play Store Policy URLs (Ready Once `kidt.ashoknanda.online` is Live)

- Privacy Policy: `https://kidt.ashoknanda.online/privacy-policy`
- Payment Policy: `https://kidt.ashoknanda.online/payment-policy`
- Refund Policy: `https://kidt.ashoknanda.online/refund-policy`
- Terms of Service: `https://kidt.ashoknanda.online/terms`
- Child Safety Standards: `https://kidt.ashoknanda.online/child-safety`
