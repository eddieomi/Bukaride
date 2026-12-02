# BukaRide 🚕

**Bougainville's subscription-based ride platform**  
Serving Buka Town and Arawa Town, Papua New Guinea.

---

## How it works

1. **Passengers** pay a monthly ($5) or annual ($50) subscription
2. **Drivers** pay a monthly ($15) or annual ($150) subscription
3. Both pay via **BSP bank transfer (USD)** and upload proof of payment
4. Admin reviews and approves payments manually
5. Approved users get full access to request or accept rides

---

## Running Locally

No build tools needed. Just open `index.html` in any browser:

```bash
# Option 1: Simple Python server
cd bukaride
python3 -m http.server 3000
# Then open: http://localhost:3000

# Option 2: Node/npx
npx serve .

# Option 3: Just open index.html directly in your browser
```

---

## Default Admin Login

```
Email:    admin@bukaride.pg
Password: admin123
```

---

## File Structure

```
bukaride/
├── index.html          # Entry point
├── css/
│   └── style.css       # All styles
├── js/
│   ├── db.js           # localStorage database layer
│   ├── app.js          # Router + utilities
│   └── pages.js        # All page renderers
└── README.md
```

---

## Deploying to the Web

### Option A: Netlify (Free, easiest)
1. Go to [netlify.com](https://netlify.com) → Sign up free
2. Drag and drop the `bukaride/` folder onto the Netlify dashboard
3. Your app is live at a `*.netlify.app` URL instantly
4. Add a custom domain (e.g. `bukaride.pg`) in Settings

### Option B: Vercel (Free)
1. Install Vercel CLI: `npm i -g vercel`
2. In the `bukaride/` folder: `vercel`
3. Follow prompts — live in ~60 seconds

### Option C: GitHub Pages (Free)
1. Push the `bukaride/` folder contents to a GitHub repo
2. Go to Settings → Pages → Deploy from main branch
3. Live at `https://yourusername.github.io/bukaride/`

### Option D: Shared hosting (cPanel)
1. Zip the `bukaride/` folder
2. Upload via cPanel File Manager to `public_html/`
3. Extract — done

---

## Upgrading to a Real Backend

The current app uses `localStorage` for data storage (works in the browser only, data is per-device). For a production system, replace `js/db.js` calls with real API calls to a backend.

**Recommended stack:**
- **Backend:** Node.js + Express, or Python + FastAPI
- **Database:** PostgreSQL or Firebase Firestore
- **File storage:** AWS S3 or Cloudflare R2 (for payment proof uploads)
- **SMS notifications:** Digicel PNG API or Twilio

**Key API endpoints to build:**
```
POST /api/users/register
POST /api/auth/login
POST /api/payments/submit    (includes file upload)
GET  /api/admin/payments/pending
POST /api/admin/payments/:id/approve
POST /api/admin/payments/:id/reject
GET  /api/rides/requests
POST /api/rides/request
POST /api/rides/:id/accept
POST /api/rides/:id/complete
```

---

## SMS Notification Flow (Future)

When admin approves a payment, trigger an SMS to the user:

```
"BukaRide: Your account is now active! 
 Welcome [Name]. Open the app at bukaride.pg to start 
 requesting rides. Sub expires [Date]."
```

Use Digicel PNG Business SMS API or integrate with Twilio.

---

## Subscription Pricing

| Role      | Monthly | Annual | Savings |
|-----------|---------|--------|---------|
| Passenger | USD $5  | USD $50 | ~17%   |
| Driver    | USD $15 | USD $150 | ~17%  |

Bank: **BSP (Bank South Pacific)**  
Account name: **BukaRide Ltd.**  
Account number: **1000 2345 6789**  
Currency: **USD**

---

## Support

WhatsApp: **+675 7000 0000**  
Email: **admin@bukaride.pg**

---

*© 2025 BukaRide Ltd. All rights reserved.*
