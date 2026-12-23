# Nilaveen Estates: Real-Estate Website and Lead Dashboard

A full-stack website for a real-estate builder. Buyers browse projects and send enquiries, NRI buyers get their own section, and the company manages leads and projects from an admin dashboard.

**Live site:** https://astral-construction-site.vercel.app

> Portfolio demo. Nilaveen Estates is a fictional company, and all projects, people, figures and testimonials are sample data.

## Features

**Live 3D tower** (home page)
- A 41-floor tower, sea, beach and town drawn from code with Three.js, with no model files to download
- Sunlight follows the real time in Chennai, and clouds and waves follow the real weather
- Click a floor and hold it for 10 minutes. Every open browser sees the hold at once
- Lowers its own quality on slow computers, and falls back to a picture where 3D is not available

**Public site**
- Home, About, Projects, Project detail, NRI and Contact pages
- Project filters kept in the address, so a filtered list can be shared as a link
- A year of real USD to INR rates and a budget calculator for buyers abroad
- Enquiry forms with validation (React Hook Form + Zod)
- Loading, retry and "server is waking up" states for the free API host
- Optional email to the sales team for each new enquiry (Nodemailer)

**Admin dashboard** (`/admin`)
- JWT login
- Lead pipeline: see every enquiry and move it through new, contacted and converted
- New enquiries appear without a refresh
- Chart of leads by project
- Add and delete projects

**API security**
- No default admin password or signing key in the code, both come from the environment
- Rate limits for the API, admin login and forms
- Checked and escaped form input, Helmet headers

## Tech stack

**Frontend:** React 19, Vite, Redux Toolkit, React Router, Tailwind CSS, Three.js, Motion, Anime.js, React Bits, Lenis, Recharts, STOMP.js
**Backend:** Node.js, Express 5, WebSocket (`ws`) with STOMP 1.2, MongoDB (Mongoose), JWT, Nodemailer

## Live data

The browser opens one WebSocket to `/live` and subscribes to STOMP topics. Browsers can only listen. Every change goes through the HTTP API, which checks it and then publishes it.

| Topic | Sent when | Access |
|-------|-----------|--------|
| `/topic/floors` | a floor is held, released or its hold ends | public |
| `/topic/projects` | an admin adds, edits or deletes a project | public |
| `/topic/leads` | an enquiry arrives or changes status | admin token |

Floor holds are kept in memory, so they suit a single API server and are cleared by a restart. Weather comes from [Open-Meteo](https://open-meteo.com/) and exchange rates from [Frankfurter](https://frankfurter.dev/), both over HTTP.

## Run locally

1. Copy `backend/.env.example` to `backend/.env` and fill in `MONGO_URI`, `JWT_SECRET`, `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
2. Start the API. An empty database is filled with the demo projects.

   ```bash
   cd backend && npm install && npm run dev      # http://localhost:5000
   ```

3. Create `frontend/.env.local` with `VITE_API_URL=http://localhost:5000/api`, then start the site:

   ```bash
   cd frontend && npm install && npm run dev     # http://localhost:5173
   ```

Run the API tests with `npm test` in `backend`. They don't need a database.

## API

| Route | Methods | Access |
|-------|---------|--------|
| `/api/auth` | `POST /login`, `POST /refresh` | public |
| `/api/projects` | `GET`, `GET /:slug` | public |
| `/api/projects` | `POST`, `PUT /:id`, `DELETE /:id` | admin |
| `/api/enquiries` | `POST` | public |
| `/api/enquiries` | `GET`, `PUT /:id/status` | admin |
| `/api/floors` | `GET`, `POST /:floor/hold`, `DELETE /:floor/hold` | public |
| `/api/blogs` | `GET` / `POST` | public / admin |
| `/api/contact` | `POST` | public |

## Deploy

- **Frontend:** Vercel, with `frontend` as the root directory. `VITE_API_URL` is the API address.
- **API:** Render, with `backend` as the root directory. Set the variables from `backend/.env.example`. The API won't start without `JWT_SECRET`.
- **Updating a database that has the older demo data:** `npm run rebrand-db` in `backend` shows what would change, and `npm run rebrand-db -- --yes` applies it.
