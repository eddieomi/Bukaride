// BukaRide - Complete Frontend Pages, Interactive Leaflet Map, Route Tracker, Driver Docs & Admin Portal
const BANK_DETAILS = {
  bank: 'BSP Financial Group',
  accountName: 'BukaRide PNG',
  accountNumber: '1000 0000 00',
  branch: 'Buka Branch'
};

const PRICING = {
  passenger: {
    monthly: { amount: 15, label: 'PGK 15', period: '/mo', note: 'Billed every 30 days' },
    annual: { amount: 50, label: 'PGK 50', period: '/yr', note: 'Save PGK 130/yr', badge: 'SAVE PGK 130' }
  },
  driver: {
    monthly: { amount: 50, label: 'PGK 50', period: '/mo', note: 'Billed every 30 days' },
    annual: { amount: 100, label: 'PGK 100', period: '/yr', note: 'Save PGK 500/yr', badge: 'SAVE PGK 500' }
  }
};

// Default map centers for Bougainville towns
const TOWN_CENTERS = {
  'Buka Town': [-5.4219, 154.6728],
  'Arawa Town': [-6.2298, 155.5656]
};

function renderNavbar(user) {
  const rightLinks = user
    ? `<span class="nav-user">${user.name || user.fullName}</span>
       <button class="btn btn-outline btn-sm" data-logout>Sign out</button>`
    : `<a href="#" class="nav-link" data-nav="how">How it Works</a>
       <a href="#" class="nav-link" data-nav="login">Sign in</a>
       <button class="btn btn-primary btn-sm" data-nav="register">Get Started</button>`;

  const mobileLinks = user
    ? `<span style="font-weight:600;padding:0.25rem 0;">${user.name || user.fullName}</span>
       <a href="#" data-logout>Sign out</a>`
    : `<a href="#" data-nav="how">How it Works</a>
       <a href="#" data-nav="login">Sign in</a>
       <a href="#" data-nav="register">Get Started</a>`;

  return `
    <header class="navbar">
      <a href="#" class="brand" data-nav="${user ? (user.role === 'admin' ? 'admin' : user.role + '-dashboard') : 'home'}">
        <span class="brand-name">bukaride</span>
      </a>
      <nav class="nav-links">${rightLinks}</nav>
      <button class="nav-burger" type="button" onclick="document.getElementById('mobileMenu').classList.toggle('open')">☰</button>
    </header>
    <div id="mobileMenu" class="mobile-menu">${mobileLinks}</div>
  `;
}

function renderFooter() {
  return `
    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <span class="brand-name" style="color:#fff;">bukaride</span>
          <p class="footer-sub">Bougainville's local subscription ride-hailing platform serving Buka Town and Arawa Town.</p>
        </div>
        <div class="footer-links">
          <a href="#" data-nav="how">How it Works</a>
          <a href="#" data-nav="register">Sign Up</a>
          <a href="#" data-nav="login">Sign In</a>
        </div>
      </div>
    </footer>
  `;
}

function renderTrialBanner(user) {
  if (!user || user.subscriptionStatus !== 'trial') return '';
  const left = user.freeTripsRemaining ?? 5;
  return `
    <div style="background:#fffbeb;border:1px solid #fcd34d;color:#92400e;border-radius:12px;padding:0.8rem 1rem;margin-bottom:1.15rem;display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
      <div style="font-size:0.9rem;">
        🎁 <strong>Free Trial:</strong> You have <strong>${left} of 5 free trips</strong> remaining.
      </div>
      <button type="button" class="btn btn-outline btn-sm" style="border-color:#d97706;color:#92400e;" onclick="App.navigate('payment-proof')">Subscribe Now</button>
    </div>
  `;
}

