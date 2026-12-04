// BukaRide - Page Renderers (Connected to Live Backend API)
const Pages = {};

// ─── HOME / LANDING ───────────────────────────────────────────────────────────
Pages['home'] = function() {
  return `
  <div class="landing">
    <nav class="nav">
      <div class="nav-logo">buka<span>ride</span></div>
      <div class="nav-links">
        <a href="#" data-nav="login" class="nav-link">Sign in</a>
        <a href="#" data-nav="register-passenger" class="btn btn-sm btn-outline">Get started</a>
      </div>
    </nav>

    <section class="hero">
      <div class="hero-label">Bougainville's ride platform</div>
      <h1 class="hero-title">Move around<br><span class="accent">Buka & Arawa</span><br>with ease.</h1>
      <p class="hero-body">Subscribe once. Ride anytime. BukaRide connects passengers with trusted local taxi drivers across Buka Town and Arawa Town.</p>
      <div class="hero-actions">
        <a href="#" data-nav="register-passenger" class="btn btn-primary btn-lg">I need a ride</a>
        <a href="#" data-nav="register-driver" class="btn btn-secondary btn-lg">I'm a driver</a>
      </div>
    </section>

    <section class="how-section">
      <div class="section-label">How it works</div>
      <div class="steps-grid">
        <div class="step-card">
          <div class="step-num">01</div>
          <h3>Choose your role</h3>
          <p>Sign up as a passenger or taxi driver in Buka Town or Arawa Town.</p>
        </div>
        <div class="step-card">
          <div class="step-num">02</div>
          <h3>Pay via bank transfer</h3>
          <p>Transfer your subscription to our BSP account and upload your proof of payment.</p>
        </div>
        <div class="step-card">
          <div class="step-num">03</div>
          <h3>Get activated</h3>
          <p>Our team verifies your payment within a few hours and activates your account via SMS.</p>
        </div>
        <div class="step-card">
          <div class="step-num">04</div>
          <h3>Start riding</h3>
          <p>Request or accept rides anywhere in Buka and Arawa. No per-trip fees — ever.</p>
        </div>
      </div>
    </section>

    <section class="pricing-section">
      <div class="section-label">Pricing</div>
      <div class="pricing-grid">
        <div class="pricing-card">
          <div class="pricing-role">Passenger</div>
          <div class="pricing-plans">
            <div class="price-row"><span class="price-label">Monthly</span><span class="price-amt">USD $5</span></div>
            <div class="price-row"><span class="price-label">Annual</span><span class="price-amt">USD $50 <em>save 17%</em></span></div>
          </div>
          <a href="#" data-nav="register-passenger" class="btn btn-primary" style="width:100%;margin-top:1.5rem;">Sign up as Passenger</a>
        </div>
        <div class="pricing-card pricing-card--driver">
          <div class="pricing-role">Taxi Driver</div>
          <div class="pricing-plans">
            <div class="price-row"><span class="price-label">Monthly</span><span class="price-amt">USD $15</span></div>
            <div class="price-row"><span class="price-label">Annual</span><span class="price-amt">USD $150 <em>save 17%</em></span></div>
          </div>
          <a href="#" data-nav="register-driver" class="btn btn-driver" style="width:100%;margin-top:1.5rem;">Sign up as Driver</a>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="footer-logo">buka<span>ride</span></div>
      <p>Serving Buka Town &amp; Arawa Town, Bougainville, Papua New Guinea.</p>
      <p class="footer-contact">Questions? WhatsApp us: <strong>+675 7000 0000</strong></p>
      <p class="footer-small">© 2025 BukaRide Ltd. All rights reserved.</p>
    </footer>
  </div>`;
};

// ─── LOGIN ────────────────────────────────────────────────────────────────────
Pages['login'] = function() {
  return `
  <div class="auth-shell">
    <div class="auth-card">
      <a href="#" data-nav="home" class="back-link">← Back</a>
      <div class="auth-logo">buka<span>ride</span></div>
      <h2 class="auth-title">Sign in</h2>
      <p class="auth-sub">Welcome back. Enter your credentials below.</p>
      <div class="form-group">
        <label>Email address</label>
        <input type="email" id="loginEmail" placeholder="you@example.com" />
      </div>
      <div class="form-group">
        <label>Password</label>
        <input type="password" id="loginPassword" placeholder="••••••••" />
      </div>
      <div id="loginError" class="form-error" style="display:none"></div>
      <button class="btn btn-primary btn-block" id="loginBtn" onclick="doLogin()">Sign in</button>
      <p class="auth-footer">Don't have an account? <a href="#" data-nav="register-passenger">Sign up as Passenger</a> or <a href="#" data-nav="register-driver">as Driver</a></p>
    </div>
  </div>`;
};

Pages['login_init'] = function() {
  window.doLogin = async function() {
    const email = document.getElementById('loginEmail').value.trim();
    const pw = document.getElementById('loginPassword').value;
    const err = document.getElementById('loginError');
    const btn = document.getElementById('loginBtn');
    err.style.display = 'none';
    if (!email || !pw) { err.textContent = 'Please fill in all fields.'; err.style.display = 'block'; return; }

    btn.disabled = true;
    btn.textContent = 'Signing in...';
    const result = await App.login(email, pw);
    if (!result.ok) {
      err.textContent = result.error;
      err.style.display = 'block';
      btn.disabled = false;
      btn.textContent = 'Sign in';
    }
  };
  document.addEventListener('keydown', function kd(e){
    if(e.key==='Enter' && document.getElementById('loginBtn')) {
      doLogin();
      document.removeEventListener('keydown',kd);
    }
  });
};

