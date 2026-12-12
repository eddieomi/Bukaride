// BukaRide - Page Renderers (Connected to Live Backend API)
const Pages = {};

// Default town coordinates in Bougainville (Buka Town & Arawa Town)
const TOWN_COORDS = {
  'Buka Town': [-5.4319, 154.6725],
  'Arawa Town': [-6.2297, 155.5660]
};

// Dynamically load Leaflet.js & CSS for interactive live maps (zero API key required)
function ensureLeafletLoaded() {
  return new Promise((resolve) => {
    if (window.L) return resolve(window.L);
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    const existingScript = document.getElementById('leaflet-js');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.L));
      return;
    }
    const script = document.createElement('script');
    script.id = 'leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => resolve(window.L);
    document.head.appendChild(script);
  });
}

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
      <p class="auth-sub">One-tap sign in with Gmail, Facebook, WhatsApp, or email.</p>

      <!-- ONE-TAP SOCIAL & WHATSAPP SIGN-IN BUTTONS -->
      <div style="display:flex;flex-direction:column;gap:0.6rem;margin-bottom:1.1rem;">
        <div id="googleBtnContainer" style="display:flex;justify-content:center;"></div>
        <button type="button" class="btn btn-outline btn-block" id="googleFallbackBtn" onclick="triggerGoogleSignIn()" style="display:flex;align-items:center;justify-content:center;gap:0.5rem;border-color:#dadce0;color:#3c4043;background:#fff;">
          <strong style="color:#4285F4;font-size:1.05rem;">G</strong> Continue with Gmail / Google
        </button>
        <button type="button" class="btn btn-block" onclick="triggerFacebookSignIn()" style="display:flex;align-items:center;justify-content:center;gap:0.5rem;background:#1877F2;color:#fff;border:none;">
          <strong style="font-size:1.05rem;">f</strong> Continue with Facebook
        </button>
        <button type="button" class="btn btn-block" onclick="toggleWhatsAppLoginBox()" style="display:flex;align-items:center;justify-content:center;gap:0.5rem;background:#25D366;color:#fff;border:none;">
          <span>💬</span> Continue with WhatsApp
        </button>
      </div>

      <!-- WHATSAPP OTP PANEL (Expandable) -->
      <div id="whatsappAuthBox" style="display:none;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:0.9rem;margin-bottom:1.1rem;">
        <div class="form-group" style="margin-bottom:0.6rem;">
          <label style="font-size:0.8rem;">WhatsApp Phone Number</label>
          <input type="tel" id="waPhoneInput" placeholder="+675 7XXX XXXX" />
        </div>
        <div id="waCodeGroup" style="display:none;margin-bottom:0.6rem;">
          <label style="font-size:0.8rem;">6-Digit WhatsApp Code</label>
          <input type="text" id="waCodeInput" maxlength="6" placeholder="123456" style="letter-spacing:0.25rem;font-weight:700;text-align:center;" />
        </div>
        <button type="button" class="btn btn-primary btn-sm btn-block" id="waActionBtn" onclick="handleWhatsAppAuth()">Send WhatsApp Code</button>
      </div>

      <div style="display:flex;align-items:center;gap:0.75rem;margin:1rem 0;color:var(--muted);font-size:0.8rem;">
        <div style="flex:1;height:1px;background:var(--border);"></div>
        <span>OR WITH EMAIL</span>
        <div style="flex:1;height:1px;background:var(--border);"></div>
      </div>

      <div class="form-group">
        <label>Email address</label>
        <input type="email" id="loginEmail" placeholder="you@example.com" />
      </div>
      <div class="form-group">
        <label>Password</label>
        <input type="password" id="loginPassword" placeholder="••••••••" />
      </div>
      <div id="loginError" class="form-error" style="display:none"></div>
      <button class="btn btn-primary btn-block" id="loginSubmitBtn" onclick="doLogin()">Sign in with Email</button>
      <p class="auth-footer">Don't have an account? <a href="#" data-nav="register-passenger">Sign up as Passenger</a> or <a href="#" data-nav="register-driver">as Driver</a></p>
    </div>
  </div>`;
};

Pages['login_init'] = async function() {
  let waStep = 'phone';
  let normalizedWaPhone = '';
  let authProviders = { googleClientId: '', facebookAppId: '', whatsappEnabled: false };

  // Fetch configured Google Client ID & Facebook App ID from backend
  authProviders = await DB.getAuthProviders();

  // Initialize Google Identity Services if GOOGLE_CLIENT_ID is configured
  if (authProviders.googleClientId) {
    if (!document.getElementById('gsi-script')) {
      const s = document.createElement('script');
      s.id = 'gsi-script';
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = initGoogleButton;
      document.head.appendChild(s);
    } else if (window.google) {
      initGoogleButton();
    }
  }

  function initGoogleButton() {
    if (!window.google || !authProviders.googleClientId) return;
    window.google.accounts.id.initialize({
      client_id: authProviders.googleClientId,
      callback: async (response) => {
        const err = document.getElementById('loginError');
        try {
          const data = await DB.loginWithGoogle(response.credential);
          App.currentUser = data.user;
          if (data.isNewUser) {
            await startNewSocialSubscription(data.user);
          } else {
            App.route();
          }
        } catch (e) {
          if (err) { err.textContent = e.message || 'Google sign-in failed.'; err.style.display = 'block'; }
        }
      }
    });
    const container = document.getElementById('googleBtnContainer');
    const fallbackBtn = document.getElementById('googleFallbackBtn');
    if (container) {
      window.google.accounts.id.renderButton(container, { theme: 'outline', size: 'large', width: 320 });
      if (fallbackBtn) fallbackBtn.style.display = 'none';
    }
  }

  // Initialize Facebook JS SDK if FACEBOOK_APP_ID is configured
  if (authProviders.facebookAppId && !document.getElementById('fb-sdk-script')) {
    window.fbAsyncInit = function() {
      window.FB.init({
        appId: authProviders.facebookAppId,
        cookie: true,
        xfbml: false,
        version: 'v21.0'
      });
    };
    const fbScript = document.createElement('script');
    fbScript.id = 'fb-sdk-script';
    fbScript.src = 'https://connect.facebook.net/en_US/sdk.js';
    fbScript.async = true;
    document.head.appendChild(fbScript);
  }

  // Helper: When a brand-new user signs up via Google/Facebook/WhatsApp, create their initial $5 subscription invoice
  async function startNewSocialSubscription(user) {
    try {
      const payRes = await DB.createSubscriptionPayment({
        refCode: App.genRef(user.role || 'passenger'),
        plan: 'monthly',
        amount: user.role === 'driver' ? 15 : 5,
        role: user.role || 'passenger',
        town: user.town || 'Buka Town'
      });
      App.navigate('payment', { user, payment: payRes.payment });
    } catch (_) {
      App.route();
    }
  }

  window.triggerGoogleSignIn = function() {
    if (!authProviders.googleClientId) {
      App.toast('Add GOOGLE_CLIENT_ID in Render Environment Variables to activate Gmail login.', 'info');
      return;
    }
    if (window.google) window.google.accounts.id.prompt();
  };

  window.triggerFacebookSignIn = function() {
    if (!authProviders.facebookAppId || !window.FB) {
      App.toast('Add FACEBOOK_APP_ID in Render Environment Variables to activate Facebook login.', 'info');
      return;
    }
    window.FB.login(async (response) => {
      const err = document.getElementById('loginError');
      if (response.authResponse && response.authResponse.accessToken) {
        try {
          const data = await DB.loginWithFacebook(response.authResponse.accessToken);
          App.currentUser = data.user;
          if (data.isNewUser) {
            await startNewSocialSubscription(data.user);
          } else {
            App.route();
          }
        } catch (e) {
          if (err) { err.textContent = e.message || 'Facebook login failed.'; err.style.display = 'block'; }
        }
      }
    }, { scope: 'public_profile,email' });
  };

  window.toggleWhatsAppLoginBox = function() {
    const box = document.getElementById('whatsappAuthBox');
    if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
  };

  window.handleWhatsAppAuth = async function() {
    const err = document.getElementById('loginError');
    const btn = document.getElementById('waActionBtn');
    err.style.display = 'none';

    if (waStep === 'phone') {
      const phone = document.getElementById('waPhoneInput').value.trim();
      if (!phone) { err.textContent = 'Enter your WhatsApp phone number.'; err.style.display = 'block'; return; }
      btn.disabled = true;
      btn.textContent = 'Sending code...';
      try {
        const res = await DB.sendWhatsAppOtp(phone);
        normalizedWaPhone = res.phone || phone;
        waStep = 'code';
        document.getElementById('waCodeGroup').style.display = 'block';
        btn.textContent = 'Verify & Sign In';
        if (res.devCode) {
          App.toast(`Test Mode Code: ${res.devCode}`, 'info');
          document.getElementById('waCodeInput').value = res.devCode;
        } else {
          App.toast(res.message || 'Code sent to WhatsApp!', 'success');
        }
      } catch (e) {
        err.textContent = e.message || 'Could not send WhatsApp code.';
        err.style.display = 'block';
        btn.textContent = 'Send WhatsApp Code';
      } finally {
        btn.disabled = false;
      }
    } else {
      const code = document.getElementById('waCodeInput').value.trim();
      if (!code || code.length < 6) { err.textContent = 'Enter the 6-digit code.'; err.style.display = 'block'; return; }
      btn.disabled = true;
      btn.textContent = 'Verifying...';
      try {
        const data = await DB.verifyWhatsAppOtp(normalizedWaPhone, code);
        App.currentUser = data.user;
        if (data.isNewUser) {
          await startNewSocialSubscription(data.user);
        } else {
          App.route();
        }
      } catch (e) {
        err.textContent = e.message || 'Invalid code.';
        err.style.display = 'block';
        btn.textContent = 'Verify & Sign In';
      } finally {
        btn.disabled = false;
      }
    }
  };

  window.doLogin = async function() {
    const email = document.getElementById('loginEmail').value.trim();
    const pw = document.getElementById('loginPassword').value;
    const err = document.getElementById('loginError');
    const btn = document.getElementById('loginSubmitBtn');
    err.style.display = 'none';
    if (!email || !pw) { err.textContent = 'Please fill in all fields.'; err.style.display = 'block'; return; }

    btn.disabled = true;
    btn.textContent = 'Signing in...';
    const result = await App.login(email, pw);
    btn.disabled = false;
    btn.textContent = 'Sign in with Email';

    if (!result.ok) { err.textContent = result.error; err.style.display = 'block'; }
  };
  document.addEventListener('keydown', function kd(e) {
    if (e.key === 'Enter' && document.getElementById('loginEmail')) {
      doLogin();
      document.removeEventListener('keydown', kd);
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
      <button class="btn btn-${color} btn-block" id="regSubmitBtn" onclick="doRegister('${role}')">Continue to Payment →</button>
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
    const btn = document.getElementById('regSubmitBtn');
    err.style.display = 'none';

    if (!name || !phone || !email || !password || !town) { err.textContent = 'Please fill in all required fields.'; err.style.display = 'block'; return; }
    if (password.length < 8) { err.textContent = 'Password must be at least 8 characters.'; err.style.display = 'block'; return; }

    const vehicle = document.getElementById('regVehicle') ? document.getElementById('regVehicle').value.trim() : '';
    const make = document.getElementById('regMake') ? document.getElementById('regMake').value.trim() : '';
    const prices = role === 'driver' ? { monthly: 15, annual: 150 } : { monthly: 5, annual: 50 };
    const amount = prices[window._selectedPlan];
    const refCode = App.genRef(role);

    btn.disabled = true;
    btn.textContent = 'Creating account...';

    try {
      const data = await DB.register({
        name, phone, email, password, town, role,
        vehicle, make, plan: window._selectedPlan, amount, refCode
      });
      App.currentUser = data.user;
      App.navigate('payment', { user: data.user, payment: data.payment });
    } catch (e) {
      err.textContent = e.message || 'Registration failed.';
      err.style.display = 'block';
    } finally {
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
    btn.textContent = 'Uploading receipt...';
    try {
      if (payId) {
        await DB.uploadPaymentProof(payId, window._uploadedFile);
      }
      App.navigate('pending-approval', { payId, userId });
    } catch (e) {
      err.textContent = e.message || 'Failed to upload receipt.';
      err.style.display = 'block';
    } finally {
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
        <div class="bank-row"><span>Town</span><strong>${u.town}</strong></div>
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

          <!-- REQUEST FORM (Shown when passenger has no active trip) -->
          <div class="ride-request-card" id="rideRequestFormCard">
            <h3>Request a Ride</h3>
            <div class="loc-fields">
              <div class="loc-field" style="display:flex;align-items:center;gap:0.4rem;">
                <span class="loc-dot loc-dot--green"></span>
                <input type="text" id="rideFrom" placeholder="Detecting your GPS location..." value="${u.town || ''}" style="flex:1;" />
                <button type="button" id="detectGpsBtn" title="Use current GPS location" onclick="detectPassengerGps(true)" style="background:none;border:1px solid var(--border);border-radius:6px;padding:0.25rem 0.45rem;cursor:pointer;font-size:0.85rem;">🎯</button>
              </div>
              <div class="loc-separator"></div>
              <div class="loc-field">
                <span class="loc-dot loc-dot--red"></span>
                <input type="text" id="rideTo" placeholder="Where to?" />
              </div>
            </div>
            <div id="gpsStatusHint" style="font-size:0.78rem;color:var(--muted);margin-top:0.45rem;">📡 Detecting exact GPS location...</div>
            <div class="form-group" style="margin-top:0.85rem">
              <label>Town</label>
              <select id="rideTown">
                <option ${(u.town||'').includes('Buka') ? 'selected' : ''}>Buka Town</option>
                <option ${(u.town||'').includes('Arawa') ? 'selected' : ''}>Arawa Town</option>
              </select>
            </div>
            <button class="btn btn-primary btn-block" id="reqRideBtn" style="margin-top:1rem" onclick="doRequestRide()">🚕 Request Ride</button>
          </div>

          <!-- LIVE TRIP RADAR & DRIVER TRACKER (Shown when ride is 'requested' or 'accepted') -->
          <div class="ride-request-card" id="liveTripTrackerCard" style="display:none;border:2px solid var(--green);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem">
              <h3 id="trackerHeaderTitle" style="margin:0">📡 Finding a Driver...</h3>
              <span class="ride-status" id="trackerStatusBadge" style="background:var(--amber-light);color:var(--amber-dark)">requested</span>
            </div>

            <div class="rri-route" style="margin-bottom:0.75rem;padding:0.65rem;background:var(--bg);border-radius:8px;">
              <span class="rri-from">📍 <strong id="trackerFrom">—</strong></span>
              <span class="rri-arrow">→</span>
              <span class="rri-to">🎯 <strong id="trackerTo">—</strong></span>
            </div>

            <!-- Assigned Driver Info Box (Only visible once a driver accepts) -->
            <div id="assignedDriverCard" style="display:none;background:#e8f8f0;border:1px solid #b7ebd0;border-radius:10px;padding:0.85rem;margin-bottom:0.85rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <div style="font-size:0.75rem;color:var(--green);font-weight:700;text-transform:uppercase;">Your Driver is on the way</div>
                  <div style="font-size:1.05rem;font-weight:700;margin-top:0.15rem" id="assignedDriverName">—</div>
                  <div style="font-size:0.85rem;color:var(--muted)" id="assignedDriverVehicle">—</div>
                </div>
                <a id="assignedDriverCallBtn" href="#" class="btn btn-sm btn-primary" style="text-decoration:none;">📞 Call</a>
              </div>
            </div>

            <p id="trackerSubtitle" style="font-size:0.85rem;color:var(--muted);margin-bottom:0.65rem;">
              Showing all available online drivers nearby...
            </p>

            <!-- Interactive Live Map Container -->
            <div id="passengerLiveMap" style="height:260px;width:100%;border-radius:12px;border:1px solid var(--border);z-index:1;"></div>

            <button class="btn btn-outline btn-block" id="cancelTripBtn" style="margin-top:0.85rem;color:var(--coral);border-color:var(--coral)" onclick="cancelActiveTrip()">
              Cancel Trip
            </button>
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
  let passengerMap = null;
  let driverMarkersLayer = null;
  let activeTripId = null;
  let pollInterval = null;
  let detectedPickupCoords = null; // Stores { lat, lng } from passenger GPS

  // Automatically pick up passenger's exact GPS location and reverse-geocode street/landmark
  window.detectPassengerGps = function(manualTrigger = false) {
    const hintEl = document.getElementById('gpsStatusHint');
    const fromInput = document.getElementById('rideFrom');
    const townSelect = document.getElementById('rideTown');

    if (!navigator.geolocation) {
      if (hintEl) hintEl.textContent = 'GPS not supported on this browser — enter pickup manually.';
      return;
    }

    if (hintEl) hintEl.textContent = '📡 Acquiring exact GPS coordinates...';

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        detectedPickupCoords = { lat, lng };

        // Auto-select Buka Town or Arawa Town based on closest town center
        const distBuka = Math.hypot(lat - TOWN_COORDS['Buka Town'][0], lng - TOWN_COORDS['Buka Town'][1]);
        const distArawa = Math.hypot(lat - TOWN_COORDS['Arawa Town'][0], lng - TOWN_COORDS['Arawa Town'][1]);
        const nearestTown = distArawa < distBuka ? 'Arawa Town' : 'Buka Town';
        if (townSelect) townSelect.value = nearestTown;

        // Reverse geocode coordinates into a readable local place/road name
        let readablePlace = `${nearestTown} (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
          if (res.ok) {
            const geo = await res.json();
            const addr = geo.address || {};
            const placeName = addr.amenity || addr.building || addr.road || addr.suburb || addr.village || addr.town;
            if (placeName) {
              readablePlace = `${placeName}, ${nearestTown}`;
            }
          }
        } catch (_) {
          // Fallback to coordinate label if offline
        }

        if (fromInput && (!fromInput.dataset.userEdited || manualTrigger)) {
          fromInput.value = readablePlace;
        }
        if (hintEl) {
          hintEl.innerHTML = `<span style="color:var(--green)">✓ Exact GPS locked</span> (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
        }
        if (manualTrigger) App.toast('Pickup updated to your exact GPS location!', 'success');
      },
      () => {
        if (hintEl) hintEl.textContent = 'Location access blocked — using default town. Tap 🎯 to retry.';
        if (manualTrigger) App.toast('Please allow location permission in your browser.', 'error');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  };

  // Track if passenger manually types a custom pickup address so GPS doesn't overwrite it
  const rideFromEl = document.getElementById('rideFrom');
  if (rideFromEl) {
    rideFromEl.addEventListener('input', () => { rideFromEl.dataset.userEdited = 'true'; });
  }
  detectPassengerGps(false);

  function getMarkerCoords(item, fallbackTown, index = 0) {
    if (item && item.lat && item.lng) {
      return [parseFloat(item.lat), parseFloat(item.lng)];
    }
    if (item && item.driverLat && item.driverLng) {
      return [parseFloat(item.driverLat), parseFloat(item.driverLng)];
    }
    const base = TOWN_COORDS[fallbackTown] || TOWN_COORDS['Buka Town'];
    const angle = (index + 1) * 1.3;
    return [base[0] + Math.sin(angle) * 0.004, base[1] + Math.cos(angle) * 0.004];
  }

  async function renderLiveMap(town, activeRide, onlineDrivers) {
    const L = await ensureLeafletLoaded();
    const mapEl = document.getElementById('passengerLiveMap');
    if (!mapEl) return;

    const fallbackCenter = TOWN_COORDS[town] || TOWN_COORDS['Buka Town'];
    const pickupCenter = (activeRide.pickupLat && activeRide.pickupLng)
      ? [parseFloat(activeRide.pickupLat), parseFloat(activeRide.pickupLng)]
      : (detectedPickupCoords ? [detectedPickupCoords.lat, detectedPickupCoords.lng] : fallbackCenter);

    if (!passengerMap) {
      passengerMap = L.map('passengerLiveMap').setView(pickupCenter, 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(passengerMap);
      driverMarkersLayer = L.layerGroup().addTo(passengerMap);
    }

    setTimeout(() => passengerMap && passengerMap.invalidateSize(), 150);
    driverMarkersLayer.clearLayers();

    // Passenger exact GPS pickup pin
    const passengerIcon = L.divIcon({
      html: '<div style="font-size:22px;line-height:1;">📍</div>',
      className: 'bkr-map-pin',
      iconSize: [26, 26],
      iconAnchor: [13, 24]
    });
    L.marker(pickupCenter, { icon: passengerIcon })
      .addTo(driverMarkersLayer)
      .bindPopup(`<strong>Your Pickup:</strong> ${activeRide.from}`);

    const taxiIcon = L.divIcon({
      html: '<div style="font-size:24px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.35));">🚕</div>',
      className: 'bkr-taxi-pin',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    if (activeRide.status === 'accepted') {
      // ONLY show the accepted driver so passenger can track their live location
      const coords = getMarkerCoords(activeRide, town, 0);
      L.marker(coords, { icon: taxiIcon })
        .addTo(driverMarkersLayer)
        .bindPopup(`<strong>${activeRide.driverName || 'Your Driver'}</strong><br>${activeRide.driverVehicle || 'Taxi'}`)
        .openPopup();
      passengerMap.fitBounds([pickupCenter, coords], { padding: [40, 40], maxZoom: 16 });
    } else {
      // Ride is 'requested': show ALL available online drivers nearby
      const bounds = [pickupCenter];
      onlineDrivers.forEach((drv, idx) => {
        const coords = getMarkerCoords(drv, drv.town || town, idx);
        bounds.push(coords);
        L.marker(coords, { icon: taxiIcon })
          .addTo(driverMarkersLayer)
          .bindPopup(`<strong>🚕 ${drv.name}</strong><br>${drv.vehicle || 'Taxi'} ${drv.make ? '· ' + drv.make : ''}`);
      });
      if (bounds.length > 1) {
        passengerMap.fitBounds(bounds, { padding: [35, 35], maxZoom: 16 });
      } else {
        passengerMap.setView(pickupCenter, 15);
      }
    }
  }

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

      // Check if passenger currently has an active ('requested' or 'accepted') ride
      const activeRide = rides.slice().reverse().find(r => r.status === 'requested' || r.status === 'accepted');
      const formCard = document.getElementById('rideRequestFormCard');
      const trackerCard = document.getElementById('liveTripTrackerCard');

      if (activeRide && formCard && trackerCard) {
        activeTripId = activeRide.id;
        formCard.style.display = 'none';
        trackerCard.style.display = 'block';

        document.getElementById('trackerFrom').textContent = activeRide.from;
        document.getElementById('trackerTo').textContent = activeRide.to;
        document.getElementById('trackerStatusBadge').textContent = activeRide.status;

        const driverCard = document.getElementById('assignedDriverCard');
        const cancelBtn = document.getElementById('cancelTripBtn');

        if (activeRide.status === 'accepted') {
          document.getElementById('trackerHeaderTitle').textContent = '🚕 Driver En Route';
          document.getElementById('trackerStatusBadge').style.background = '#d1fae5';
          document.getElementById('trackerStatusBadge').style.color = '#065f46';
          document.getElementById('trackerSubtitle').textContent = 'Live tracking your assigned driver:';
          driverCard.style.display = 'block';
          document.getElementById('assignedDriverName').textContent = activeRide.driverName || 'Assigned Driver';
          document.getElementById('assignedDriverVehicle').textContent =
            `${activeRide.driverVehicle || 'Taxi'}${activeRide.driverMake ? ' · ' + activeRide.driverMake : ''}`;
          const callBtn = document.getElementById('assignedDriverCallBtn');
          if (callBtn && activeRide.driverPhone) {
            callBtn.href = `tel:${activeRide.driverPhone}`;
          }
          if (cancelBtn) {
            cancelBtn.style.display = 'block';
            if (!cancelBtn.dataset.confirming) cancelBtn.textContent = 'Cancel Trip';
          }
        } else {
          document.getElementById('trackerHeaderTitle').textContent = '📡 Finding a Driver...';
          document.getElementById('trackerStatusBadge').style.background = 'var(--amber-light)';
          document.getElementById('trackerStatusBadge').style.color = 'var(--amber-dark)';
          document.getElementById('trackerSubtitle').textContent =
            drivers.length > 0
              ? `Showing ${drivers.length} available driver${drivers.length > 1 ? 's' : ''} nearby. Waiting for acceptance...`
              : 'Waiting for a driver to come online and accept...';
          driverCard.style.display = 'none';
          if (cancelBtn) {
            cancelBtn.style.display = 'block';
            if (!cancelBtn.dataset.confirming) cancelBtn.textContent = 'Cancel Ride Request';
          }
        }

        await renderLiveMap(activeRide.town || App.currentUser.town, activeRide, drivers);
      } else if (formCard && trackerCard) {
        activeTripId = null;
        formCard.style.display = 'block';
        trackerCard.style.display = 'none';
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

  // Auto-refresh every 5 seconds while on the passenger dashboard for live driver movement
  pollInterval = setInterval(() => {
    if (document.getElementById('tab-home')) {
      loadPassengerData();
    } else {
      clearInterval(pollInterval);
    }
  }, 5000);

  window.cancelActiveTrip = async function() {
    if (!activeTripId) return;
    const btn = document.getElementById('cancelTripBtn');

    // Two-tap inline confirmation to prevent accidental cancellation while driver is en route
    if (btn && !btn.dataset.confirming) {
      btn.dataset.confirming = 'true';
      btn.textContent = '⚠️ Tap again to confirm cancellation';
      btn.style.background = '#fee2e2';
      setTimeout(() => {
        if (btn && btn.dataset.confirming) {
          delete btn.dataset.confirming;
          btn.style.background = '';
          btn.textContent = 'Cancel Trip';
        }
      }, 4000);
      return;
    }

    try {
      if (btn) {
        delete btn.dataset.confirming;
        btn.disabled = true;
        btn.textContent = 'Cancelling...';
      }
      await DB.updateRideStatus(activeTripId, 'cancelled');
      App.toast('Trip cancelled.', 'info');
      await loadPassengerData();
    } catch (e) {
      App.toast(e.message || 'Could not cancel trip.', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.style.background = '';
      }
    }
  };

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
    if (!from || !to) { App.toast('Please enter pickup and destination.', 'error'); return; }
    const btn = document.getElementById('reqRideBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Requesting...'; }
    try {
      await DB.createRideRequest({
        from,
        to,
        town: document.getElementById('rideTown').value,
        pickupLat: detectedPickupCoords ? detectedPickupCoords.lat : null,
        pickupLng: detectedPickupCoords ? detectedPickupCoords.lng : null
      });
      App.toast('Ride requested! Showing available drivers...', 'success');
      document.getElementById('rideTo').value = '';
      await loadPassengerData();
    } catch (e) {
      App.toast(e.message || 'Could not request ride.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🚕 Request Ride'; }
    }
  };

  window.selectRenewPlan = function(plan) {
    window._renewPlan = plan;
    document.getElementById('renewMonthly').classList.toggle('plan-opt--selected', plan === 'monthly');
    document.getElementById('renewAnnual').classList.toggle('plan-opt--selected', plan === 'annual');
  };
  window._renewPlan = 'monthly';
  window.goRenew = async function(role, userId) {
    const prices = role === 'driver' ? { monthly: 15, annual: 150 } : { monthly: 5, annual: 50 };
    const plan = window._renewPlan;
    try {
      const data = await DB.createSubscriptionPayment({
        refCode: App.genRef(role),
        plan,
        amount: prices[plan],
        role,
        town: App.currentUser.town
      });
      App.navigate('payment', { payment: data.payment, user: App.currentUser });
    } catch (e) {
      App.toast(e.message || 'Could not start renewal.', 'error');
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
  let gpsWatchId = null;
  let driverPollInterval = null;
  let driverActiveMap = null;
  let driverMapLayer = null;
  let currentDriverCoords = null;
  updateToggleUI(isOnline);

  async function renderDriverPassengerMap(mapContainerId, pickupLat, pickupLng, passengerName, pickupLabel, town) {
    const L = await ensureLeafletLoaded();
    const mapEl = document.getElementById(mapContainerId);
    if (!mapEl) return;

    const fallback = TOWN_COORDS[town] || TOWN_COORDS['Buka Town'];
    const passCoords = (pickupLat && pickupLng)
      ? [parseFloat(pickupLat), parseFloat(pickupLng)]
      : fallback;

    if (mapContainerId === 'driverActiveRideMap') {
      if (!driverActiveMap) {
        driverActiveMap = L.map(mapContainerId).setView(passCoords, 15);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap'
        }).addTo(driverActiveMap);
        driverMapLayer = L.layerGroup().addTo(driverActiveMap);
      }
      setTimeout(() => driverActiveMap && driverActiveMap.invalidateSize(), 150);
      driverMapLayer.clearLayers();

      const passengerIcon = L.divIcon({
        html: '<div style="font-size:24px;line-height:1;">📍</div>',
        className: 'bkr-map-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 26]
      });
      L.marker(passCoords, { icon: passengerIcon })
        .addTo(driverMapLayer)
        .bindPopup(`<strong>🧑 ${passengerName}</strong><br>Pickup: ${pickupLabel}`)
        .openPopup();

      if (currentDriverCoords) {
        const taxiIcon = L.divIcon({
          html: '<div style="font-size:24px;line-height:1;">🚕</div>',
          className: 'bkr-taxi-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        L.marker(currentDriverCoords, { icon: taxiIcon })
          .addTo(driverMapLayer)
          .bindPopup('<strong>Your Taxi</strong>');
        driverActiveMap.fitBounds([passCoords, currentDriverCoords], { padding: [40, 40], maxZoom: 16 });
      } else {
        driverActiveMap.setView(passCoords, 15);
      }
    } else {
      // Mini preview map on incoming ride request cards
      if (mapEl.dataset.initialized) return;
      mapEl.dataset.initialized = 'true';
      const miniMap = L.map(mapContainerId, { zoomControl: false }).setView(passCoords, 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(miniMap);
      const passengerIcon = L.divIcon({
        html: '<div style="font-size:22px;line-height:1;">📍</div>',
        className: 'bkr-map-pin',
        iconSize: [26, 26],
        iconAnchor: [13, 24]
      });
      L.marker(passCoords, { icon: passengerIcon })
        .addTo(miniMap)
        .bindPopup(`<strong>🧑 ${passengerName}</strong><br>${pickupLabel}`)
        .openPopup();
      setTimeout(() => miniMap.invalidateSize(), 150);
    }
  }

  function startDriverGpsTracking() {
    if (!navigator.geolocation || gpsWatchId !== null) return;
    gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        currentDriverCoords = [pos.coords.latitude, pos.coords.longitude];
        DB.updateDriverLocation(pos.coords.latitude, pos.coords.longitude).catch(() => {});
      },
      () => {
        const fallback = TOWN_COORDS[App.currentUser.town] || TOWN_COORDS['Buka Town'];
        currentDriverCoords = fallback;
        DB.updateDriverLocation(fallback[0], fallback[1]).catch(() => {});
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  }

  function stopDriverGpsTracking() {
    if (gpsWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(gpsWatchId);
      gpsWatchId = null;
    }
  }

  if (isOnline) startDriverGpsTracking();

  async function loadDriverRides() {
    try {
      const rides = await DB.getMyRides();

      // Restore active ride card automatically if driver has an ongoing accepted ride
      const activeRide = rides.slice().reverse().find(r => r.status === 'accepted');
      const activeSection = document.getElementById('activeRideSection');
      const activeCard = document.getElementById('activeRideCard');
      const reqSection = document.getElementById('rideRequestsSection');

      if (activeRide && activeSection && activeCard) {
        if (reqSection) reqSection.style.display = 'none';
        activeSection.style.display = 'block';
        activeCard.innerHTML = `
          <div class="active-ride-card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div class="arc-passenger">🧑 ${activeRide.passengerName || 'Passenger'}</div>
              ${activeRide.passengerPhone ? `<a href="tel:${activeRide.passengerPhone}" class="btn btn-sm btn-outline" style="text-decoration:none;">📞 Call</a>` : ''}
            </div>
            <div class="rri-route" style="margin:0.75rem 0">
              <span class="rri-from">📍 ${activeRide.from}</span>
              <span class="rri-arrow">→</span>
              <span class="rri-to">🎯 ${activeRide.to}</span>
            </div>
            <div id="driverActiveRideMap" style="height:230px;width:100%;border-radius:10px;border:1px solid var(--border);margin-bottom:0.85rem;z-index:1;"></div>
            <button class="btn btn-primary btn-block" onclick="completeRide('${activeRide.id}')">Mark as Complete ✓</button>
          </div>`;
        await renderDriverPassengerMap(
          'driverActiveRideMap',
          activeRide.pickupLat,
          activeRide.pickupLng,
          activeRide.passengerName || 'Passenger',
          activeRide.from,
          activeRide.town
        );
      }

      const recentEl = document.getElementById('driverRecentRides');
      const fullEl = document.getElementById('driverFullRides');
      const html = rides.length ? rides.slice().reverse().map(r => `
        <div class="ride-item">
          <div class="ride-icon">🧑</div>
          <div class="ride-info">
            <div class="ride-route">${r.from} → ${r.to}</div>
            <div class="ride-date">${App.formatDate(r.date)} · ${r.status}</div>
          </div>
          <span class="ride-status">${r.status}</span>
        </div>`).join('') : '<p class="empty-state">No rides yet.</p>';
      if (recentEl) recentEl.innerHTML = html;
      if (fullEl) fullEl.innerHTML = html;
    } catch (e) {
      console.error(e);
    }
  }
  loadDriverRides();

  // Auto-poll incoming requests and passenger pickup location every 5 seconds while online
  driverPollInterval = setInterval(() => {
    if (!document.getElementById('driverToggle')) {
      clearInterval(driverPollInterval);
      return;
    }
    if (isOnline) {
      const reqSection = document.getElementById('rideRequestsSection');
      if (reqSection && reqSection.style.display !== 'none') {
        pollRequests();
      }
    }
  }, 5000);

  function updateToggleUI(online) {
    const toggle = document.getElementById('driverToggle');
    const status = document.getElementById('driverStatus');
    const reqSection = document.getElementById('rideRequestsSection');
    const activeSection = document.getElementById('activeRideSection');
    if (!toggle) return;
    toggle.classList.toggle('toggle-switch--on', online);
    if (status) {
      status.textContent = online ? 'Online' : 'Offline';
      status.style.color = online ? 'var(--green)' : 'var(--muted)';
    }
    if (reqSection && (!activeSection || activeSection.style.display === 'none')) {
      reqSection.style.display = online ? 'block' : 'none';
    }
    if (online) pollRequests();
  }

  window.toggleOnline = async function() {
    const nextState = !isOnline;
    try {
      const fallback = TOWN_COORDS[App.currentUser.town] || TOWN_COORDS['Buka Town'];
      await DB.setDriverOnline(nextState, { lat: fallback[0], lng: fallback[1] });
      isOnline = nextState;
      App.currentUser.isOnline = isOnline;
      sessionStorage.setItem('bukaride_user', JSON.stringify(App.currentUser));
      if (isOnline) startDriverGpsTracking();
      else stopDriverGpsTracking();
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
            <div id="reqMap_${r.id}" style="height:150px;width:100%;border-radius:8px;border:1px solid var(--border);margin:0.65rem 0;z-index:1;"></div>
            <div class="rri-actions">
              <button class="btn btn-driver btn-sm" onclick="acceptReq('${r.id}','${(r.passengerName||'Passenger').replace(/'/g,"\\'")}','${r.from.replace(/'/g,"\\'")}','${r.to.replace(/'/g,"\\'")}','${r.pickupLat || ''}','${r.pickupLng || ''}','${(r.town || '').replace(/'/g,"\\'")}','${(r.passengerPhone || '').replace(/'/g,"\\'")}')">Accept</button>
            </div>
          </div>`).join('');

        for (const r of reqs) {
          await renderDriverPassengerMap(
            `reqMap_${r.id}`,
            r.pickupLat,
            r.pickupLng,
            r.passengerName || 'Passenger',
            r.from,
            r.town
          );
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  window.acceptReq = async function(reqId, name, from, to, pickupLat, pickupLng, town, passengerPhone) {
    try {
      await DB.acceptRide(reqId);
      App.toast('Ride accepted!', 'success');
      driverActiveMap = null;
      document.getElementById('rideRequestsSection').style.display = 'none';
      const activeSection = document.getElementById('activeRideSection');
      const activeCard = document.getElementById('activeRideCard');
      activeSection.style.display = 'block';
      activeCard.innerHTML = `
        <div class="active-ride-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div class="arc-passenger">🧑 ${name}</div>
            ${passengerPhone ? `<a href="tel:${passengerPhone}" class="btn btn-sm btn-outline" style="text-decoration:none;">📞 Call</a>` : ''}
          </div>
          <div class="rri-route" style="margin:0.75rem 0">
            <span class="rri-from">📍 ${from}</span>
            <span class="rri-arrow">→</span>
            <span class="rri-to">🎯 ${to}</span>
          </div>
          <div id="driverActiveRideMap" style="height:230px;width:100%;border-radius:10px;border:1px solid var(--border);margin-bottom:0.85rem;z-index:1;"></div>
          <button class="btn btn-primary btn-block" onclick="completeRide('${reqId}')">Mark as Complete ✓</button>
        </div>`;

      await renderDriverPassengerMap('driverActiveRideMap', pickupLat, pickupLng, name, from, town);
    } catch (e) {
      App.toast(e.message || 'Could not accept ride.', 'error');
    }
  };

  window.completeRide = async function(reqId) {
    try {
      await DB.updateRideStatus(reqId, 'completed');
      driverActiveMap = null;
      document.getElementById('activeRideSection').style.display = 'none';
      document.getElementById('rideRequestsSection').style.display = 'block';
      App.toast('Ride completed! Great work.', 'success');
      pollRequests();
      loadDriverRides();
    } catch (e) {
      App.toast(e.message || 'Failed to complete ride.', 'error');
    }
  };

  window.selectRenewPlan = function(plan) {
    window._renewPlan = plan;
    document.getElementById('renewMonthly').classList.toggle('plan-opt--selected', plan === 'monthly');
    document.getElementById('renewAnnual').classList.toggle('plan-opt--selected', plan === 'annual');
  };
  window._renewPlan = 'monthly';
  window.goRenew = async function(role, userId) {
    const prices = { monthly: 15, annual: 150 };
    const plan = window._renewPlan;
    try {
      const data = await DB.createSubscriptionPayment({
        refCode: App.genRef(role),
        plan,
        amount: prices[plan],
        role,
        town: App.currentUser.town
      });
      App.navigate('payment', { payment: data.payment, user: App.currentUser });
    } catch (e) {
      App.toast(e.message || 'Could not start renewal.', 'error');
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
            <div class="stat-card"><div class="stat-label">Active Passengers</div><div class="stat-val" id="statActivePass">—</div></div>
            <div class="stat-card"><div class="stat-label">Active Drivers</div><div class="stat-val" id="statActiveDrv">—</div></div>
            <div class="stat-card"><div class="stat-label">Pending Approvals</div><div class="stat-val" id="statPending">—</div></div>
            <div class="stat-card"><div class="stat-label">Total Rides</div><div class="stat-val" id="statRides">—</div></div>
            <div class="stat-card"><div class="stat-label">Buka Town</div><div class="stat-val" id="statBuka">—</div></div>
            <div class="stat-card"><div class="stat-label">Arawa Town</div><div class="stat-val" id="statArawa">—</div></div>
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
              <tbody id="adminPendingBody"><tr><td colspan="8" style="text-align:center;color:var(--muted);padding:2rem">Loading...</td></tr></tbody>
            </table>
          </div>
        </div>

        <!-- MEMBERS -->
        <div id="atab-members" class="tab-panel" style="display:none">
          <h2 class="tab-title">All Members</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Role</th><th>Name</th><th>Phone</th><th>Town</th><th>Status</th><th>Expires</th><th>Actions</th></tr>
              </thead>
              <tbody id="adminMembersBody"><tr><td colspan="7" style="text-align:center;color:var(--muted);padding:2rem">Loading...</td></tr></tbody>
            </table>
          </div>
        </div>

        <!-- RIDES -->
        <div id="atab-rides" class="tab-panel" style="display:none">
          <h2 class="tab-title">Ride Requests</h2>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>From</th><th>To</th><th>Status</th><th>Date</th></tr></thead>
              <tbody id="adminRidesBody"><tr><td colspan="4" style="text-align:center;color:var(--muted);padding:2rem">Loading...</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>`;
};

Pages['admin_init'] = async function() {
  window.adminTab = function(tab, el) {
    document.querySelectorAll('.tab-panel').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.side-link').forEach(l => l.classList.remove('active'));
    const panel = document.getElementById('atab-' + tab);
    if (panel) panel.style.display = 'block';
    if (el) el.classList.add('active');
  };

  async function loadAdminData() {
    try {
      const { pending, users, rides } = await DB.getAdminDashboard();
      const active = users.filter(u => u.subscriptionStatus === 'active');

      document.getElementById('statActivePass').textContent = active.filter(u => u.role === 'passenger').length;
      document.getElementById('statActiveDrv').textContent = active.filter(u => u.role === 'driver').length;
      document.getElementById('statPending').textContent = pending.length;
      document.getElementById('statRides').textContent = rides.length;
      document.getElementById('statBuka').textContent = users.filter(u => u.town === 'Buka Town').length;
      document.getElementById('statArawa').textContent = users.filter(u => u.town === 'Arawa Town').length;

      const badge = document.getElementById('adminPendingBadge');
      if (pending.length > 0) {
        badge.textContent = pending.length;
        badge.style.display = 'inline-block';
      } else {
        badge.style.display = 'none';
      }

      document.getElementById('adminPendingBody').innerHTML = pending.map(p => `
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

      document.getElementById('adminMembersBody').innerHTML = users.map(u => `
        <tr id="urow_${u.id}">
          <td><span class="role-badge role-badge--${u.role}">${u.role}</span></td>
          <td><strong>${u.name}</strong></td>
          <td>${u.phone}</td>
          <td>${u.town || '—'}</td>
          <td><span class="status-dot ${u.subscriptionStatus === 'active' ? 'status-dot--active' : 'status-dot--pending'}">${u.subscriptionStatus || 'pending'}</span></td>
          <td>${App.formatDate(u.subscriptionExpiry)}</td>
          <td>
            <button class="btn btn-xs btn-reject" id="delBtn_${u.id}" onclick="adminRemoveUser('${u.id}', '${(u.name || 'this member').replace(/'/g, "\\'")}')">Remove</button>
          </td>
        </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:2rem">No members yet</td></tr>';

      document.getElementById('adminRidesBody').innerHTML = rides.map(r => `
        <tr>
          <td>${r.from}</td>
          <td>${r.to}</td>
          <td><span class="status-dot ${r.status === 'completed' ? 'status-dot--active' : 'status-dot--pending'}">${r.status}</span></td>
          <td>${App.formatDate(r.date)}</td>
        </tr>`).join('') || '<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:2rem">No rides yet</td></tr>';
    } catch (e) {
      App.toast(e.message || 'Failed to load admin data.', 'error');
    }
  }
  loadAdminData();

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
      await DB.reviewPayment(payId, 'rejected', 'Payment proof could not be verified.');
      const row = document.getElementById('prow_' + payId);
      if (row) { row.innerHTML = `<td colspan="8" style="text-align:center;color:var(--coral);padding:1rem">✗ Rejected</td>`; }
      App.toast('Payment rejected.', 'error');
      loadAdminData();
    } catch (e) {
      App.toast(e.message || 'Rejection failed.', 'error');
    }
  };

  window.adminRemoveUser = async function(userId, userName) {
    const btn = document.getElementById('delBtn_' + userId);
    if (btn && !btn.dataset.confirming) {
      btn.dataset.confirming = 'true';
      btn.textContent = 'Confirm?';
      setTimeout(() => {
        if (btn && btn.dataset.confirming) {
          delete btn.dataset.confirming;
          btn.textContent = 'Remove';
        }
      }, 4000);
      return;
    }

    try {
      if (btn) {
        delete btn.dataset.confirming;
        btn.disabled = true;
        btn.textContent = 'Removing...';
      }
      await DB.deleteUser(userId);
      const row = document.getElementById('urow_' + userId);
      if (row) {
        row.innerHTML = `<td colspan="7" style="text-align:center;color:var(--coral);padding:1rem">✗ Removed ${userName}</td>`;
      }
      App.toast(`${userName} has been removed.`, 'info');
      loadAdminData();
    } catch (e) {
      App.toast(e.message || 'Could not remove member.', 'error');
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Remove';
      }
    }
  };
};