function makeMapPin(color, label) {
  return L.divIcon({
    className: 'bukaride-custom-pin',
    html: `<div style="background:${color};color:#fff;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
}

// Fetch real driving route geometry between two coordinates (OSRM), with straight-line fallback
async function drawRoadRoute(map, fromLat, fromLng, toLat, toLng, existingLayer, options = {}) {
  if (existingLayer && map.hasLayer(existingLayer)) {
    map.removeLayer(existingLayer);
  }
  const color = options.color || '#1D9E75';
  const weight = options.weight || 4;
  const fallbackDash = options.dashArray || '8, 6';

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data.routes && data.routes[0] && data.routes[0].geometry) {
        const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
        const routeLine = L.polyline(coords, { color, weight, opacity: 0.9 }).addTo(map);
        map.fitBounds(routeLine.getBounds(), { padding: [36, 36] });
        return routeLine;
      }
    }
  } catch (err) {
    console.warn('OSRM routing fallback to straight line:', err.message);
  }

  const line = L.polyline([[fromLat, fromLng], [toLat, toLng]], { color, weight, dashArray: fallbackDash }).addTo(map);
  map.fitBounds(line.getBounds(), { padding: [36, 36] });
  return line;
}

const Pages = {
  // =========================================================================
  // 1. HOME PAGE
  // =========================================================================
  home() {
    return `
      ${renderNavbar(null)}
      <section class="hero">
        <div>
          <span class="hero-pill">Serving Buka Town & Arawa Town</span>
          <h1 class="hero-title">Local rides across <span class="accent">Bougainville</span>, simplified.</h1>
          <p class="hero-sub">Start with <strong>5 free trips</strong>. No commissions per ride—just one simple flat subscription for passengers and local drivers.</p>
          <div class="hero-cta">
            <button class="btn btn-primary btn-lg" data-nav="register">Start Free (5 Trips)</button>
            <button class="btn btn-outline btn-lg" data-nav="how">How it Works</button>
          </div>
          <div class="hero-stats">
            <div class="stat"><span class="stat-num">5 Free</span><span class="stat-lbl">Trial Trips</span></div>
            <div class="stat-div"></div>
            <div class="stat"><span class="stat-num">PGK 15</span><span class="stat-lbl">Passenger / mo</span></div>
            <div class="stat-div"></div>
            <div class="stat"><span class="stat-num">PGK 50</span><span class="stat-lbl">Driver / mo</span></div>
          </div>
        </div>
        <div>
          <div class="phone-card">
            <div class="pc-header">
              <span class="pc-dot green"></span>
              <span class="pc-title">Live Ride Request</span>
              <span class="pc-badge">Buka Town</span>
            </div>
            <div class="pc-route">
              <div class="pc-stop">
                <span class="stop-dot from"></span>
                <div><div class="stop-lbl">PICKUP</div><div class="stop-val">Buka Market</div></div>
              </div>
              <div class="pc-line"></div>
              <div class="pc-stop">
                <span class="stop-dot to"></span>
                <div><div class="stop-lbl">DESTINATION</div><div class="stop-val">Kubalis / Airport</div></div>
              </div>
            </div>
            <div class="pc-driver">
              <div class="driver-avatar">JM</div>
              <div class="driver-info">
                <div class="driver-name">John M. · Verified Driver</div>
                <div class="driver-car">Toyota Land Cruiser · UAC 412</div>
              </div>
              <div class="driver-eta">3 min</div>
            </div>
            <div class="pc-footer">Direct fare quote · Zero platform commission</div>
          </div>
        </div>
      </section>

      <section class="section section-alt">
        <div class="container">
          <div class="section-tag">HOW IT WORKS</div>
          <h2 class="section-title">Up and running in minutes</h2>
          <div class="steps-grid">
            <div class="step-card">
              <div class="step-num">01</div>
              <h3>Create Your Account</h3>
              <p>Sign up as a passenger or driver with your Gmail, phone number and town — Buka or Arawa.</p>
            </div>
            <div class="step-card">
              <div class="step-num">02</div>
              <h3>Pay via Bank Transfer</h3>
              <p>Pay your subscription via online or mobile banking and send us the transfer receipt.</p>
            </div>
            <div class="step-card">
              <div class="step-num">03</div>
              <h3>Upload Payment Proof</h3>
              <p>Snap a photo or screenshot of your transfer receipt and upload it directly in the app.</p>
            </div>
            <div class="step-card">
              <div class="step-num">04</div>
              <h3>Ride or Drive Unlimited</h3>
              <p>Once approved by our team, request rides or go online to accept passengers immediately.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-tag">SIMPLE SUBSCRIPTION PRICING</div>
          <h2 class="section-title">Flat monthly & annual plans</h2>
          <p class="section-sub">Every new passenger and driver gets <strong>5 free trips</strong> before needing to subscribe.</p>
          <div class="pricing-grid">
            <div class="price-card">
              <div class="price-role">Passenger Plan</div>
              <div class="price-amount">PGK 15<span> / month</span></div>
              <div class="price-alt">Or PGK 50 / year (Save PGK 130)</div>
              <ul class="price-list">
                <li>✓ First 5 trips completely free</li>
                <li>✓ Unlimited ride requests across Buka & Arawa</li>
                <li>✓ Live driver tracking & direct fare quotes</li>
                <li>✓ Verified driver profile & license check</li>
              </ul>
              <button class="btn btn-outline btn-block" data-nav="register">Start as Passenger</button>
            </div>
            <div class="price-card featured">
              <span class="featured-tag">BEST VALUE</span>
              <div class="price-role">Driver Plan</div>
              <div class="price-amount">PGK 50<span> / month</span></div>
              <div class="price-alt">Or PGK 100 / year (Save PGK 500)</div>
              <ul class="price-list">
                <li>✓ First 5 completed trips completely free</li>
                <li>✓ Keep 100% of every fare you earn</li>
                <li>✓ Send direct fare quotes to passengers</li>
                <li>✓ Verified driver badge & live availability toggle</li>
              </ul>
              <button class="btn btn-primary btn-block" data-nav="register">Start as Driver</button>
            </div>
          </div>
        </div>
      </section>
      ${renderFooter()}
    `;
  },

  // =========================================================================
  // 2. HOW IT WORKS PAGE
  // =========================================================================
  how() {
    return `
      ${renderNavbar(App.currentUser)}
      <section class="section">
        <div class="container">
          <div class="section-tag">GUIDE</div>
          <h2 class="section-title">Up and running in minutes</h2>
          <p class="section-sub">Every new user starts with <strong>5 free trips</strong>. Once your trial ends, simply transfer your subscription fee and upload your receipt.</p>
          <div class="steps-grid">
            <div class="step-card">
              <div class="step-num">01</div>
              <h3>Create Your Account</h3>
              <p>Sign up as a passenger or driver with your Gmail, phone number and town — Buka or Arawa.</p>
            </div>
            <div class="step-card">
              <div class="step-num">02</div>
              <h3>Pay via Bank Transfer</h3>
              <p>Pay your subscription via online or mobile banking and send us the transfer receipt.</p>
            </div>
            <div class="step-card">
              <div class="step-num">03</div>
              <h3>Upload Payment Proof</h3>
              <p>Snap a photo or screenshot of your transfer receipt and upload it directly in the app.</p>
            </div>
            <div class="step-card">
              <div class="step-num">04</div>
              <h3>Ride or Drive Unlimited</h3>
              <p>Once approved by our team, request rides or go online to accept passengers immediately.</p>
            </div>
          </div>

          <div class="bank-info-box">
            <h3>BSP Bank Transfer Details</h3>
            <div class="bank-grid">
              <div><span class="bi-lbl">Bank</span><span class="bi-val">${BANK_DETAILS.bank}</span></div>
              <div><span class="bi-lbl">Account Name</span><span class="bi-val">${BANK_DETAILS.accountName}</span></div>
              <div><span class="bi-lbl">Account Number</span><span class="bi-val">${BANK_DETAILS.accountNumber}</span></div>
              <div><span class="bi-lbl">Branch</span><span class="bi-val">${BANK_DETAILS.branch}</span></div>
            </div>
            <div class="bi-note">
              <strong>Pricing:</strong> Passenger — PGK 15/mo or PGK 50/yr &nbsp;|&nbsp; Driver — PGK 50/mo or PGK 100/yr
            </div>
          </div>
        </div>
      </section>
      ${renderFooter()}
    `;
  },

  // =========================================================================
  // 3. LOGIN PAGE
  // =========================================================================
  login() {
    return `
      ${renderNavbar(null)}
      <div class="auth-wrap">
        <div class="auth-card">
          <h2>Welcome back</h2>
          <p class="auth-sub">Sign in to your BukaRide account</p>
          <div id="loginError" class="alert alert-error" style="display:none;"></div>
          <form id="loginForm">
            <div class="form-group">
              <label for="loginEmail">Email Address</label>
              <input type="email" id="loginEmail" required placeholder="you@example.com" />
            </div>
            <div class="form-group">
              <label for="loginPassword">Password</label>
              <input type="password" id="loginPassword" required placeholder="••••••••" />
            </div>
            <button type="submit" id="loginBtn" class="btn btn-primary btn-block">Sign In</button>
          </form>
          <div id="socialAuthContainer" style="margin-top:1.15rem;text-align:center;"></div>
          <p class="auth-footer">Don't have an account? <a href="#" data-nav="register">Create one (5 free trips)</a></p>
        </div>
      </div>
    `;
  },

  login_init() {
    const form = document.getElementById('loginForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('loginBtn');
        const errBox = document.getElementById('loginError');
        errBox.style.display = 'none';
        btn.disabled = true;
        btn.textContent = 'Signing in...';

        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        const res = await App.login(email, password);

        if (!res.ok) {
          errBox.textContent = res.error || 'Invalid credentials.';
          errBox.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Sign In';
        }
      });
    }
  },

  // =========================================================================
  // 4. REGISTER PAGE (5 FREE TRIPS + DRIVER PHOTO & LICENSE UPLOAD)
  // =========================================================================
  register() {
    return `
      ${renderNavbar(null)}
      <div class="auth-wrap">
        <div class="auth-card auth-card-wide">
          <h2>Create your account</h2>
          <p class="auth-sub">Start with <strong>5 free trips</strong> — no upfront payment required!</p>
          <div id="regError" class="alert alert-error" style="display:none;"></div>

          <div class="role-tabs">
            <button type="button" class="role-tab active" data-role="passenger">🧑 Passenger</button>
            <button type="button" class="role-tab" data-role="driver">🚕 Driver</button>
          </div>

          <form id="registerForm">
            <div class="form-row">
              <div class="form-group">
                <label for="regName">Full Name *</label>
                <input type="text" id="regName" required placeholder="Your full name" />
              </div>
              <div class="form-group">
                <label for="regPhone">Phone Number (PNG) *</label>
                <input type="tel" id="regPhone" required placeholder="7XXXXXXX" />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="regEmail">Email Address *</label>
                <input type="email" id="regEmail" required placeholder="you@gmail.com" />
              </div>
              <div class="form-group">
                <label for="regTown">Town *</label>
                <select id="regTown" required>
                  <option value="Buka Town">Buka Town</option>
                  <option value="Arawa Town">Arawa Town</option>
                </select>
              </div>
            </div>

            <div id="driverExtraFields" style="display:none;">
              <div class="form-row">
                <div class="form-group">
                  <label for="regVehicle">Vehicle Plate Number *</label>
                  <input type="text" id="regVehicle" placeholder="e.g. UAC 891" />
                </div>
                <div class="form-group">
                  <label for="regMake">Vehicle Make & Model *</label>
                  <input type="text" id="regMake" placeholder="e.g. Toyota Land Cruiser" />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="regDriverPhoto">Driver Profile Picture (JPG/PNG) *</label>
                  <input type="file" id="regDriverPhoto" accept="image/jpeg,image/png" />
                </div>
                <div class="form-group">
                  <label for="regDriverLicense">Copy of Driver's License (JPG/PNG/PDF) *</label>
                  <input type="file" id="regDriverLicense" accept="image/jpeg,image/png,application/pdf" />
                </div>
              </div>
            </div>

            <div class="form-group">
              <label for="regPassword">Password *</label>
              <input type="password" id="regPassword" required minlength="6" placeholder="At least 6 characters" />
            </div>

            <div class="form-group">
              <label>Future Subscription Plan (after 5 free trips)</label>
              <div class="plan-cards" id="planCardsContainer"></div>
            </div>

            <button type="submit" id="regBtn" class="btn btn-primary btn-block btn-lg">Create Account (5 Free Trips) →</button>
          </form>

          <p class="auth-footer">Already have an account? <a href="#" data-nav="login">Sign in</a></p>
        </div>
      </div>
    `;
  },

  register_init() {
    let selectedRole = 'passenger';
    let selectedPlan = 'monthly';

    const renderPlans = () => {
      const box = document.getElementById('planCardsContainer');
      if (!box) return;
      const p = PRICING[selectedRole];
      box.innerHTML = `
        <div class="plan-opt ${selectedPlan === 'monthly' ? 'selected' : ''}" data-plan="monthly">
          <div class="po-name">Monthly</div>
          <div class="po-price">${p.monthly.label}<span>${p.monthly.period}</span></div>
          <div class="po-note">${p.monthly.note}</div>
        </div>
        <div class="plan-opt ${selectedPlan === 'annual' ? 'selected' : ''}" data-plan="annual">
          <span class="po-badge">${p.annual.badge}</span>
          <div class="po-name">Annual</div>
          <div class="po-price">${p.annual.label}<span>${p.annual.period}</span></div>
          <div class="po-note">${p.annual.note}</div>
        </div>
      `;
      box.querySelectorAll('.plan-opt').forEach(el => {
        el.addEventListener('click', () => {
          selectedPlan = el.dataset.plan;
          renderPlans();
        });
      });
    };

    renderPlans();

    document.querySelectorAll('.role-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        selectedRole = tab.dataset.role;
        const drvBox = document.getElementById('driverExtraFields');
        const vehInput = document.getElementById('regVehicle');
        const makeInput = document.getElementById('regMake');
        if (drvBox) drvBox.style.display = selectedRole === 'driver' ? 'block' : 'none';
        if (vehInput) vehInput.required = selectedRole === 'driver';
        if (makeInput) makeInput.required = selectedRole === 'driver';
        renderPlans();
      });
    });

    const form = document.getElementById('registerForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('regError');
        const btn = document.getElementById('regBtn');
        errBox.style.display = 'none';
        btn.disabled = true;
        btn.textContent = 'Creating account...';

        const profilePhotoFile = document.getElementById('regDriverPhoto')?.files?.[0] || null;
        const licenseDocFile = document.getElementById('regDriverLicense')?.files?.[0] || null;

        if (selectedRole === 'driver' && (!profilePhotoFile || !licenseDocFile)) {
          errBox.textContent = 'Please upload both your profile picture and a copy of your driver\'s license.';
          errBox.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Create Account (5 Free Trips) →';
          return;
        }

        try {
          const res = await DB.register({
            name: document.getElementById('regName').value.trim(),
            phone: document.getElementById('regPhone').value.trim(),
            email: document.getElementById('regEmail').value.trim(),
            town: document.getElementById('regTown').value,
            password: document.getElementById('regPassword').value,
            role: selectedRole,
            vehicle: selectedRole === 'driver' ? document.getElementById('regVehicle').value.trim() : null,
            make: selectedRole === 'driver' ? document.getElementById('regMake').value.trim() : null,
            plan: selectedPlan
          });

          App.currentUser = res.user;

          if (selectedRole === 'driver' && (profilePhotoFile || licenseDocFile)) {
            await DB.uploadDriverDocuments(profilePhotoFile, licenseDocFile);
          }

          App.toast('Welcome to BukaRide! You have 5 free trips ready to use.');
          App.route();
        } catch (err) {
          errBox.textContent = err.message || 'Registration failed.';
          errBox.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Create Account (5 Free Trips) →';
        }
      });
    }
  },

  // =========================================================================
  // 5. PAYMENT PROOF UPLOAD PAGE
  // =========================================================================
  'payment-proof'(user) {
    const u = user || App.currentUser || { role: 'passenger', town: 'Buka Town' };
    const role = u.role === 'driver' ? 'driver' : 'passenger';
    const plans = PRICING[role];
    const refCode = App.genRef(role);

    return `
      ${renderNavbar(u)}
      <div class="auth-wrap">
        <div class="auth-card auth-card-wide">
          <span class="step-pill">SUBSCRIPTION PAYMENT</span>
          <h2>Complete Your Subscription</h2>
          <p class="auth-sub">Transfer your subscription fee via BSP Online / Mobile Banking and upload a screenshot or PDF of your receipt.</p>
          <div id="proofError" class="alert alert-error" style="display:none;"></div>

          <div class="form-group">
            <label>Choose Your Plan (${role === 'driver' ? 'Driver' : 'Passenger'})</label>
            <div class="plan-cards" id="proofPlanCards">
              <div class="plan-opt selected" data-plan="monthly" data-amount="${plans.monthly.amount}">
                <div class="po-name">Monthly</div>
                <div class="po-price">${plans.monthly.label}<span>${plans.monthly.period}</span></div>
                <div class="po-note">${plans.monthly.note}</div>
              </div>
              <div class="plan-opt" data-plan="annual" data-amount="${plans.annual.amount}">
                <span class="po-badge">${plans.annual.badge}</span>
                <div class="po-name">Annual</div>
                <div class="po-price">${plans.annual.label}<span>${plans.annual.period}</span></div>
                <div class="po-note">${plans.annual.note}</div>
              </div>
            </div>
          </div>

          <div class="transfer-box">
            <div class="tb-row"><span>Bank</span><strong>${BANK_DETAILS.bank}</strong></div>
            <div class="tb-row"><span>Account Name</span><strong>${BANK_DETAILS.accountName}</strong></div>
            <div class="tb-row"><span>Account Number</span><strong>${BANK_DETAILS.accountNumber}</strong></div>
            <div class="tb-row"><span>Amount Due</span><strong id="proofAmountText">PGK ${plans.monthly.amount}.00</strong></div>
            <div class="tb-row">
              <span>Reference Code</span>
              <div class="ref-copy"><strong id="proofRefCode">${refCode}</strong></div>
            </div>
          </div>

          <form id="proofForm">
            <div class="form-group">
              <label>Upload Payment Receipt (JPG, PNG, or PDF) *</label>
              <div class="upload-zone" onclick="document.getElementById('receiptFile').click()">
                <div class="uz-icon">📎</div>
                <div class="uz-text" id="uzFileName">Tap to choose receipt image or PDF</div>
                <div class="uz-sub">Max size 5MB</div>
                <img id="receiptPreview" class="proof-thumb" style="display:none;margin-top:0.75rem;" />
              </div>
              <input type="file" id="receiptFile" accept="image/jpeg,image/png,application/pdf" style="display:none;" required />
            </div>
            <button type="submit" id="submitProofBtn" class="btn btn-primary btn-block btn-lg">Submit Receipt for Approval</button>
          </form>
        </div>
      </div>
    `;
  },

  'payment-proof_init'() {
    let selectedPlan = 'monthly';
    const user = App.currentUser || { role: 'passenger', town: 'Buka Town' };
    const role = user.role === 'driver' ? 'driver' : 'passenger';
    let selectedAmount = PRICING[role].monthly.amount;

    document.querySelectorAll('#proofPlanCards .plan-opt').forEach(el => {
      el.addEventListener('click', () => {
        document.querySelectorAll('#proofPlanCards .plan-opt').forEach(p => p.classList.remove('selected'));
        el.classList.add('selected');
        selectedPlan = el.dataset.plan;
        selectedAmount = parseFloat(el.dataset.amount);
        document.getElementById('proofAmountText').textContent = `PGK ${selectedAmount.toFixed(2)}`;
      });
    });

    const fileInput = document.getElementById('receiptFile');
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const f = fileInput.files[0];
        if (!f) return;
        document.getElementById('uzFileName').textContent = f.name;
        const img = document.getElementById('receiptPreview');
        if (f.type.startsWith('image/')) {
          img.src = URL.createObjectURL(f);
          img.style.display = 'inline-block';
        } else {
          img.style.display = 'none';
        }
      });
    }

    const form = document.getElementById('proofForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('proofError');
        const btn = document.getElementById('submitProofBtn');
        const file = fileInput.files[0];
        if (!file) {
          errBox.textContent = 'Please attach your payment receipt.';
          errBox.style.display = 'block';
          return;
        }
        errBox.style.display = 'none';
        btn.disabled = true;
        btn.textContent = 'Uploading receipt...';

        try {
          const refCode = document.getElementById('proofRefCode').textContent.trim();
          const payRes = await DB.createSubscriptionPayment({
            refCode,
            plan: selectedPlan,
            amount: selectedAmount,
            role: user.role,
            town: user.town || 'Buka Town'
          });
          await DB.uploadPaymentProof(payRes.payment.id, file);
          App.toast('Receipt uploaded! Our team will review it shortly.');
          App.navigate('pending-approval');
        } catch (err) {
          errBox.textContent = err.message || 'Could not upload receipt.';
          errBox.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Submit Receipt for Approval';
        }
      });
    }
  },

  // =========================================================================
  // 6. PENDING APPROVAL PAGE
  // =========================================================================
  'pending-approval'(user) {
    const u = user || App.currentUser || {};
    const expiredTrial = u.subscriptionStatus === 'trial_expired';
    return `
      ${renderNavbar(u)}
      <div class="auth-wrap">
        <div class="auth-card" style="text-align:center;">
          <div class="pending-icon">${expiredTrial ? '🎁' : '⏳'}</div>
          <h2>${expiredTrial ? 'Your 5 Free Trips Are Complete' : 'Subscription Under Review'}</h2>
          <p class="auth-sub">${expiredTrial
            ? 'Thank you for riding with BukaRide! Subscribe below to unlock unlimited trips across Buka and Arawa.'
            : 'If you have already uploaded your BSP receipt, our admin team will approve it shortly.'}</p>
          <div class="pending-steps">
            <div class="ps-item done">✓ Account created</div>
            <div class="ps-item active">→ Transfer via BSP & upload receipt</div>
            <div class="ps-item">○ Admin approves & unlocks unlimited rides</div>
          </div>
          <button type="button" class="btn btn-primary btn-block" data-nav="payment-proof">📎 Upload Payment Receipt →</button>
          <button type="button" class="btn btn-outline btn-block" style="margin-top:0.65rem;" onclick="location.reload()">Refresh Status</button>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // 7. PASSENGER DASHBOARD (INTERACTIVE MAP + PIN PICKER + LIVE ROUTE TRACKER + DRIVER PHOTO/LICENSE)
  // =========================================================================
  'passenger-dashboard'(user) {
    return `
      ${renderNavbar(user)}
      <div class="dash-layout">
        <aside class="sidebar">
          <div class="sb-nav">
            <button class="sb-item active" data-nav="passenger-dashboard">🚕 Book a Ride</button>
            <button class="sb-item" data-nav="payment-proof">💳 Subscription</button>
          </div>
          <div class="sb-sub-box">
            <div class="ssb-plan">${user.subscriptionStatus === 'active' ? 'ACTIVE PLAN' : 'FREE TRIAL'}</div>
            <div class="ssb-days">${user.subscriptionStatus === 'active' ? 'Unlimited' : (user.freeTripsRemaining ?? 5) + ' left'}</div>
            <div class="ssb-exp">${user.subscriptionStatus === 'active' ? 'Expires ' + App.formatDate(user.subscriptionExpiry) : 'of 5 free trips'}</div>
          </div>
        </aside>

        <main class="dash-main">
          ${renderTrialBanner(user)}
          <div class="dash-header">
            <h2>Where to, ${(user.name || user.fullName || 'Rider').split(' ')[0]}?</h2>
            <div class="online-count"><span class="pulse-dot"></span> <span id="onlineDriversCount">Checking drivers online...</span></div>
          </div>

          <div id="activeRideTracker" class="ride-box" style="display:none;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
              <h3 id="trackerHeaderTitle" style="margin:0;">Ride Status</h3>
              <span id="trackerStatusBadge" class="status-pill status-pending">Requested</span>
            </div>

            <!-- Assigned Driver Details Banner -->
            <div id="assignedDriverBanner" style="display:none;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:0.85rem;margin-bottom:0.85rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;">
                <div style="display:flex;align-items:center;gap:0.75rem;">
                  <img id="assignedDriverPhoto" src="" alt="Driver" style="display:none;width:54px;height:54px;border-radius:50%;object-fit:cover;border:2px solid var(--teal);flex-shrink:0;" />
                  <div>
                    <div id="assignedBannerSubtitle" style="font-size:0.72rem;font-weight:700;color:#065f46;text-transform:uppercase;letter-spacing:0.5px;">Your Driver Is On The Way</div>
                    <div id="assignedDriverName" style="font-weight:700;font-size:1.05rem;color:#0f172a;margin-top:0.15rem;"></div>
                    <div id="assignedDriverVehicle" style="font-size:0.85rem;color:#475569;"></div>
                    <div id="assignedRideFareLabel" style="font-size:0.85rem;font-weight:700;color:#065f46;margin-top:0.25rem;"></div>
                    <button type="button" id="assignedViewLicenseBtn" style="display:none;margin-top:0.35rem;background:#fff;border:1px solid #0f766e;color:#0f766e;border-radius:6px;padding:2px 8px;font-size:0.75rem;font-weight:700;cursor:pointer;">🪪 View Driver's License</button>
                  </div>
                </div>
                <a id="assignedDriverCallBtn" href="#" class="btn btn-primary btn-sm" style="text-decoration:none;white-space:nowrap;">📞 Call</a>
              </div>
            </div>

            <!-- Driver Fare Offer Card -->
            <div id="fareOfferBanner" style="display:none;background:#fffbeb;border:2px solid #f59e0b;border-radius:12px;padding:1rem;margin-bottom:0.85rem;">
              <div style="font-size:0.75rem;font-weight:700;color:#b45309;text-transform:uppercase;letter-spacing:0.5px;">Driver Fare Quote Received</div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin:0.4rem 0 0.65rem;gap:0.75rem;">
                <div style="display:flex;align-items:center;gap:0.7rem;">
                  <img id="offerDriverPhoto" src="" alt="Driver" style="display:none;width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid #f59e0b;flex-shrink:0;" />
                  <div>
                    <div id="offerDriverName" style="font-weight:700;font-size:1rem;color:#0f172a;"></div>
                    <div id="offerDriverVehicle" style="font-size:0.82rem;color:#475569;"></div>
                    <button type="button" id="offerViewLicenseBtn" style="display:none;margin-top:0.25rem;background:#fff;border:1px solid #b45309;color:#b45309;border-radius:6px;padding:2px 8px;font-size:0.72rem;font-weight:700;cursor:pointer;">🪪 View Driver's License</button>
                  </div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:0.72rem;color:#64748b;">Proposed Fare</div>
                  <div id="offerFareAmount" style="font-size:1.35rem;font-weight:800;color:#065f46;"></div>
                </div>
              </div>
              <div style="display:flex;gap:0.65rem;">
                <button type="button" id="acceptOfferBtn" class="btn btn-primary btn-sm" style="flex:1;">✓ Accept & Confirm Trip</button>
                <button type="button" id="declineOfferBtn" class="btn btn-outline btn-sm" style="color:var(--coral);border-color:var(--coral);">Decline</button>
              </div>
            </div>

            <div id="trackerRouteSummary" style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:0.75rem;"></div>
            <!-- Live Route Tracker Map (Shown once a ride is active) -->
            <div id="liveTrackerMap" style="height:290px;width:100%;border-radius:12px;border:1px solid var(--border);margin-bottom:0.85rem;z-index:1;"></div>
            <button type="button" id="cancelRideBtn" class="btn btn-outline btn-sm" style="color:var(--coral);border-color:var(--coral);">Cancel Request</button>
          </div>

          <div class="ride-box" id="requestRideBox">
            <h3>Request a Taxi</h3>
            <p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:0.75rem;">
              Select a pin mode below and <strong>tap directly on the map</strong> to set your Pickup (green) and Dropoff (orange) spots.
            </p>
            <div style="display:flex;gap:0.5rem;margin-bottom:0.65rem;flex-wrap:wrap;">
              <button type="button" id="pinModePickup" class="btn btn-primary btn-sm">📍 Set Pickup Pin</button>
              <button type="button" id="pinModeDropoff" class="btn btn-outline btn-sm">🏁 Set Dropoff Pin</button>
              <button type="button" id="useMyGpsBtn" class="btn btn-outline btn-sm">📡 Use My GPS</button>
            </div>
            <!-- Interactive Pickup & Dropoff Map -->
            <div id="passengerBookingMap" style="height:280px;width:100%;border-radius:12px;border:1px solid var(--border);margin-bottom:0.9rem;z-index:1;"></div>

            <form id="rideRequestForm">
              <div class="route-inputs" style="margin-bottom:0.85rem;">
                <div class="ri-row">
                  <span class="stop-dot from"></span>
                  <input type="text" id="pickupInput" required placeholder="Pickup location (tap map or type landmark)" />
                </div>
                <div class="ri-divider"></div>
                <div class="ri-row">
                  <span class="stop-dot to"></span>
                  <input type="text" id="dropoffInput" required placeholder="Destination (tap map or type landmark)" />
                </div>
              </div>
              <button type="submit" id="requestRideBtn" class="btn btn-primary btn-block">Request Ride</button>
            </form>
          </div>

          <div class="section-label">RECENT RIDES</div>
          <div id="recentRidesList"><p class="empty-msg">Loading rides...</p></div>
        </main>

        <!-- Passenger License Viewer Modal -->
        <div id="passengerLicenseModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:10000;align-items:center;justify-content:center;padding:1rem;">
          <div style="background:#fff;border-radius:16px;max-width:520px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 48px rgba(0,0,0,0.28);">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:1rem 1.25rem;border-bottom:1px solid var(--border);">
              <h3 id="plmTitle" style="margin:0;font-size:1.05rem;">Driver's License</h3>
              <button type="button" onclick="document.getElementById('passengerLicenseModal').style.display='none'" style="background:none;border:none;font-size:1.4rem;cursor:pointer;color:var(--muted);">✕</button>
            </div>
            <div id="plmBody" style="padding:1.25rem;overflow:auto;text-align:center;background:#f8fafc;flex:1;"></div>
          </div>
        </div>
      </div>
    `;
  },

  'passenger-dashboard_init'() {
    let activeRideId = null;
    let pinMode = 'pickup';
    let pickupCoords = null;
    let dropoffCoords = null;
    let bookingMap = null;
    let trackerMap = null;
    let bookingPickupMarker = null;
    let bookingDropoffMarker = null;
    let bookingRouteLine = null;
    let bookingDriverMarkers = [];
    let trackerLayers = [];

    const userTown = App.currentUser?.town || 'Buka Town';
    const defaultCenter = TOWN_CENTERS[userTown] || TOWN_CENTERS['Buka Town'];

    const initBookingMap = () => {
      if (typeof L === 'undefined' || bookingMap || !document.getElementById('passengerBookingMap')) return;
      bookingMap = L.map('passengerBookingMap').setView(defaultCenter, 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(bookingMap);

      bookingMap.on('click', (e) => {
        const { lat, lng } = e.latlng;
        if (pinMode === 'pickup') {
          pickupCoords = { lat, lng };
          if (bookingPickupMarker) bookingPickupMarker.setLatLng([lat, lng]);
          else bookingPickupMarker = L.marker([lat, lng], { icon: makeMapPin('#1D9E75', 'P') }).addTo(bookingMap).bindPopup('Pickup Pin');
          const pInput = document.getElementById('pickupInput');
          if (pInput && !pInput.value.trim()) {
            pInput.value = `Pinned Pickup (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          }
          // Automatically switch to dropoff pin mode after setting pickup
          pinMode = 'dropoff';
          document.getElementById('pinModePickup')?.classList.replace('btn-primary', 'btn-outline');
          document.getElementById('pinModeDropoff')?.classList.replace('btn-outline', 'btn-primary');
        } else {
          dropoffCoords = { lat, lng };
          if (bookingDropoffMarker) bookingDropoffMarker.setLatLng([lat, lng]);
          else bookingDropoffMarker = L.marker([lat, lng], { icon: makeMapPin('#D85A30', 'D') }).addTo(bookingMap).bindPopup('Destination Pin');
          const dInput = document.getElementById('dropoffInput');
          if (dInput && !dInput.value.trim()) {
            dInput.value = `Pinned Destination (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          }
        }
        drawBookingRouteLine();
      });
    };

    const drawBookingRouteLine = async () => {
      if (!bookingMap) return;
      if (bookingRouteLine) {
        bookingMap.removeLayer(bookingRouteLine);
        bookingRouteLine = null;
      }
      if (pickupCoords && dropoffCoords) {
        bookingRouteLine = await drawRoadRoute(
          bookingMap,
          pickupCoords.lat, pickupCoords.lng,
          dropoffCoords.lat, dropoffCoords.lng,
          bookingRouteLine,
          { color: '#1D9E75', weight: 4 }
        );
      }
    };

    const updateTrackerMap = async (ride) => {
      if (typeof L === 'undefined' || !document.getElementById('liveTrackerMap')) return;
      if (!trackerMap) {
        trackerMap = L.map('liveTrackerMap').setView(defaultCenter, 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap'
        }).addTo(trackerMap);
      }
      setTimeout(() => trackerMap && trackerMap.invalidateSize(), 150);

      trackerLayers.forEach(layer => trackerMap.removeLayer(layer));
      trackerLayers = [];
      const points = [];

      const pLat = parseFloat(ride.pickupLat);
      const pLng = parseFloat(ride.pickupLng);
      const dLat = parseFloat(ride.dropoffLat);
      const dLng = parseFloat(ride.dropoffLng);
      const drvLat = parseFloat(ride.driverLat);
      const drvLng = parseFloat(ride.driverLng);

      if (!isNaN(pLat) && !isNaN(pLng)) {
        trackerLayers.push(L.marker([pLat, pLng], { icon: makeMapPin('#1D9E75', 'P') }).addTo(trackerMap).bindPopup(`Pickup: ${ride.from}`));
        points.push([pLat, pLng]);
      }
      if (!isNaN(dLat) && !isNaN(dLng)) {
        trackerLayers.push(L.marker([dLat, dLng], { icon: makeMapPin('#D85A30', 'D') }).addTo(trackerMap).bindPopup(`Destination: ${ride.to}`));
        points.push([dLat, dLng]);
      }
      if (!isNaN(drvLat) && !isNaN(drvLng)) {
        trackerLayers.push(L.marker([drvLat, drvLng], { icon: makeMapPin('#0f172a', '🚕') }).addTo(trackerMap).bindPopup(`${ride.driverName || 'Driver'} (Live)`));
        points.push([drvLat, drvLng]);
      }

      if (!isNaN(pLat) && !isNaN(pLng) && !isNaN(dLat) && !isNaN(dLng)) {
        const routeLine = await drawRoadRoute(trackerMap, pLat, pLng, dLat, dLng, null, { color: '#1D9E75', weight: 4 });
        trackerLayers.push(routeLine);
      } else if (points.length >= 2) {
        const line = L.polyline(points, { color: '#1D9E75', weight: 4 }).addTo(trackerMap);
        trackerLayers.push(line);
        trackerMap.fitBounds(line.getBounds(), { padding: [36, 36] });
      } else if (points.length === 1) {
        trackerMap.setView(points[0], 15);
      } else {
        trackerMap.setView(TOWN_CENTERS[ride.town] || defaultCenter, 14);
      }
    };

    // Pin mode toggle buttons
    document.getElementById('pinModePickup')?.addEventListener('click', () => {
      pinMode = 'pickup';
      document.getElementById('pinModePickup')?.classList.replace('btn-outline', 'btn-primary');
      document.getElementById('pinModeDropoff')?.classList.replace('btn-primary', 'btn-outline');
    });
    document.getElementById('pinModeDropoff')?.addEventListener('click', () => {
      pinMode = 'dropoff';
      document.getElementById('pinModeDropoff')?.classList.replace('btn-outline', 'btn-primary');
      document.getElementById('pinModePickup')?.classList.replace('btn-primary', 'btn-outline');
    });
    document.getElementById('useMyGpsBtn')?.addEventListener('click', () => {
      if (!navigator.geolocation) return App.toast('GPS is not supported on this device.', 'error');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          pickupCoords = { lat, lng };
          initBookingMap();
          if (bookingMap) {
            bookingMap.setView([lat, lng], 16);
            if (bookingPickupMarker) bookingPickupMarker.setLatLng([lat, lng]);
            else bookingPickupMarker = L.marker([lat, lng], { icon: makeMapPin('#1D9E75', 'P') }).addTo(bookingMap).bindPopup('My GPS Pickup');
            drawBookingRouteLine();
          }
          const pInput = document.getElementById('pickupInput');
          if (pInput) pInput.value = `My Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          App.toast('Pickup pin set to your GPS location!');
        },
        () => App.toast('Could not access GPS. Please tap the map instead.', 'error')
      );
    });

    initBookingMap();

    const loadPassengerData = async () => {
      try {
        const [drivers, rides] = await Promise.all([
          DB.getOnlineDrivers().catch(() => []),
          DB.getMyRides().catch(() => [])
        ]);

        const countEl = document.getElementById('onlineDriversCount');
        if (countEl) countEl.textContent = `${drivers.length} driver${drivers.length === 1 ? '' : 's'} online`;

        // Show online drivers on the booking map
        if (bookingMap) {
          bookingDriverMarkers.forEach(m => bookingMap.removeLayer(m));
          bookingDriverMarkers = [];
          drivers.forEach(d => {
            const dLat = parseFloat(d.lat);
            const dLng = parseFloat(d.lng);
            if (!isNaN(dLat) && !isNaN(dLng)) {
              const m = L.marker([dLat, dLng], { icon: makeMapPin('#0f172a', '🚕') })
                .addTo(bookingMap)
                .bindPopup(`<strong>${d.name}</strong><br/>${d.vehicle || 'Taxi'}`);
              bookingDriverMarkers.push(m);
            }
          });
        }

        const activeRide = [...rides].reverse().find(r => ['requested', 'fare_offered', 'accepted', 'in_progress'].includes(r.status));
        const tracker = document.getElementById('activeRideTracker');
        const reqBox = document.getElementById('requestRideBox');
        const driverCard = document.getElementById('assignedDriverBanner');
        const offerCard = document.getElementById('fareOfferBanner');
        const badge = document.getElementById('trackerStatusBadge');
        const cancelBtn = document.getElementById('cancelRideBtn');

        if (activeRide) {
          activeRideId = activeRide.id;
          tracker.style.display = 'block';
          reqBox.style.display = 'none';
          badge.textContent = activeRide.status.replace('_', ' ');
          document.getElementById('trackerRouteSummary').textContent = `${activeRide.from} → ${activeRide.to}`;
          updateTrackerMap(activeRide);

          if (activeRide.status === 'accepted' || activeRide.status === 'in_progress') {
            document.getElementById('trackerHeaderTitle').textContent = activeRide.status === 'in_progress'
              ? '🛣️ En Route to Destination'
              : '🚕 Trip Confirmed — Driver En Route';
            badge.style.background = '#d1fae5';
            badge.style.color = '#065f46';
            if (offerCard) offerCard.style.display = 'none';
            driverCard.style.display = 'block';
            const bannerSub = document.getElementById('assignedBannerSubtitle');
            if (bannerSub) {
              bannerSub.textContent = activeRide.status === 'in_progress'
                ? 'On Trip to Destination'
                : 'Your Driver Is On The Way';
            }
            document.getElementById('assignedDriverName').textContent = activeRide.driverName || 'Assigned Driver';
            document.getElementById('assignedDriverVehicle').textContent =
              `${activeRide.driverVehicle || 'Taxi'}${activeRide.driverMake ? ' · ' + activeRide.driverMake : ''}`;

            const assignedPhoto = document.getElementById('assignedDriverPhoto');
            if (assignedPhoto) {
              if (activeRide.driverPhoto) {
                assignedPhoto.src = activeRide.driverPhoto;
                assignedPhoto.style.display = 'block';
              } else {
                assignedPhoto.style.display = 'none';
              }
            }

            const assignedLicBtn = document.getElementById('assignedViewLicenseBtn');
            if (assignedLicBtn) {
              if (activeRide.driverLicense) {
                assignedLicBtn.style.display = 'inline-block';
                assignedLicBtn.onclick = () => showPassengerDriverLicense(activeRide.driverName, activeRide.driverLicense, activeRide.driverLicenseMime);
              } else {
                assignedLicBtn.style.display = 'none';
              }
            }

            const fareVal = parseFloat(activeRide.fareAmount);
            const fareLbl = document.getElementById('assignedRideFareLabel');
            if (fareLbl) fareLbl.textContent = !isNaN(fareVal) && fareVal > 0 ? `Agreed Fare: PGK ${fareVal.toFixed(2)}` : '';

            const callBtn = document.getElementById('assignedDriverCallBtn');
            if (callBtn && activeRide.driverPhone) callBtn.href = `tel:${activeRide.driverPhone}`;
            if (cancelBtn) cancelBtn.style.display = activeRide.status === 'in_progress' ? 'none' : 'inline-flex';
          } else if (activeRide.status === 'fare_offered') {
            document.getElementById('trackerHeaderTitle').textContent = '💰 Fare Quote Received';
            badge.style.background = '#fef3c7';
            badge.style.color = '#92400e';
            driverCard.style.display = 'none';
            if (offerCard) {
              offerCard.style.display = 'block';
              document.getElementById('offerDriverName').textContent = `🚕 ${activeRide.driverName || 'Driver'}`;
              document.getElementById('offerDriverVehicle').textContent =
                `${activeRide.driverVehicle || 'Taxi'}${activeRide.driverMake ? ' · ' + activeRide.driverMake : ''}`;

              const offerPhoto = document.getElementById('offerDriverPhoto');
              if (offerPhoto) {
                if (activeRide.driverPhoto) {
                  offerPhoto.src = activeRide.driverPhoto;
                  offerPhoto.style.display = 'block';
                } else {
                  offerPhoto.style.display = 'none';
                }
              }

              const offerLicBtn = document.getElementById('offerViewLicenseBtn');
              if (offerLicBtn) {
                if (activeRide.driverLicense) {
                  offerLicBtn.style.display = 'inline-block';
                  offerLicBtn.onclick = () => showPassengerDriverLicense(activeRide.driverName, activeRide.driverLicense, activeRide.driverLicenseMime);
                } else {
                  offerLicBtn.style.display = 'none';
                }
              }

              const fareVal = parseFloat(activeRide.fareAmount) || 0;
              document.getElementById('offerFareAmount').textContent = `PGK ${fareVal.toFixed(2)}`;
            }
          } else {
            document.getElementById('trackerHeaderTitle').textContent = '🔎 Finding a Driver Nearby...';
            driverCard.style.display = 'none';
            if (offerCard) offerCard.style.display = 'none';
          }
        } else {
          activeRideId = null;
          tracker.style.display = 'none';
          reqBox.style.display = 'block';
          setTimeout(() => bookingMap && bookingMap.invalidateSize(), 150);
        }

        const list = document.getElementById('recentRidesList');
        if (list) {
          const past = [...rides].reverse();
          list.innerHTML = past.length
            ? past.map(r => `
                <div class="ride-item">
                  <div class="ri-icon">🚕</div>
                  <div class="ri-details">
                    <div class="ri-route">${r.from} → ${r.to}</div>
                    <div class="ri-meta">${App.formatDate(r.date)} · ${r.fareAmount > 0 ? 'PGK ' + parseFloat(r.fareAmount).toFixed(2) : 'Pending quote'}</div>
                  </div>
                  <span class="status-pill status-${r.status}">${r.status.replace('_', ' ')}</span>
                </div>`).join('')
            : '<p class="empty-msg">No rides yet. Request your first ride above!</p>';
        }
      } catch (err) {
        console.error('Passenger dashboard load error:', err);
      }
    };

    window.reloadPassengerDashboard = loadPassengerData;
    window.showPassengerDriverLicense = function(driverName, licenseData, licenseMime) {
      const modal = document.getElementById('passengerLicenseModal');
      const title = document.getElementById('plmTitle');
      const body = document.getElementById('plmBody');
      if (!modal || !body) return;
      if (title) title.textContent = `Driver's License — ${driverName || 'Driver'}`;
      if (licenseMime === 'application/pdf') {
        body.innerHTML = `<iframe src="${licenseData}" style="width:100%;height:60vh;border:none;border-radius:8px;"></iframe>`;
      } else {
        body.innerHTML = `<img src="${licenseData}" alt="Driver License" style="max-width:100%;max-height:65vh;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,0.12);" />`;
      }
      modal.style.display = 'flex';
    };

    const form = document.getElementById('rideRequestForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('requestRideBtn');
        btn.disabled = true;
        btn.textContent = 'Requesting...';
        try {
          await DB.createRideRequest({
            from: document.getElementById('pickupInput').value.trim(),
            to: document.getElementById('dropoffInput').value.trim(),
            town: App.currentUser?.town || 'Buka Town',
            pickupLat: pickupCoords ? pickupCoords.lat : null,
            pickupLng: pickupCoords ? pickupCoords.lng : null,
            dropoffLat: dropoffCoords ? dropoffCoords.lat : null,
            dropoffLng: dropoffCoords ? dropoffCoords.lng : null
          });
          App.toast('Ride requested! Waiting for driver quotes.');
          form.reset();
          pickupCoords = null;
          dropoffCoords = null;
          if (bookingPickupMarker) { bookingMap.removeLayer(bookingPickupMarker); bookingPickupMarker = null; }
          if (bookingDropoffMarker) { bookingMap.removeLayer(bookingDropoffMarker); bookingDropoffMarker = null; }
          if (bookingRouteLine) { bookingMap.removeLayer(bookingRouteLine); bookingRouteLine = null; }
          loadPassengerData();
        } catch (err) {
          App.toast(err.message || 'Could not request ride.', 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = 'Request Ride';
        }
      });
    }

    document.getElementById('acceptOfferBtn')?.addEventListener('click', async () => {
      if (!activeRideId) return;
      try {
        await DB.acceptRideFare(activeRideId);
        App.toast('Fare accepted! Driver is on the way.');
        loadPassengerData();
      } catch (err) { App.toast(err.message, 'error'); }
    });

    document.getElementById('declineOfferBtn')?.addEventListener('click', async () => {
      if (!activeRideId) return;
      try {
        await DB.declineRideFare(activeRideId);
        App.toast('Fare declined. Request reopened to other drivers.');
        loadPassengerData();
      } catch (err) { App.toast(err.message, 'error'); }
    });

    document.getElementById('cancelRideBtn')?.addEventListener('click', async () => {
      if (!activeRideId) return;
      try {
        await DB.updateRideStatus(activeRideId, 'cancelled');
        App.toast('Ride cancelled.');
        loadPassengerData();
      } catch (err) { App.toast(err.message, 'error'); }
    });

    loadPassengerData();
  },

  // =========================================================================
  // 8. DRIVER DASHBOARD (WITH ACTIVE TRIP ROUTE MAP)
  // =========================================================================
  'driver-dashboard'(user) {
    return `
      ${renderNavbar(user)}
      <div class="dash-layout">
        <aside class="sidebar">
          <div class="sb-nav">
            <button class="sb-item active" data-nav="driver-dashboard">🚕 Ride Requests</button>
            <button class="sb-item" data-nav="payment-proof">💳 Subscription</button>
          </div>
          <div class="sb-sub-box">
            <div class="ssb-plan">${user.subscriptionStatus === 'active' ? 'ACTIVE PLAN' : 'FREE TRIAL'}</div>
            <div class="ssb-days">${user.subscriptionStatus === 'active' ? 'Unlimited' : (user.freeTripsRemaining ?? 5) + ' left'}</div>
            <div class="ssb-exp">${user.subscriptionStatus === 'active' ? 'Expires ' + App.formatDate(user.subscriptionExpiry) : 'of 5 free trips'}</div>
          </div>
        </aside>

        <main class="dash-main">
          ${renderTrialBanner(user)}
          <div class="online-toggle-card">
            <div>
              <div class="otc-label">DRIVER STATUS</div>
              <div class="otc-status" id="driverStatusText">${user.isOnline ? 'Online — Visible to Passengers' : 'Offline'}</div>
            </div>
            <button type="button" id="onlineToggleBtn" class="toggle-switch ${user.isOnline ? 'on' : ''}">
              <span class="toggle-knob"></span>
            </button>
          </div>

          <div id="driverActiveMapCard" class="ride-box" style="display:none;">
            <h3 style="margin-bottom:0.5rem;">Active Trip Route</h3>
            <div id="driverActiveRouteText" style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:0.65rem;"></div>
            <div id="driverRouteMap" style="height:260px;width:100%;border-radius:12px;border:1px solid var(--border);z-index:1;"></div>
          </div>

          <div class="section-label">INCOMING RIDE REQUESTS</div>
          <div id="driverRequestsList"><p class="empty-msg">Loading requests...</p></div>

          <div class="section-label">YOUR ACTIVE & RECENT TRIPS</div>
          <div id="driverMyRidesList"><p class="empty-msg">Loading trips...</p></div>
        </main>
      </div>
    `;
  },

  'driver-dashboard_init'() {
    let isOnline = Boolean(App.currentUser?.isOnline);
    let driverMap = null;
    let driverMapLayers = [];
    const userTown = App.currentUser?.town || 'Buka Town';
    const defaultCenter = TOWN_CENTERS[userTown] || TOWN_CENTERS['Buka Town'];

    const renderDriverRouteMap = async (ride) => {
      const card = document.getElementById('driverActiveMapCard');
      if (!ride || typeof L === 'undefined') {
        if (card) card.style.display = 'none';
        return;
      }
      card.style.display = 'block';
      document.getElementById('driverActiveRouteText').textContent =
        `${ride.passengerName || 'Passenger'}: ${ride.from} → ${ride.to}`;

      if (!driverMap) {
        driverMap = L.map('driverRouteMap').setView(defaultCenter, 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap'
        }).addTo(driverMap);
      }
      setTimeout(() => driverMap && driverMap.invalidateSize(), 150);

      driverMapLayers.forEach(l => driverMap.removeLayer(l));
      driverMapLayers = [];
      const points = [];
      const pLat = parseFloat(ride.pickupLat), pLng = parseFloat(ride.pickupLng);
      const dLat = parseFloat(ride.dropoffLat), dLng = parseFloat(ride.dropoffLng);

      if (!isNaN(pLat) && !isNaN(pLng)) {
        driverMapLayers.push(L.marker([pLat, pLng], { icon: makeMapPin('#1D9E75', 'P') }).addTo(driverMap).bindPopup(`Pickup: ${ride.from}`));
        points.push([pLat, pLng]);
      }
      if (!isNaN(dLat) && !isNaN(dLng)) {
        driverMapLayers.push(L.marker([dLat, dLng], { icon: makeMapPin('#D85A30', 'D') }).addTo(driverMap).bindPopup(`Dropoff: ${ride.to}`));
        points.push([dLat, dLng]);
      }
      if (!isNaN(pLat) && !isNaN(pLng) && !isNaN(dLat) && !isNaN(dLng)) {
        const routeLine = await drawRoadRoute(driverMap, pLat, pLng, dLat, dLng, null, { color: '#1D9E75', weight: 4 });
        driverMapLayers.push(routeLine);
      } else if (points.length >= 2) {
        const line = L.polyline(points, { color: '#1D9E75', weight: 4 }).addTo(driverMap);
        driverMapLayers.push(line);
        driverMap.fitBounds(line.getBounds(), { padding: [36, 36] });
      } else if (points.length === 1) {
        driverMap.setView(points[0], 15);
      } else {
        driverMap.setView(TOWN_CENTERS[ride.town] || defaultCenter, 14);
      }
    };

    const toggleBtn = document.getElementById('onlineToggleBtn');
    const statusText = document.getElementById('driverStatusText');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', async () => {
        try {
          isOnline = !isOnline;
          await DB.setDriverOnline(isOnline);
          toggleBtn.classList.toggle('on', isOnline);
          statusText.textContent = isOnline ? 'Online — Visible to Passengers' : 'Offline';
          App.toast(isOnline ? 'You are now online!' : 'You are now offline.');
        } catch (err) {
          isOnline = !isOnline;
          App.toast(err.message, 'error');
        }
      });
    }

    const loadDriverData = async () => {
      try {
        const [requests, myRides] = await Promise.all([
          DB.getPendingRideRequests().catch(() => []),
          DB.getMyRides().catch(() => [])
        ]);

        const activeTrip = [...myRides].reverse().find(r => ['accepted', 'in_progress'].includes(r.status));
        renderDriverRouteMap(activeTrip);

        const reqBox = document.getElementById('driverRequestsList');
        if (reqBox) {
          reqBox.innerHTML = requests.length
            ? requests.map(r => `
                <div class="ride-req-item">
                  <div class="rri-passenger">${r.passengerName || 'Passenger'} <span class="rri-town">· ${r.town || 'Buka Town'}</span></div>
                  <div class="rri-route">
                    <span class="rri-from">${r.from}</span> → <span class="rri-to">${r.to}</span>
                  </div>
                  <div style="display:flex;gap:0.5rem;margin-top:0.75rem;align-items:center;">
                    <input type="number" min="1" step="1" id="fare-${r.id}" placeholder="Fare (PGK)" style="width:120px;padding:0.45rem;border:1px solid var(--border);border-radius:8px;" />
                    <button type="button" class="btn btn-primary btn-sm" onclick="window.sendDriverQuote('${r.id}')">Send Quote</button>
                  </div>
                </div>`).join('')
            : '<p class="empty-msg">No pending ride requests right now.</p>';
        }

        const myBox = document.getElementById('driverMyRidesList');
        if (myBox) {
          const list = [...myRides].reverse();
          myBox.innerHTML = list.length
            ? list.map(r => `
                <div class="ride-item">
                  <div class="ri-icon">🚕</div>
                  <div class="ri-details">
                    <div class="ri-route">${r.from} → ${r.to}</div>
                    <div class="ri-meta">${r.passengerName || 'Passenger'} · ${r.fareAmount > 0 ? 'PGK ' + parseFloat(r.fareAmount).toFixed(2) : 'Quote pending'}</div>
                  </div>
                  ${r.status === 'accepted'
                    ? `<button class="btn btn-primary btn-sm" onclick="window.driverUpdateRide('${r.id}','in_progress')">Start Trip</button>`
                    : r.status === 'in_progress'
                    ? `<button class="btn btn-primary btn-sm" onclick="window.driverUpdateRide('${r.id}','completed')">Complete</button>`
                    : `<span class="status-pill status-${r.status}">${r.status.replace('_', ' ')}</span>`}
                </div>`).join('')
            : '<p class="empty-msg">No trips yet.</p>';
        }
      } catch (err) {
        console.error('Driver dashboard error:', err);
      }
    };

    window.sendDriverQuote = async (rideId) => {
      const val = parseFloat(document.getElementById(`fare-${rideId}`)?.value);
      if (!val || val <= 0) return App.toast('Enter a valid fare in PGK.', 'error');
      try {
        await DB.offerRideFare(rideId, val);
        App.toast(`Fare quote of PGK ${val.toFixed(2)} sent!`);
        loadDriverData();
      } catch (err) { App.toast(err.message, 'error'); }
    };

    window.driverUpdateRide = async (rideId, status) => {
      try {
        await DB.updateRideStatus(rideId, status);
        App.toast(status === 'completed' ? 'Trip completed!' : 'Trip started!');
        loadDriverData();
      } catch (err) { App.toast(err.message, 'error'); }
    };

    loadDriverData();
  },

  // =========================================================================
  // 9. ADMIN DASHBOARD (RECEIPT VIEWER + DRIVER PHOTO & LICENSE VIEWER)
  // =========================================================================
  admin(user) {
    return `
      ${renderNavbar(user)}
      <div class="dash-layout">
        <aside class="sidebar">
          <div class="sb-nav">
            <button class="sb-item active" data-atab="approvals">⏳ Approvals <span class="badge" id="pendingBadge">0</span></button>
            <button class="sb-item" data-atab="members">👥 Members</button>
            <button class="sb-item" data-atab="rides">🚕 All Rides</button>
          </div>
        </aside>

        <main class="dash-main">
          <div class="admin-stats">
            <div class="astat"><div class="astat-num" id="statPending">—</div><div class="astat-lbl">Pending Approvals</div></div>
            <div class="astat"><div class="astat-num" id="statActive">—</div><div class="astat-lbl">Active Subscribers</div></div>
            <div class="astat"><div class="astat-num" id="statDrivers">—</div><div class="astat-lbl">Active Drivers</div></div>
            <div class="astat"><div class="astat-num" id="statRides">—</div><div class="astat-lbl">Total Rides</div></div>
          </div>

          <div id="adminTabApprovals">
            <h3>Pending Payment Approvals</h3>
            <div id="approvalsList"><p class="empty-msg">Loading pending approvals...</p></div>
          </div>

          <div id="adminTabMembers" style="display:none;">
            <h3>All Registered Members</h3>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Name</th><th>Role</th><th>Town</th><th>Phone</th><th>Status</th><th>Docs</th><th>Action</th></tr>
                </thead>
                <tbody id="membersTableBody"></tbody>
              </table>
            </div>
          </div>

          <div id="adminTabRides" style="display:none;">
            <h3>All Rides</h3>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Route</th><th>Passenger</th><th>Driver</th><th>Fare</th><th>Status</th></tr>
                </thead>
                <tbody id="ridesTableBody"></tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <div id="adminDocModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:10000;align-items:center;justify-content:center;padding:1rem;">
        <div style="background:#fff;border-radius:16px;max-width:600px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 48px rgba(0,0,0,0.28);">
          <div style="display:flex;justify-content:space-between;align-items:center;padding:1rem 1.25rem;border-bottom:1px solid var(--border);">
            <h3 id="admTitle" style="margin:0;font-size:1.05rem;">Attachment Viewer</h3>
            <button type="button" onclick="document.getElementById('adminDocModal').style.display='none'" style="background:none;border:none;font-size:1.4rem;cursor:pointer;color:var(--muted);">✕</button>
          </div>
          <div id="admBody" style="padding:1.25rem;overflow:auto;text-align:center;background:#f8fafc;flex:1;"></div>
        </div>
      </div>
    `;
  },

  admin_init() {
    document.querySelectorAll('[data-atab]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-atab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.atab;
        document.getElementById('adminTabApprovals').style.display = tab === 'approvals' ? 'block' : 'none';
        document.getElementById('adminTabMembers').style.display = tab === 'members' ? 'block' : 'none';
        document.getElementById('adminTabRides').style.display = tab === 'rides' ? 'block' : 'none';
      });
    });

    const loadAdmin = async () => {
      try {
        const data = await DB.getAdminDashboard();
        const pending = data.pending || [];
        const users = data.users || [];
        const rides = data.rides || [];

        document.getElementById('pendingBadge').textContent = pending.length;
        document.getElementById('statPending').textContent = pending.length;
        document.getElementById('statActive').textContent = users.filter(u => u.subscriptionStatus === 'active').length;
        document.getElementById('statDrivers').textContent = users.filter(u => u.role === 'driver').length;
        document.getElementById('statRides').textContent = rides.length;

        document.getElementById('approvalsList').innerHTML = pending.length
          ? pending.map(p => `
              <div class="approval-card">
                <div class="ac-header">
                  <div>
                    <div class="ac-name">${p.name} <span class="role-badge role-${p.role}">${p.role}</span></div>
                    <div class="ac-meta">${p.email} · ${p.phone} · ${p.town || 'Buka Town'}</div>
                  </div>
                  <div class="ac-amount">PGK ${parseFloat(p.amount).toFixed(2)}<span class="ac-plan">${p.plan}</span></div>
                </div>
                <div class="ac-ref">Reference: <strong>${p.refCode}</strong></div>
                <div class="ac-actions" style="flex-wrap:wrap;">
                  ${p.hasProof ? `<button class="btn btn-outline btn-sm" onclick="window.viewPaymentProof('${p.id}','${p.refCode}')">📎 View Receipt Attachment</button>` : ''}
                  <button class="btn btn-primary btn-sm" onclick="window.reviewAdminPayment('${p.id}','approved')">Approve</button>
                  <button class="btn btn-outline btn-sm" style="color:var(--coral);border-color:var(--coral);" onclick="window.reviewAdminPayment('${p.id}','rejected')">Reject</button>
                </div>
              </div>`).join('')
          : '<p class="empty-msg">No pending payment approvals right now.</p>';

        document.getElementById('membersTableBody').innerHTML = users.map(u => `
          <tr>
            <td><strong>${u.name}</strong></td>
            <td><span class="role-badge role-${u.role}">${u.role}</span></td>
            <td>${u.town || '—'}</td>
            <td>${u.phone || '—'}</td>
            <td><span class="status-pill status-${u.subscriptionStatus}">${u.subscriptionStatus}</span></td>
            <td>${u.role === 'driver' && (u.hasProfilePhoto || u.hasLicenseDoc)
              ? `<button class="btn btn-outline btn-sm" onclick="window.viewDriverDocs('${u.id}','${u.name}')">🪪 View</button>`
              : '—'}</td>
            <td>${u.role !== 'admin'
              ? `<button class="btn btn-outline btn-sm" style="color:var(--coral);border-color:var(--coral);" onclick="window.removeAdminUser('${u.id}')">Remove</button>`
              : 'Admin'}</td>
          </tr>`).join('');

        document.getElementById('ridesTableBody').innerHTML = rides.map(r => `
          <tr>
            <td>${r.from} → ${r.to}</td>
            <td>${r.passengerName || '—'}</td>
            <td>${r.driverName || '—'}</td>
            <td>${r.fareAmount > 0 ? 'PGK ' + parseFloat(r.fareAmount).toFixed(2) : '—'}</td>
            <td><span class="status-pill status-${r.status}">${r.status}</span></td>
          </tr>`).join('');
      } catch (err) {
        console.error('Admin load error:', err);
        document.getElementById('approvalsList').innerHTML = `<p class="empty-msg" style="color:var(--coral);">${err.message}</p>`;
      }
    };

    window.viewPaymentProof = async (paymentId, refCode) => {
      try {
        const res = await DB.getPaymentProof(paymentId);
        const modal = document.getElementById('adminDocModal');
        document.getElementById('admTitle').textContent = `Payment Receipt — ${refCode}`;
        document.getElementById('admBody').innerHTML = res.proofMimeType === 'application/pdf'
          ? `<iframe src="${res.proofData}" style="width:100%;height:65vh;border:none;"></iframe>`
          : `<img src="${res.proofData}" style="max-width:100%;max-height:70vh;border-radius:10px;" />`;
        modal.style.display = 'flex';
      } catch (err) { App.toast(err.message, 'error'); }
    };

    window.viewDriverDocs = async (userId, name) => {
      try {
        const res = await DB.getDriverDocuments(userId);
        const modal = document.getElementById('adminDocModal');
        document.getElementById('admTitle').textContent = `Driver Documents — ${name}`;
        let html = '';
        if (res.profilePhotoData) {
          html += `<div style="margin-bottom:1rem;"><strong>Profile Picture</strong><br/><img src="${res.profilePhotoData}" style="max-width:220px;border-radius:12px;margin-top:0.5rem;" /></div>`;
        }
        if (res.licenseDocData) {
          html += `<div><strong>Driver's License Copy</strong><br/>` + (res.licenseDocMime === 'application/pdf'
            ? `<iframe src="${res.licenseDocData}" style="width:100%;height:45vh;border:none;margin-top:0.5rem;"></iframe>`
            : `<img src="${res.licenseDocData}" style="max-width:100%;max-height:45vh;border-radius:10px;margin-top:0.5rem;" />`) + `</div>`;
        }
        document.getElementById('admBody').innerHTML = html || '<p>No documents uploaded yet.</p>';
        modal.style.display = 'flex';
      } catch (err) { App.toast(err.message, 'error'); }
    };

    window.reviewAdminPayment = async (paymentId, decision) => {
      try {
        await DB.reviewPayment(paymentId, decision);
        App.toast(`Payment ${decision}.`);
        loadAdmin();
      } catch (err) { App.toast(err.message, 'error'); }
    };

    window.removeAdminUser = async (userId) => {
      try {
        await DB.deleteUser(userId);
        App.toast('Member removed.');
        loadAdmin();
      } catch (err) { App.toast(err.message, 'error'); }
    };

    loadAdmin();
  }
};

window.Pages = Pages;