// ─── REGISTER ─────────────────────────────────────────────────────────────────
function registerPage(role) {
  const isDriver = role === 'driver';
  const color = isDriver ? 'driver' : 'primary';
  const prices = isDriver ? { monthly: 15, annual: 150 } : { monthly: 5, annual: 50 };
  return `
  <div class="auth-shell">
    <div class="auth-card auth-card--wide">
      <a href="#" data-nav="home" class="back-link">← Back</a>
      <div class="auth-logo">buka<span>ride</span></div>
      <h2 class="auth-title">Create ${isDriver ? 'Driver' : 'Passenger'} Account</h2>
      <p class="auth-sub">${isDriver ? 'Register your taxi and start accepting rides.' : 'Get unlimited rides in Buka & Arawa.'}</p>

      <div class="form-row">
        <div class="form-group">
          <label>Full name</label>
          <input type="text" id="regName" placeholder="e.g. Maria Toroama" />
        </div>
        <div class="form-group">
          <label>Phone number</label>
          <input type="tel" id="regPhone" placeholder="+675 7XXX XXXX" />
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Email address</label>
          <input type="email" id="regEmail" placeholder="you@example.com" />
        </div>
        <div class="form-group">
          <label>Password</label>
          <input type="password" id="regPassword" placeholder="Minimum 8 characters" />
        </div>
      </div>
      ${isDriver ? `
      <div class="form-row">
        <div class="form-group">
          <label>Vehicle / plate number</label>
          <input type="text" id="regVehicle" placeholder="e.g. PNG 1234" />
        </div>
        <div class="form-group">
          <label>Vehicle make</label>
          <input type="text" id="regMake" placeholder="e.g. Toyota Hiace" />
        </div>
      </div>` : ''}
      <div class="form-group">
        <label>Town</label>
        <select id="regTown">
          <option value="">Select your town</option>
          <option>Buka Town</option>
          <option>Arawa Town</option>
        </select>
      </div>

      <div class="form-group">
        <label>Subscription plan</label>
        <div class="plan-picker">
          <div class="plan-opt plan-opt--selected" id="planMonthly" onclick="selectPlan('monthly')">
            <div class="plan-price">USD $${prices.monthly}</div>
            <div class="plan-name">Monthly</div>
          </div>
          <div class="plan-opt" id="planAnnual" onclick="selectPlan('annual')">
            <div class="plan-price">USD $${prices.annual}</div>
            <div class="plan-name">Annual <span class="plan-save">Save 17%</span></div>
          </div>
        </div>
      </div>

      <div id="regError" class="form-error" style="display:none"></div>
      <button class="btn btn-${color} btn-block" id="regBtn" onclick="doRegister('${role}')">Continue to Payment →</button>
      <p class="auth-footer">Already have an account? <a href="#" data-nav="login">Sign in</a></p>
    </div>
  </div>`;
}

Pages['register-passenger'] = function() { return registerPage('passenger'); };
Pages['register-driver'] = function() { return registerPage('driver'); };

function registerInit() {
  window._selectedPlan = 'monthly';
  window.selectPlan = function(plan) {
    window._selectedPlan = plan;
    document.getElementById('planMonthly').classList.toggle('plan-opt--selected', plan === 'monthly');
    document.getElementById('planAnnual').classList.toggle('plan-opt--selected', plan === 'annual');
  };
  window.doRegister = async function(role) {
    const name = document.getElementById('regName').value.trim();
    const phone = document.getElementById('regPhone').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const town = document.getElementById('regTown').value;
    const err = document.getElementById('regError');
    const btn = document.getElementById('regBtn');
    err.style.display = 'none';

    if (!name || !phone || !email || !password || !town) {
      err.textContent = 'Please fill in all required fields.';
      err.style.display = 'block';
      return;
    }
    if (password.length < 8) {
      err.textContent = 'Password must be at least 8 characters.';
      err.style.display = 'block';
      return;
    }

    const vehicle = document.getElementById('regVehicle') ? document.getElementById('regVehicle').value.trim() : '';
    const make = document.getElementById('regMake') ? document.getElementById('regMake').value.trim() : '';
    const prices = role === 'driver' ? { monthly: 15, annual: 150 } : { monthly: 5, annual: 50 };
    const amount = prices[window._selectedPlan];
    const refCode = App.genRef(role);

    btn.disabled = true;
    btn.textContent = 'Creating account...';

    try {
      const res = await DB.register({
        name, phone, email, password, town, role, vehicle, make,
        plan: window._selectedPlan,
        amount,
        refCode,
        tosAccepted: true
      });

      App.currentUser = res.user;
      App.navigate('payment', { user: res.user, payment: res.payment });
    } catch (e) {
      err.textContent = e.message || 'Registration failed.';
      err.style.display = 'block';
      btn.disabled = false;
      btn.textContent = 'Continue to Payment →';
    }
  };
}

Pages['register-passenger_init'] = registerInit;
Pages['register-driver_init'] = registerInit;

// ─── PAYMENT ──────────────────────────────────────────────────────────────────
Pages['payment'] = function() {
  const data = App._navData || {};
  const pay = data.payment || {};
  const user = data.user || App.currentUser || {};
  return `
  <div class="auth-shell">
    <div class="auth-card auth-card--wide">
      <div class="auth-logo">buka<span>ride</span></div>
      <h2 class="auth-title">Bank Transfer Payment</h2>
      <p class="auth-sub">Transfer your subscription fee to the account below, then upload your proof of payment.</p>

      <div class="bank-box">
        <div class="bank-box__title">BSP Bank Transfer Details</div>
        <div class="bank-row"><span>Bank</span><strong>Bank South Pacific (BSP)</strong></div>
        <div class="bank-row"><span>Account name</span><strong>BukaRide Ltd.</strong></div>
        <div class="bank-row"><span>Account number</span><strong>1000 2345 6789</strong></div>
        <div class="bank-row"><span>Currency</span><strong>USD</strong></div>
        <div class="bank-row"><span>Amount</span><strong class="accent-text">USD $${pay.amount || '—'}</strong></div>
        <div class="bank-row"><span>Reference code</span><strong class="accent-text">${pay.refCode || '—'}</strong></div>
      </div>

      <div class="info-box">
        <strong>⚠ Important:</strong> You must include your reference code <strong>${pay.refCode || ''}</strong> in the transfer description so we can match your payment.
      </div>

      <div class="form-group">
        <label>Upload proof of payment</label>
        <div class="upload-zone" id="uploadZone" onclick="triggerUpload()">
          <div class="upload-icon">↑</div>
          <p>Tap to attach screenshot or photo</p>
          <p class="upload-sub">JPG, PNG or PDF accepted (Max 5MB)</p>
          <div class="upload-filename" id="uploadFilename" style="display:none"></div>
        </div>
        <input type="file" id="fileInput" accept="image/*,.pdf" style="display:none" onchange="handleFile(this)" />
      </div>

      <div id="payError" class="form-error" style="display:none"></div>
      <button class="btn btn-primary btn-block" id="paySubmitBtn" onclick="submitPayment('${pay.id || ''}', '${user.id || ''}')">Submit for Review</button>
      <p class="auth-footer">Need help? WhatsApp us: <strong>+675 7000 0000</strong></p>
    </div>
  </div>`;
};

Pages['payment_init'] = function() {
  window._uploadedFile = null;
  window.triggerUpload = function() { document.getElementById('fileInput').click(); };
  window.handleFile = function(input) {
    if (input.files && input.files[0]) {
      window._uploadedFile = input.files[0];
      const fn = document.getElementById('uploadFilename');
      fn.textContent = '✓ ' + input.files[0].name;
      fn.style.display = 'block';
      document.getElementById('uploadZone').classList.add('upload-zone--done');
    }
  };
  window.submitPayment = async function(payId, userId) {
    const err = document.getElementById('payError');
    const btn = document.getElementById('paySubmitBtn');
    err.style.display = 'none';
    if (!window._uploadedFile) {
      err.textContent = 'Please upload your proof of payment before submitting.';
      err.style.display = 'block';
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Uploading proof...';

    try {
      if (payId) {
        await DB.uploadPaymentProof(payId, window._uploadedFile);
      }
      App.navigate('pending-approval', { payId, userId });
    } catch (e) {
      err.textContent = e.message || 'Upload failed. Please try again.';
      err.style.display = 'block';
      btn.disabled = false;
      btn.textContent = 'Submit for Review';
    }
  };
};

// ─── PENDING APPROVAL ─────────────────────────────────────────────────────────
Pages['pending-approval'] = function(user) {
  const u = user || App.currentUser || {};
  return `
  <div class="auth-shell">
    <div class="auth-card" style="text-align:center">
      <div class="auth-logo">buka<span>ride</span></div>
      <div class="pending-icon">⏳</div>
      <h2 class="auth-title">Payment under review</h2>
      <p class="auth-sub">Our team will verify your bank transfer within <strong>2–4 hours</strong> during business hours (Mon–Fri, 8am–5pm PNGT).</p>
      <p class="auth-sub">You'll receive an <strong>SMS notification</strong> once your account is activated.</p>
      ${u.id ? `
      <div class="bank-box" style="text-align:left;margin:1.5rem 0">
        <div class="bank-row"><span>Name</span><strong>${u.name}</strong></div>
        <div class="bank-row"><span>Role</span><strong style="text-transform:capitalize">${u.role}</strong></div>
        <div class="bank-row"><span>Town</span><strong>${u.town || '—'}</strong></div>
        <div class="bank-row"><span>Status</span><strong style="color:var(--amber)">Pending verification</strong></div>
      </div>` : ''}
      <p style="font-size:0.85rem;color:var(--muted);margin-bottom:1rem;">Questions? WhatsApp: <strong>+675 7000 0000</strong></p>
      <button class="btn btn-outline btn-block" data-logout>Sign out</button>
    </div>
  </div>`;
};

// ─── PASSENGER DASHBOARD ──────────────────────────────────────────────────────
Pages['passenger-dashboard'] = function(user) {
  const u = user || {};
  const daysLeft = App.daysUntil(u.subscriptionExpiry);

  return `
  <div class="dashboard">
    <header class="dash-header">
      <div class="dash-logo">buka<span>ride</span></div>
      <div class="dash-user">
        <span class="dash-name">${u.name || 'Passenger'}</span>
        <button class="btn btn-sm btn-ghost" data-logout>Sign out</button>
      </div>
    </header>

    <div class="dash-body">
      <div class="dash-sidebar">
        <nav class="side-nav">
          <a href="#" class="side-link active" onclick="showDashTab('home',this)">🏠 Home</a>
          <a href="#" class="side-link" onclick="showDashTab('history',this)">📋 Ride History</a>
          <a href="#" class="side-link" onclick="showDashTab('profile',this)">👤 Profile</a>
          <a href="#" class="side-link" onclick="showDashTab('renew',this)">🔄 Renew Subscription</a>
        </nav>
        <div class="sub-status-box">
          <div class="ssb-plan">${u.subscriptionPlan === 'annual' ? 'Annual' : 'Monthly'} plan</div>
          <div class="ssb-days ${daysLeft < 7 ? 'ssb-days--warn' : ''}">${daysLeft} days left</div>
          <div class="ssb-expiry">Expires ${App.formatDate(u.subscriptionExpiry)}</div>
        </div>
      </div>

      <div class="dash-content">
        <!-- HOME TAB -->
        <div id="tab-home" class="tab-panel active">
          <div class="dash-greeting">
            <h1>Good day, ${(u.name || '').split(' ')[0]}! 👋</h1>
            <p id="onlineDriversStatus">Checking nearby drivers...</p>
          </div>

          <div class="ride-request-card">
            <h3>Request a Ride</h3>
            <div class="loc-fields">
              <div class="loc-field">
                <span class="loc-dot loc-dot--green"></span>
                <input type="text" id="rideFrom" placeholder="Your pickup location" value="${u.town || ''}" />
              </div>
              <div class="loc-separator"></div>
              <div class="loc-field">
                <span class="loc-dot loc-dot--red"></span>
                <input type="text" id="rideTo" placeholder="Where to?" />
              </div>
            </div>
            <div class="form-group" style="margin-top:1rem">
              <label>Town</label>
              <select id="rideTown">
                <option ${(u.town||'').includes('Buka') ? 'selected' : ''}>Buka Town</option>
                <option ${(u.town||'').includes('Arawa') ? 'selected' : ''}>Arawa Town</option>
              </select>
            </div>
            <button class="btn btn-primary btn-block" id="reqRideBtn" style="margin-top:1rem" onclick="doRequestRide()">🚕 Request Ride</button>
          </div>

          <div class="section-heading">Recent rides</div>
          <div class="rides-list" id="recentRidesList"><p class="empty-state">Loading rides...</p></div>
        </div>

        <!-- HISTORY TAB -->
        <div id="tab-history" class="tab-panel" style="display:none">
          <h2 class="tab-title">Ride History</h2>
          <div class="rides-list" id="fullRidesList"><p class="empty-state">Loading ride history...</p></div>
        </div>

        <!-- PROFILE TAB -->
        <div id="tab-profile" class="tab-panel" style="display:none">
          <h2 class="tab-title">Your Profile</h2>
          <div class="profile-card">
            <div class="profile-avatar">${(u.name||'?').split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}</div>
            <div class="profile-details">
              <div class="profile-field"><span>Name</span><strong>${u.name}</strong></div>
              <div class="profile-field"><span>Phone</span><strong>${u.phone}</strong></div>
              <div class="profile-field"><span>Email</span><strong>${u.email}</strong></div>
              <div class="profile-field"><span>Town</span><strong>${u.town}</strong></div>
              <div class="profile-field"><span>Plan</span><strong style="text-transform:capitalize">${u.subscriptionPlan || '—'}</strong></div>
              <div class="profile-field"><span>Status</span><strong style="color:var(--green)">● Active</strong></div>
              <div class="profile-field"><span>Expires</span><strong>${App.formatDate(u.subscriptionExpiry)}</strong></div>
            </div>
          </div>
        </div>

        <!-- RENEW TAB -->
        <div id="tab-renew" class="tab-panel" style="display:none">
          <h2 class="tab-title">Renew Subscription</h2>
          <p style="color:var(--muted);margin-bottom:1.5rem">Your current plan expires on <strong>${App.formatDate(u.subscriptionExpiry)}</strong>. Choose a plan to renew.</p>
          <div class="plan-picker" style="max-width:400px">
            <div class="plan-opt plan-opt--selected" id="renewMonthly" onclick="selectRenewPlan('monthly','passenger')">
              <div class="plan-price">USD $5</div>
              <div class="plan-name">Monthly</div>
            </div>
            <div class="plan-opt" id="renewAnnual" onclick="selectRenewPlan('annual','passenger')">
              <div class="plan-price">USD $50</div>
              <div class="plan-name">Annual <span class="plan-save">Save 17%</span></div>
            </div>
          </div>
          <button class="btn btn-primary" style="margin-top:1.5rem" onclick="goRenew('passenger','${u.id}')">Continue to Payment →</button>
        </div>
      </div>
    </div>
  </div>`;
};

Pages['passenger-dashboard_init'] = async function() {
  async function loadPassengerData() {
    try {
      const [drivers, rides] = await Promise.all([DB.getOnlineDrivers(), DB.getMyRides()]);
      const statusEl = document.getElementById('onlineDriversStatus');
      if (statusEl) {
        const count = drivers.length;
        statusEl.innerHTML = count > 0
          ? `<span class="online-dot"></span>${count} driver${count > 1 ? 's' : ''} online nearby`
          : 'No drivers currently online — check back soon.';
      }

      const recentEl = document.getElementById('recentRidesList');
      if (recentEl) {
        recentEl.innerHTML = rides.slice(-5).reverse().map(r => `
          <div class="ride-item">
            <div class="ride-icon">🚕</div>
            <div class="ride-info">
              <div class="ride-route">${r.from} → ${r.to}</div>
              <div class="ride-date">${App.formatDate(r.date)} · ${r.status}</div>
            </div>
            <span class="ride-status">${r.status}</span>
          </div>`).join('') || '<p class="empty-state">No rides yet. Request your first ride!</p>';
      }

      const fullEl = document.getElementById('fullRidesList');
      if (fullEl) {
        fullEl.innerHTML = rides.length ? rides.slice().reverse().map(r => `
          <div class="ride-item">
            <div class="ride-icon">🚕</div>
            <div class="ride-info">
              <div class="ride-route">${r.from} → ${r.to}</div>
              <div class="ride-date">${App.formatDate(r.date)} at ${App.formatTime(r.date)}</div>
            </div>
            <span class="ride-status">${r.status}</span>
          </div>`).join('') : '<p class="empty-state">No ride history yet.</p>';
      }
    } catch (e) {
      console.error(e);
    }
  }
  loadPassengerData();

  window.showDashTab = function(tab, el) {
    document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.side-link').forEach(l => l.classList.remove('active'));
    const panel = document.getElementById('tab-' + tab);
    if (panel) panel.style.display = 'block';
    if (el) el.classList.add('active');
  };

  window.doRequestRide = async function() {
    const from = document.getElementById('rideFrom').value.trim();
    const to = document.getElementById('rideTo').value.trim();
    const town = document.getElementById('rideTown').value;
    const btn = document.getElementById('reqRideBtn');
    if (!from || !to) { App.toast('Please enter pickup and destination.', 'error'); return; }

    btn.disabled = true;
    btn.textContent = 'Requesting...';
    try {
      await DB.createRideRequest({ from, to, town });
      App.toast('Ride requested! A nearby driver will accept shortly.', 'success');
      document.getElementById('rideTo').value = '';
      loadPassengerData();
    } catch (e) {
      App.toast(e.message || 'Could not request ride.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '🚕 Request Ride';
    }
  };

  window.selectRenewPlan = function(plan) {
    window._renewPlan = plan;
    document.getElementById('renewMonthly').classList.toggle('plan-opt--selected', plan==='monthly');
    document.getElementById('renewAnnual').classList.toggle('plan-opt--selected', plan==='annual');
  };
  window._renewPlan = 'monthly';

  window.goRenew = async function(role) {
    const prices = role==='driver' ? {monthly:15,annual:150} : {monthly:5,annual:50};
    const plan = window._renewPlan;
    try {
      const res = await DB.createSubscriptionPayment({
        refCode: App.genRef(role),
        plan,
        amount: prices[plan],
        role,
        town: App.currentUser.town
      });
      App.navigate('payment', { payment: res.payment, user: App.currentUser });
    } catch (e) {
      App.toast(e.message || 'Could not initiate renewal.', 'error');
    }
  };
};

// ─── DRIVER DASHBOARD ─────────────────────────────────────────────────────────
Pages['driver-dashboard'] = function(user) {
  const u = user || {};
  const daysLeft = App.daysUntil(u.subscriptionExpiry);

  return `
  <div class="dashboard">
    <header class="dash-header">
      <div class="dash-logo">buka<span>ride</span></div>
      <div class="dash-user">
        <span class="dash-name">${u.name || 'Driver'}</span>
        <button class="btn btn-sm btn-ghost" data-logout>Sign out</button>
      </div>
    </header>

    <div class="dash-body">
      <div class="dash-sidebar">
        <nav class="side-nav">
          <a href="#" class="side-link active" onclick="showDashTab('home',this)">🏠 Home</a>
          <a href="#" class="side-link" onclick="showDashTab('history',this)">📋 Ride History</a>
          <a href="#" class="side-link" onclick="showDashTab('profile',this)">👤 Profile</a>
          <a href="#" class="side-link" onclick="showDashTab('renew',this)">🔄 Renew</a>
        </nav>
        <div class="sub-status-box sub-status-box--driver">
          <div class="ssb-plan">${u.subscriptionPlan === 'annual' ? 'Annual' : 'Monthly'} plan</div>
          <div class="ssb-days ${daysLeft < 7 ? 'ssb-days--warn' : ''}">${daysLeft} days left</div>
          <div class="ssb-expiry">Expires ${App.formatDate(u.subscriptionExpiry)}</div>
        </div>
      </div>

      <div class="dash-content">
        <!-- HOME TAB -->
        <div id="tab-home" class="tab-panel active">
          <div class="dash-greeting">
            <h1>Ready to drive, ${(u.name||'').split(' ')[0]}! 🚕</h1>
            <p>${u.vehicle ? `Vehicle: ${u.vehicle}${u.make ? ' · ' + u.make : ''}` : 'Go online to receive ride requests.'}</p>
          </div>

          <div class="online-toggle-card">
            <div class="otc-left">
              <div class="otc-label">Driver status</div>
              <div class="otc-status" id="driverStatus">Offline</div>
            </div>
            <div class="toggle-wrap">
              <div class="toggle-switch" id="driverToggle" onclick="toggleOnline()">
                <div class="toggle-knob"></div>
              </div>
            </div>
          </div>

          <div id="rideRequestsSection" style="display:none">
            <div class="section-heading">Incoming requests</div>
            <div id="rideRequestsList"><p class="empty-state">Listening for new requests...</p></div>
          </div>

          <div id="activeRideSection" style="display:none">
            <div class="section-heading">Active ride</div>
            <div id="activeRideCard"></div>
          </div>

          <div class="section-heading">Recent rides</div>
          <div class="rides-list" id="driverRecentRides"><p class="empty-state">Loading rides...</p></div>
        </div>

        <!-- HISTORY TAB -->
        <div id="tab-history" class="tab-panel" style="display:none">
          <h2 class="tab-title">Ride History</h2>
          <div class="rides-list" id="driverFullRides"><p class="empty-state">Loading ride history...</p></div>
        </div>

        <!-- PROFILE TAB -->
        <div id="tab-profile" class="tab-panel" style="display:none">
          <h2 class="tab-title">Your Profile</h2>
          <div class="profile-card">
            <div class="profile-avatar" style="background:var(--amber-light);color:var(--amber-dark)">${(u.name||'?').split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}</div>
            <div class="profile-details">
              <div class="profile-field"><span>Name</span><strong>${u.name}</strong></div>
              <div class="profile-field"><span>Phone</span><strong>${u.phone}</strong></div>
              <div class="profile-field"><span>Email</span><strong>${u.email}</strong></div>
              <div class="profile-field"><span>Town</span><strong>${u.town}</strong></div>
              <div class="profile-field"><span>Vehicle</span><strong>${u.vehicle || '—'}</strong></div>
              <div class="profile-field"><span>Make</span><strong>${u.make || '—'}</strong></div>
              <div class="profile-field"><span>Plan</span><strong style="text-transform:capitalize">${u.subscriptionPlan || '—'}</strong></div>
              <div class="profile-field"><span>Status</span><strong style="color:var(--green)">● Active</strong></div>
              <div class="profile-field"><span>Expires</span><strong>${App.formatDate(u.subscriptionExpiry)}</strong></div>
            </div>
          </div>
        </div>

        <!-- RENEW TAB -->
        <div id="tab-renew" class="tab-panel" style="display:none">
          <h2 class="tab-title">Renew Subscription</h2>
          <p style="color:var(--muted);margin-bottom:1.5rem">Expires <strong>${App.formatDate(u.subscriptionExpiry)}</strong>. Choose a plan to renew.</p>
          <div class="plan-picker" style="max-width:400px">
            <div class="plan-opt plan-opt--selected" id="renewMonthly" onclick="selectRenewPlan('monthly','driver')">
              <div class="plan-price">USD $15</div>
              <div class="plan-name">Monthly</div>
            </div>
            <div class="plan-opt" id="renewAnnual" onclick="selectRenewPlan('annual','driver')">
              <div class="plan-price">USD $150</div>
              <div class="plan-name">Annual <span class="plan-save">Save 17%</span></div>
            </div>
          </div>
          <button class="btn btn-driver" style="margin-top:1.5rem" onclick="goRenew('driver','${u.id}')">Continue to Payment →</button>
        </div>
      </div>
    </div>
  </div>`;
};

Pages['driver-dashboard_init'] = async function() {
  let isOnline = Boolean(App.currentUser && App.currentUser.isOnline);
  updateToggleUI(isOnline);

  async function loadDriverRides() {
    try {
      const rides = await DB.getMyRides();
      const html = rides.length ? rides.slice().reverse().map(r => `
        <div class="ride-item">
          <div class="ride-icon">🧑</div>
          <div class="ride-info">
            <div class="ride-route">${r.from} → ${r.to}</div>
            <div class="ride-date">${App.formatDate(r.date)} · ${r.status}</div>
          </div>
          <span class="ride-status">${r.status}</span>
        </div>`).join('') : '<p class="empty-state">No rides yet.</p>';

      const r1 = document.getElementById('driverRecentRides');
      const r2 = document.getElementById('driverFullRides');
      if (r1) r1.innerHTML = html;
      if (r2) r2.innerHTML = html;
    } catch (e) {
      console.error(e);
    }
  }
  loadDriverRides();

  function updateToggleUI(online) {
    const toggle = document.getElementById('driverToggle');
    const status = document.getElementById('driverStatus');
    const reqSection = document.getElementById('rideRequestsSection');
    if (!toggle) return;
    toggle.classList.toggle('toggle-switch--on', online);
    if (status) { status.textContent = online ? 'Online' : 'Offline'; status.style.color = online ? 'var(--green)' : 'var(--muted)'; }
    if (reqSection) reqSection.style.display = online ? 'block' : 'none';
    if (online) pollRequests();
  }

  window.toggleOnline = async function() {
    const nextState = !isOnline;
    try {
      await DB.setDriverOnline(nextState);
      isOnline = nextState;
      App.currentUser.isOnline = isOnline;
      sessionStorage.setItem('bukaride_user', JSON.stringify(App.currentUser));
      updateToggleUI(isOnline);
      App.toast(isOnline ? 'You are now online!' : 'You are now offline.', isOnline ? 'success' : 'info');
    } catch (e) {
      App.toast(e.message || 'Could not update status.', 'error');
    }
  };

  window.showDashTab = function(tab, el) {
    document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.side-link').forEach(l => l.classList.remove('active'));
    const panel = document.getElementById('tab-' + tab);
    if (panel) panel.style.display = 'block';
    if (el) el.classList.add('active');
  };

  async function pollRequests() {
    const list = document.getElementById('rideRequestsList');
    if (!list) return;
    try {
      const reqs = await DB.getPendingRideRequests();
      if (reqs.length === 0) {
        list.innerHTML = '<p class="empty-state">No pending requests yet. Listening...</p>';
      } else {
        list.innerHTML = reqs.map(r => `
          <div class="ride-request-incoming" id="req_${r.id}">
            <div class="rri-header">
              <div class="rri-passenger">🧑 ${r.passengerName || 'Passenger'}</div>
              <div class="rri-town">${r.town || ''}</div>
            </div>
            <div class="rri-route">
              <span class="rri-from">📍 ${r.from}</span>
              <span class="rri-arrow">→</span>
              <span class="rri-to">🎯 ${r.to}</span>
            </div>
            <div class="rri-actions">
              <button class="btn btn-driver btn-sm" onclick="acceptReq('${r.id}','${(r.passengerName||'Passenger').replace(/'/g,"")}','${r.from.replace(/'/g,"")}','${r.to.replace(/'/g,"")}')">Accept</button>
            </div>
          </div>`).join('');
      }
    } catch (e) {
      console.error(e);
    }
  }

  window.acceptReq = async function(reqId, name, from, to) {
    try {
      await DB.acceptRide(reqId);
      App.toast('Ride accepted!', 'success');
      document.getElementById('rideRequestsSection').style.display = 'none';
      const activeSection = document.getElementById('activeRideSection');
      const activeCard = document.getElementById('activeRideCard');
      activeSection.style.display = 'block';
      activeCard.innerHTML = `
        <div class="active-ride-card">
          <div class="arc-passenger">🧑 ${name}</div>
          <div class="rri-route" style="margin:0.75rem 0">
            <span class="rri-from">📍 ${from}</span>
            <span class="rri-arrow">→</span>
            <span class="rri-to">🎯 ${to}</span>
          </div>
          <button class="btn btn-primary btn-block" onclick="completeRide('${reqId}')">Mark as Complete ✓</button>
        </div>`;
    } catch (e) {
      App.toast(e.message || 'Could not accept ride.', 'error');
      pollRequests();
    }
  };

  window.completeRide = async function(reqId) {
    try {
      await DB.updateRideStatus(reqId, 'completed');
      document.getElementById('activeRideSection').style.display = 'none';
      document.getElementById('rideRequestsSection').style.display = 'block';
      App.toast('Ride completed! Great work.', 'success');
      pollRequests();
      loadDriverRides();
    } catch (e) {
      App.toast(e.message || 'Could not complete ride.', 'error');
    }
  };

  window.selectRenewPlan = function(plan) {
    window._renewPlan = plan;
    document.getElementById('renewMonthly').classList.toggle('plan-opt--selected', plan==='monthly');
    document.getElementById('renewAnnual').classList.toggle('plan-opt--selected', plan==='annual');
  };
  window._renewPlan = 'monthly';

  window.goRenew = async function(role) {
    const prices = { monthly:15, annual:150 };
    const plan = window._renewPlan;
    try {
      const res = await DB.createSubscriptionPayment({
        refCode: App.genRef(role),
        plan,
        amount: prices[plan],
        role,
        town: App.currentUser.town
      });
      App.navigate('payment', { payment: res.payment, user: App.currentUser });
    } catch (e) {
      App.toast(e.message || 'Could not initiate renewal.', 'error');
    }
  };
};

// ─── ADMIN PANEL ──────────────────────────────────────────────────────────────
Pages['admin'] = function(user) {
  return `
  <div class="dashboard">
    <header class="dash-header">
      <div class="dash-logo">buka<span>ride</span> <span class="admin-tag">Admin</span></div>
      <div class="dash-user">
        <span class="dash-name">${(user||{}).name || 'Admin'}</span>
        <button class="btn btn-sm btn-ghost" data-logout>Sign out</button>
      </div>
    </header>

    <div class="dash-body">
      <div class="dash-sidebar">
        <nav class="side-nav">
          <a href="#" class="side-link active" onclick="adminTab('overview',this)">📊 Overview</a>
          <a href="#" class="side-link" onclick="adminTab('pending',this)">⏳ Pending <span class="badge-count" id="adminPendingBadge" style="display:none">0</span></a>
          <a href="#" class="side-link" onclick="adminTab('members',this)">👥 Members</a>
          <a href="#" class="side-link" onclick="adminTab('rides',this)">🚕 Rides</a>
        </nav>
      </div>

      <div class="dash-content">
        <!-- OVERVIEW -->
        <div id="atab-overview" class="tab-panel active">
          <h2 class="tab-title">Overview</h2>
          <div class="stats-grid" id="adminStatsGrid">
            <div class="stat-card"><div class="stat-label">Loading...</div><div class="stat-val">—</div></div>
          </div>
          <div class="section-heading" style="margin-top:2rem">Bank details to share</div>
          <div class="bank-box">
            <div class="bank-row"><span>Bank</span><strong>Bank South Pacific (BSP)</strong></div>
            <div class="bank-row"><span>Account name</span><strong>BukaRide Ltd.</strong></div>
            <div class="bank-row"><span>Account no.</span><strong>1000 2345 6789</strong></div>
            <div class="bank-row"><span>Currency</span><strong>USD</strong></div>
          </div>
        </div>

        <!-- PENDING -->
        <div id="atab-pending" class="tab-panel" style="display:none">
          <h2 class="tab-title">Pending Payments</h2>
          <p style="color:var(--muted);margin-bottom:1.5rem">Review submitted bank transfer proofs and approve or reject below.</p>
          <div class="table-wrap">
            <table class="data-table" id="pendingTable">
              <thead>
                <tr><th>Role</th><th>Name</th><th>Town</th><th>Plan</th><th>Amount</th><th>Ref</th><th>Submitted</th><th>Actions</th></tr>
              </thead>
              <tbody id="adminPendingBody"><tr><td colspan="8" style="text-align:center;padding:2rem">Loading...</td></tr></tbody>
            </table>
          </div>
        </div>

        <!-- MEMBERS -->
        <div id="atab-members" class="tab-panel" style="display:none">
          <h2 class="tab-title">All Members</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Role</th><th>Name</th><th>Phone</th><th>Town</th><th>Status</th><th>Expires</th></tr>
              </thead>
              <tbody id="adminMembersBody"><tr><td colspan="6" style="text-align:center;padding:2rem">Loading...</td></tr></tbody>
            </table>
          </div>
        </div>

        <!-- RIDES -->
        <div id="atab-rides" class="tab-panel" style="display:none">
          <h2 class="tab-title">Ride Requests</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>From</th><th>To</th><th>Status</th><th>Date</th></tr></thead>
              <tbody id="adminRidesBody"><tr><td colspan="4" style="text-align:center;padding:2rem">Loading...</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>`;
};

Pages['admin_init'] = async function() {
  async function loadAdminData() {
    try {
      const { pending, users, rides } = await DB.getAdminDashboard();
      const active = users.filter(u => u.subscriptionStatus === 'active');

      const badge = document.getElementById('adminPendingBadge');
      if (badge) {
        badge.textContent = pending.length;
        badge.style.display = pending.length > 0 ? 'inline-block' : 'none';
      }

      const statsGrid = document.getElementById('adminStatsGrid');
      if (statsGrid) {
        statsGrid.innerHTML = `
          <div class="stat-card"><div class="stat-label">Active Passengers</div><div class="stat-val">${active.filter(u=>u.role==='passenger').length}</div></div>
          <div class="stat-card"><div class="stat-label">Active Drivers</div><div class="stat-val">${active.filter(u=>u.role==='driver').length}</div></div>
          <div class="stat-card"><div class="stat-label">Pending Approvals</div><div class="stat-val ${pending.length > 0 ? 'stat-val--warn' : ''}">${pending.length}</div></div>
          <div class="stat-card"><div class="stat-label">Total Rides</div><div class="stat-val">${rides.length}</div></div>
          <div class="stat-card"><div class="stat-label">Buka Town</div><div class="stat-val">${users.filter(u=>u.town==='Buka Town').length}</div></div>
          <div class="stat-card"><div class="stat-label">Arawa Town</div><div class="stat-val">${users.filter(u=>u.town==='Arawa Town').length}</div></div>
        `;
      }

      const pendingBody = document.getElementById('adminPendingBody');
      if (pendingBody) {
        pendingBody.innerHTML = pending.map(p => `
          <tr id="prow_${p.id}">
            <td><span class="role-badge role-badge--${p.role}">${p.role}</span></td>
            <td><strong>${p.name}</strong><br><small>${p.phone}</small></td>
            <td>${p.town || '—'}</td>
            <td><span class="plan-tag">${p.plan}</span></td>
            <td><strong>$${p.amount}</strong></td>
            <td><code class="ref-code">${p.refCode}</code></td>
            <td>${App.formatDate(p.submittedAt)}</td>
            <td>
              <div class="action-btns">
                <button class="btn btn-xs btn-approve" onclick="adminApprove('${p.id}')">Approve</button>
                <button class="btn btn-xs btn-reject" onclick="adminReject('${p.id}')">Reject</button>
              </div>
            </td>
          </tr>`).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:2rem">No pending payments</td></tr>';
      }

      const membersBody = document.getElementById('adminMembersBody');
      if (membersBody) {
        membersBody.innerHTML = users.map(u => `
          <tr>
            <td><span class="role-badge role-badge--${u.role}">${u.role}</span></td>
            <td><strong>${u.name}</strong></td>
            <td>${u.phone}</td>
            <td>${u.town || '—'}</td>
            <td><span class="status-dot ${u.subscriptionStatus === 'active' ? 'status-dot--active' : 'status-dot--pending'}">${u.subscriptionStatus || 'pending'}</span></td>
            <td>${App.formatDate(u.subscriptionExpiry)}</td>
          </tr>`).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:2rem">No members yet</td></tr>';
      }

      const ridesBody = document.getElementById('adminRidesBody');
      if (ridesBody) {
        ridesBody.innerHTML = rides.map(r => `
          <tr>
            <td>${r.from}</td>
            <td>${r.to}</td>
            <td><span class="status-dot ${r.status==='completed'?'status-dot--active':'status-dot--pending'}">${r.status}</span></td>
            <td>${App.formatDate(r.date)}</td>
          </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:2rem">No rides yet</td></tr>';
      }
    } catch (e) {
      console.error(e);
      App.toast(e.message || 'Failed to load admin data.', 'error');
    }
  }
  loadAdminData();

  window.adminTab = function(tab, el) {
    document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.side-link').forEach(l => l.classList.remove('active'));
    const panel = document.getElementById('atab-' + tab);
    if (panel) panel.style.display = 'block';
    if (el) el.classList.add('active');
  };

  window.adminApprove = async function(payId) {
    try {
      await DB.reviewPayment(payId, 'approved');
      const row = document.getElementById('prow_' + payId);
      if (row) { row.innerHTML = `<td colspan="8" style="text-align:center;color:var(--green);padding:1rem">✓ Approved — account activated</td>`; }
      App.toast('Payment approved and account activated!', 'success');
      loadAdminData();
    } catch (e) {
      App.toast(e.message || 'Approval failed.', 'error');
    }
  };

  window.adminReject = async function(payId) {
    try {
      await DB.reviewPayment(payId, 'rejected', 'Payment proof could not be verified');
      const row = document.getElementById('prow_' + payId);
      if (row) { row.innerHTML = `<td colspan="8" style="text-align:center;color:var(--coral);padding:1rem">✗ Rejected</td>`; }
      App.toast('Payment rejected.', 'error');
      loadAdminData();
    } catch (e) {
      App.toast(e.message || 'Rejection failed.', 'error');
    }
  };
};
