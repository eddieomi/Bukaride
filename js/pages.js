// BukaRide - Page Renderers (Connected to Live PostgreSQL Backend API + Fare Quotes & Two-Way Live Maps)
const Pages = {};

// Default town coordinates in Bougainville (Buka Town & Arawa Town)
const TOWN_COORDS = {
  'Buka Town': [-5.4319, 154.6725],
  'Arawa Town': [-6.2297, 155.5660]
};

// Calculate straight-line distance between two [lat, lng] points in meters
function calcDistanceMeters(coordA, coordB) {
  if (!coordA || !coordB) return null;
  const toRad = d => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(coordB[0] - coordA[0]);
  const dLng = toRad(coordB[1] - coordA[1]);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(coordA[0])) * Math.cos(toRad(coordB[0])) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatDistanceLabel(meters) {
  if (meters === null || isNaN(meters)) return '';
  return meters < 1000 ? `${meters} m away` : `${(meters / 1000).toFixed(1)} km away`;
}

function formatRoadDistance(meters) {
  if (meters === null || isNaN(meters)) return '';
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

function formatEtaDuration(seconds) {
  if (seconds === null || isNaN(seconds)) return '';
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${hrs} hr ${rem} min` : `${hrs} hr`;
}

// Fetch real street-following route, road distance, and travel duration via OSRM (zero API key required)
const _osrmRouteCache = new Map();
async function fetchStreetRoute(startCoord, endCoord) {
  if (!startCoord || !endCoord) return null;
  const fallbackDist = calcDistanceMeters(startCoord, endCoord);
  const fallbackDuration = fallbackDist ? Math.round(fallbackDist / 8.33) : null;

  const key = `${startCoord[0].toFixed(4)},${startCoord[1].toFixed(4)}->${endCoord[0].toFixed(4)},${endCoord[1].toFixed(4)}`;
  if (_osrmRouteCache.has(key)) {
    return _osrmRouteCache.get(key);
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${startCoord[1]},${startCoord[0]};${endCoord[1]},${endCoord[0]}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data.routes && data.routes[0] && data.routes[0].geometry) {
        const route = data.routes[0];
        const coords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        const result = {
          coords,
          distanceMeters: Math.round(route.distance),
          durationSeconds: Math.round(route.duration),
          isRoadRoute: true
        };
        if (_osrmRouteCache.size > 40) _osrmRouteCache.clear();
        _osrmRouteCache.set(key, result);
        return result;
      }
    }
  } catch (e) {}

  return {
    coords: [startCoord, endCoord],
    distanceMeters: fallbackDist,
    durationSeconds: fallbackDuration,
    isRoadRoute: false
  };
}

// Display or update a Google Maps-style floating ETA & distance badge on a map container
function setMapRoutePill(wrapperId, etaText, distText, subtitle = '') {
  const wrap = document.getElementById(wrapperId);
  if (!wrap) return;
  let pill = wrap.querySelector('.bkr-route-pill');
  if (!etaText && !distText) {
    if (pill) pill.remove();
    return;
  }
  if (!pill) {
    pill = document.createElement('div');
    pill.className = 'bkr-route-pill';
    pill.style.cssText = 'position:absolute;top:10px;left:10px;z-index:1000;background:#ffffff;border:1.5px solid #0f766e;border-radius:10px;padding:6px 11px;box-shadow:0 3px 10px rgba(0,0,0,0.2);font-size:0.8rem;line-height:1.25;color:#0f172a;pointer-events:none;';
    wrap.appendChild(pill);
  }
  pill.innerHTML = `
    <div style="font-weight:800;color:#0f766e;font-size:0.88rem;">⏱️ ${etaText} <span style="color:#64748b;font-weight:600;">(${distText})</span></div>
    ${subtitle ? `<div style="font-size:0.72rem;color:#475569;margin-top:2px;">${subtitle}</div>` : ''}
  `;
}

// Toggle full-screen expanded mode on any live map wrapper
window.toggleExpandedMap = function(wrapperId, btnEl) {
  const wrap = document.getElementById(wrapperId);
  if (!wrap) return;
  const isExpanded = wrap.classList.toggle('bkr-map-fullscreen');
  if (isExpanded) {
    wrap.style.position = 'fixed';
    wrap.style.inset = '0';
    wrap.style.zIndex = '9999';
    wrap.style.background = '#fff';
    wrap.style.padding = '0';
    wrap.style.margin = '0';
    const mapDiv = wrap.querySelector('[id$="Map"]');
    if (mapDiv) {
      mapDiv.style.height = '100vh';
      mapDiv.style.borderRadius = '0';
    }
    if (btnEl) btnEl.textContent = '✕ Exit Full Screen';
  } else {
    wrap.style.position = 'relative';
    wrap.style.inset = '';
    wrap.style.zIndex = '1';
    wrap.style.background = '';
    const mapDiv = wrap.querySelector('[id$="Map"]');
    if (mapDiv) {
      mapDiv.style.height = '56vh';
      mapDiv.style.minHeight = '380px';
      mapDiv.style.borderRadius = '12px';
    }
    if (btnEl) btnEl.textContent = '⛶ Expand Map';
  }
  window.dispatchEvent(new Event('resize'));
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
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = () => resolve(window.L);
    document.head.appendChild(script);
  });
}

// Attach Street & Satellite map layers with a layer switcher control
function attachMapLayers(L, mapInstance, defaultStyle = 'satellite', showControl = true) {
  const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
    maxZoom: 19
  });

  const satelliteBase = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    { attribution: '© Esri Satellite', maxZoom: 19 }
  );
  const satelliteLabels = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 19, opacity: 0.85 }
  );
  const satelliteLayer = L.layerGroup([satelliteBase, satelliteLabels]);

  if (defaultStyle === 'street') {
    streetLayer.addTo(mapInstance);
  } else {
    satelliteLayer.addTo(mapInstance);
  }

  if (showControl) {
    L.control.layers(
      { '🛰️ Satellite': satelliteLayer, '🗺️ Street': streetLayer },
      null,
      { position: 'bottomleft', collapsed: false }
    ).addTo(mapInstance);
  }
}

// Reverse geocode coordinates into a readable place name or formatted coordinates
async function reverseGeocodeLabel(lat, lng, fallbackTown) {
  let placeLabel = `${fallbackTown} (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
  try {
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { 'Accept-Language': 'en' } }
    );
    if (geoRes.ok) {
      const geo = await geoRes.json();
      const addr = geo.address || {};
      const landmark = geo.name || addr.road || addr.suburb || addr.village || addr.town;
      if (landmark) {
        placeLabel = `${landmark}, ${fallbackTown}`;
      }
    }
  } catch (e) {}
  return placeLabel;
}

// Resolve coordinates for a driver or ride, with slight offset if GPS is unavailable on desktop
function getMarkerCoords(entity, town, index = 0) {
  const lat = parseFloat(entity.lat ?? entity.driverLat);
  const lng = parseFloat(entity.lng ?? entity.driverLng);
  if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
  const base = TOWN_COORDS[town] || TOWN_COORDS['Buka Town'];
  const angle = (index * 1.4) + 0.5;
  return [base[0] + Math.sin(angle) * 0.0025, base[1] + Math.cos(angle) * 0.0025];
}

// ============================================================================
// SOCIAL & WHATSAPP AUTH HELPER (Shared across Login & Register pages)
// ============================================================================
async function initSocialAuthUI(defaultRole = 'passenger') {
  const providers = await DB.getAuthProviders();

  if (providers.googleClientId) {
    const gWrap = document.getElementById('googleBtnContainer');
    if (gWrap) {
      const renderGsi = () => {
        if (!window.google || !window.google.accounts) return;
        window.google.accounts.id.initialize({
          client_id: providers.googleClientId,
          callback: async (response) => {
            try {
              const roleEl = document.querySelector('.role-tab.active');
              const role = roleEl ? roleEl.dataset.role : defaultRole;
              const townEl = document.getElementById('regTown');
              const town = townEl ? townEl.value : 'Buka Town';
              const res = await DB.loginWithGoogle(response.credential, { role, town });
              App.currentUser = res.user;
              if (res.isNewUser || (res.user && res.user.subscriptionStatus !== 'active')) {
                App.toast('Account created! Please complete your subscription payment.', 'success');
                App.navigate('payment-proof');
              } else {
                App.toast('Signed in with Google!', 'success');
                App.route();
              }
            } catch (err) {
              App.toast(err.message || 'Google sign-in failed.', 'error');
            }
          }
        });
        window.google.accounts.id.renderButton(gWrap, {
          theme: 'outline',
          size: 'large',
          width: 320,
          text: 'continue_with'
        });
      };

      if (window.google && window.google.accounts) {
        renderGsi();
      } else if (!document.getElementById('google-gsi-sdk')) {
        const s = document.createElement('script');
        s.id = 'google-gsi-sdk';
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.onload = renderGsi;
        document.head.appendChild(s);
      }
    }
  } else {
    const gFallback = document.getElementById('googleFallbackBtn');
    if (gFallback) gFallback.style.display = 'flex';
  }

  if (providers.facebookAppId && !document.getElementById('facebook-jssdk')) {
    window.fbAsyncInit = function() {
      window.FB.init({
        appId: providers.facebookAppId,
        cookie: true,
        xfbml: false,
        version: 'v21.0'
      });
    };
    const fbScript = document.createElement('script');
    fbScript.id = 'facebook-jssdk';
    fbScript.src = 'https://connect.facebook.net/en_US/sdk.js';
    fbScript.async = true;
    document.head.appendChild(fbScript);
  }

  window.triggerGoogleFallback = () => {
    App.toast('Add GOOGLE_CLIENT_ID in Render Environment Variables to enable Gmail login.', 'error');
  };

  window.triggerFacebookLogin = () => {
    if (!providers.facebookAppId || !window.FB) {
      App.toast('Add FACEBOOK_APP_ID in Render Environment Variables to enable Facebook login.', 'error');
      return;
    }
    window.FB.login(async (response) => {
      if (response.authResponse && response.authResponse.accessToken) {
        try {
          const roleEl = document.querySelector('.role-tab.active');
          const role = roleEl ? roleEl.dataset.role : defaultRole;
          const townEl = document.getElementById('regTown');
          const town = townEl ? townEl.value : 'Buka Town';
          const res = await DB.loginWithFacebook(response.authResponse.accessToken, { role, town });
          App.currentUser = res.user;
          if (res.isNewUser || (res.user && res.user.subscriptionStatus !== 'active')) {
            App.toast('Account created! Please complete your subscription payment.', 'success');
            App.navigate('payment-proof');
          } else {
            App.toast('Signed in with Facebook!', 'success');
            App.route();
          }
        } catch (err) {
          App.toast(err.message || 'Facebook sign-in failed.', 'error');
        }
      }
    }, { scope: 'public_profile,email' });
  };

  window.openWhatsAppModal = () => {
    const modal = document.getElementById('whatsappAuthModal');
    if (modal) modal.style.display = 'flex';
  };

  window.closeWhatsAppModal = () => {
    const modal = document.getElementById('whatsappAuthModal');
    if (modal) modal.style.display = 'none';
  };

  window.sendWaOtpCode = async () => {
    const phone = document.getElementById('waPhoneInput').value.trim();
    const btn = document.getElementById('waSendBtn');
    const errEl = document.getElementById('waModalError');
    errEl.style.display = 'none';
    if (!phone) {
      errEl.textContent = 'Enter your WhatsApp phone number (e.g. +675 7XXX XXXX).';
      errEl.style.display = 'block';
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Sending code...';
    try {
      const res = await DB.sendWhatsAppOtp(phone);
      document.getElementById('waStep1').style.display = 'none';
      document.getElementById('waStep2').style.display = 'block';
      document.getElementById('waSentPhoneLabel').textContent = res.phone;
      if (res.devCode) {
        const hint = document.getElementById('waDevHint');
        hint.textContent = `Test Mode Code: ${res.devCode}`;
        hint.style.display = 'block';
      }
      App.toast(res.message || 'Verification code sent!', 'success');
    } catch (err) {
      errEl.textContent = err.message || 'Failed to send code.';
      errEl.style.display = 'block';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Send WhatsApp Code';
    }
  };

  window.verifyWaOtpCode = async () => {
    const phone = document.getElementById('waSentPhoneLabel').textContent;
    const code = document.getElementById('waCodeInput').value.trim();
    const name = document.getElementById('waNameInput').value.trim();
    const btn = document.getElementById('waVerifyBtn');
    const errEl = document.getElementById('waModalError');
    errEl.style.display = 'none';

    if (!code || code.length < 6) {
      errEl.textContent = 'Please enter the 6-digit code.';
      errEl.style.display = 'block';
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Verifying...';
    try {
      const roleEl = document.querySelector('.role-tab.active');
      const role = roleEl ? roleEl.dataset.role : defaultRole;
      const townEl = document.getElementById('regTown');
      const town = townEl ? townEl.value : 'Buka Town';
      const res = await DB.verifyWhatsAppOtp(phone, code, { name, role, town });
      App.currentUser = res.user;
      window.closeWhatsAppModal();
      if (res.isNewUser || (res.user && res.user.subscriptionStatus !== 'active')) {
        App.toast('Account created! Please complete your subscription payment.', 'success');
        App.navigate('payment-proof');
      } else {
        App.toast('Signed in with WhatsApp!', 'success');
        App.route();
      }
    } catch (err) {
      errEl.textContent = err.message || 'Invalid verification code.';
      errEl.style.display = 'block';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Verify & Continue';
    }
  };
}

function renderSocialAuthSection() {
  return `
    <div style="margin-top:1.1rem;">
      <div style="display:flex;align-items:center;gap:0.65rem;margin-bottom:0.85rem;color:var(--muted);font-size:0.8rem;">
        <div style="flex:1;height:1px;background:var(--border);"></div>
        <span>OR CONTINUE WITH</span>
        <div style="flex:1;height:1px;background:var(--border);"></div>
      </div>

      <div style="display:flex;flex-direction:column;gap:0.6rem;align-items:center;">
        <div id="googleBtnContainer" style="width:100%;display:flex;justify-content:center;"></div>
        <button type="button" id="googleFallbackBtn" onclick="triggerGoogleFallback()" class="btn btn-outline btn-block" style="display:none;align-items:center;justify-content:center;gap:0.5rem;background:#fff;">
          <span style="font-weight:800;color:#4285F4;">G</span> Continue with Gmail / Google
        </button>

        <button type="button" onclick="triggerFacebookLogin()" class="btn btn-block" style="background:#1877F2;color:#fff;border:none;display:flex;align-items:center;justify-content:center;gap:0.5rem;font-weight:600;">
          <span style="font-weight:800;font-size:1.05rem;">f</span> Continue with Facebook
        </button>

        <button type="button" onclick="openWhatsAppModal()" class="btn btn-block" style="background:#25D366;color:#fff;border:none;display:flex;align-items:center;justify-content:center;gap:0.5rem;font-weight:600;">
          <span>💬</span> Continue with WhatsApp
        </button>
      </div>
    </div>

    <!-- WhatsApp OTP Modal -->
    <div id="whatsappAuthModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.55);z-index:9999;align-items:center;justify-content:center;padding:1rem;">
      <div style="background:#fff;border-radius:16px;max-width:380px;width:100%;padding:1.5rem;box-shadow:0 20px 40px rgba(0,0,0,0.2);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
          <h3 style="margin:0;font-size:1.1rem;">💬 WhatsApp Sign-In</h3>
          <button type="button" onclick="closeWhatsAppModal()" style="background:none;border:none;font-size:1.3rem;cursor:pointer;color:var(--muted);">✕</button>
        </div>
        <div id="waModalError" class="alert alert-error" style="display:none;margin-bottom:0.75rem;"></div>

        <div id="waStep1">
          <p style="font-size:0.85rem;color:var(--muted);margin-bottom:0.85rem;">
            Enter your WhatsApp phone number. We will send you a 6-digit login code.
          </p>
          <div class="form-group">
            <label>WhatsApp Phone Number</label>
            <input type="tel" id="waPhoneInput" placeholder="+675 7XXX XXXX" />
          </div>
          <button type="button" id="waSendBtn" onclick="sendWaOtpCode()" class="btn btn-primary btn-block" style="background:#25D366;border-color:#25D366;">
            Send WhatsApp Code
          </button>
        </div>

        <div id="waStep2" style="display:none;">
          <p style="font-size:0.85rem;color:var(--muted);margin-bottom:0.65rem;">
            Enter the 6-digit code sent to <strong id="waSentPhoneLabel"></strong>
          </p>
          <div id="waDevHint" style="display:none;background:#fef3c7;color:#92400e;padding:0.45rem 0.65rem;border-radius:8px;font-size:0.82rem;font-weight:700;margin-bottom:0.65rem;"></div>
          <div class="form-group">
            <label>6-Digit Code</label>
            <input type="text" id="waCodeInput" maxlength="6" placeholder="123456" style="letter-spacing:4px;font-weight:700;text-align:center;" />
          </div>
          <div class="form-group">
            <label>Your Name (for new accounts)</label>
            <input type="text" id="waNameInput" placeholder="Full Name" />
          </div>
          <button type="button" id="waVerifyBtn" onclick="verifyWaOtpCode()" class="btn btn-primary btn-block">
            Verify &amp; Continue
          </button>
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// NAVBAR
// ============================================================================
function renderNav(user) {
  if (!user) {
    return `
      <nav class="navbar">
        <a href="#" class="brand" data-nav="home">
          <span class="brand-name">bukaride</span>
        </a>
        <div class="nav-links">
          <a href="#" class="nav-link" data-nav="pricing">Pricing</a>
          <a href="#" class="nav-link" data-nav="how">How it Works</a>
          <a href="#" class="btn btn-outline btn-sm" data-nav="login">Sign in</a>
          <a href="#" class="btn btn-primary btn-sm" data-nav="register">Get Started</a>
        </div>
        <button class="nav-burger" id="burgerBtn" onclick="toggleMobileNav()">☰</button>
      </nav>
      <div class="mobile-menu" id="mobileMenu">
        <a href="#" data-nav="pricing" onclick="toggleMobileNav()">Pricing</a>
        <a href="#" data-nav="how" onclick="toggleMobileNav()">How it Works</a>
        <a href="#" data-nav="login" onclick="toggleMobileNav()">Sign in</a>
        <a href="#" data-nav="register" onclick="toggleMobileNav()">Get Started</a>
      </div>`;
  }
  return `
    <nav class="navbar">
      <a href="#" class="brand" data-nav="home">
        <span class="brand-name">bukaride</span>
      </a>
      <div class="nav-links">
        <span class="nav-user">${user.name}</span>
        <button class="btn btn-outline btn-sm" data-logout>Sign out</button>
      </div>
    </nav>`;
}

function toggleMobileNav() {
  const m = document.getElementById('mobileMenu');
  if (m) m.classList.toggle('open');
}

// ============================================================================
// HOME PAGE
// ============================================================================
Pages['home'] = function(user) {
  return `
    ${renderNav(user)}
    <section class="hero">
      <div class="hero-content">
        <div class="hero-pill">Autonomous Region of Bougainville</div>
        <h1 class="hero-title">Your ride across<br><span class="accent">Buka &amp; Arawa.</span></h1>
        <p class="hero-sub">Simple monthly subscriptions for passengers and drivers. Subscribe once, ride unlimited — zero per-trip fees.</p>
        <div class="hero-cta">
          <button class="btn btn-primary btn-lg" data-nav="register">Start Riding →</button>
          <button class="btn btn-outline btn-lg" onclick="App.navigate('register', {role:'driver'})">Drive with Us</button>
        </div>
        <div class="hero-stats">
          <div class="stat"><span class="stat-num">PGK 15</span><span class="stat-lbl">Passenger / month</span></div>
          <div class="stat-div"></div>
          <div class="stat"><span class="stat-num">PGK 150</span><span class="stat-lbl">Driver / month</span></div>
          <div class="stat-div"></div>
          <div class="stat"><span class="stat-num">2 Towns</span><span class="stat-lbl">Buka &amp; Arawa</span></div>
        </div>
      </div>
      <div class="hero-visual">
        <div class="phone-card">
          <div class="pc-header">
            <span class="pc-dot green"></span><span class="pc-title">BukaRide Live</span>
            <span class="pc-badge">Active</span>
          </div>
          <div class="pc-route">
            <div class="pc-stop"><span class="stop-dot from"></span><div><div class="stop-lbl">PICKUP</div><div class="stop-val">Buka Town Market</div></div></div>
            <div class="pc-line"></div>
            <div class="pc-stop"><span class="stop-dot to"></span><div><div class="stop-lbl">DESTINATION</div><div class="stop-val">Hutjena Secondary</div></div></div>
          </div>
          <div class="pc-driver">
            <div class="driver-avatar">JT</div>
            <div class="driver-info">
              <div class="driver-name">John Taniu</div>
              <div class="driver-car">Toyota Hilux · BKA-412</div>
            </div>
            <div class="driver-eta">3 min</div>
          </div>
          <div class="pc-footer">Covered by Monthly Plan · PGK 0 platform fee</div>
        </div>
      </div>
    </section>

    <section class="section" id="how-section">
      <div class="container">
        <div class="section-tag">HOW IT WORKS</div>
        <h2 class="section-title">Up and running in minutes</h2>
        <div class="steps-grid">
          <div class="step-card">
            <div class="step-num">01</div>
            <h3>Create Your Account</h3>
            <p>Sign up as a passenger or driver with your phone number and town — Buka or Arawa.</p>
          </div>
          <div class="step-card">
            <div class="step-num">02</div>
            <h3>Pay via Bank Transfer</h3>
            <p>Transfer your subscription to BukaRide's BSP account using your unique reference code.</p>
          </div>
          <div class="step-card">
            <div class="step-num">03</div>
            <h3>Upload Payment Proof</h3>
            <p>Snap a photo or screenshot of your bank receipt and upload it directly in the app.</p>
          </div>
          <div class="step-card">
            <div class="step-num">04</div>
            <h3>Ride or Drive Unlimited</h3>
            <p>Once approved by our team, request rides or go online to accept passengers immediately.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="section-tag">SIMPLE PRICING</div>
        <h2 class="section-title">No surge pricing. No hidden cuts.</h2>
        <div class="pricing-grid">
          <div class="price-card">
            <div class="price-role">Passenger</div>
            <div class="price-amount">PGK 15<span>/month</span></div>
            <div class="price-alt">or PGK 150/year (save PGK 30)</div>
            <ul class="price-list">
              <li>✓ Unlimited ride requests</li>
              <li>✓ Buka Town &amp; Arawa Town coverage</li>
              <li>✓ Verified drivers only</li>
              <li>✓ Direct driver fare quotes</li>
            </ul>
            <button class="btn btn-primary btn-block" onclick="App.navigate('register',{role:'passenger'})">Subscribe as Passenger</button>
          </div>
          <div class="price-card featured">
            <div class="featured-tag">FOR DRIVERS</div>
            <div class="price-role">Driver</div>
            <div class="price-amount">PGK 150<span>/month</span></div>
            <div class="price-alt">or PGK 1,500/year (save PGK 300)</div>
            <ul class="price-list">
              <li>✓ Keep 100% of passenger fares</li>
              <li>✓ Quote your own trip fares</li>
              <li>✓ Go online / offline anytime</li>
              <li>✓ Verified driver badge</li>
            </ul>
            <button class="btn btn-primary btn-block" onclick="App.navigate('register',{role:'driver'})">Subscribe as Driver</button>
          </div>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <span class="brand-name" style="color:#fff">bukaride</span>
          <p class="footer-sub">Connecting Buka Town &amp; Arawa Town, Autonomous Region of Bougainville.</p>
        </div>
        <div class="footer-links">
          <a href="#" data-nav="pricing">Pricing</a>
          <a href="#" data-nav="how">How it Works</a>
          <a href="#" data-nav="login">Sign in</a>
          <a href="#" data-nav="register">Register</a>
        </div>
      </div>
    </footer>`;
};

// ============================================================================
// PRICING & HOW PAGES
// ============================================================================
Pages['pricing'] = function(user) {
  return `
    ${renderNav(user)}
    <section class="section" style="padding-top:3rem">
      <div class="container">
        <div class="section-tag">TRANSPARENT SUBSCRIPTIONS</div>
        <h2 class="section-title">One flat fee. Unlimited trips.</h2>
        <p class="section-sub">Pay monthly or save 2 months free with an annual subscription via BSP Bank Transfer.</p>
        <div class="pricing-grid">
          <div class="price-card">
            <div class="price-role">Passenger Plan</div>
            <div class="price-amount">PGK 15<span>/month</span></div>
            <div class="price-alt">Annual: PGK 150/year (2 months free)</div>
            <ul class="price-list">
              <li>✓ Unlimited ride requests</li>
              <li>✓ Buka Town &amp; Arawa Town</li>
              <li>✓ Verified local drivers</li>
              <li>✓ Ride history &amp; receipts</li>
            </ul>
            <button class="btn btn-primary btn-block" onclick="App.navigate('register',{role:'passenger'})">Get Passenger Plan</button>
          </div>
          <div class="price-card featured">
            <div class="featured-tag">DRIVER PLAN</div>
            <div class="price-role">Driver Plan</div>
            <div class="price-amount">PGK 150<span>/month</span></div>
            <div class="price-alt">Annual: PGK 1,500/year (2 months free)</div>
            <ul class="price-list">
              <li>✓ 0% commission — keep every kina</li>
              <li>✓ Instant passenger ride alerts</li>
              <li>✓ Toggle online/offline freely</li>
              <li>✓ Official BukaRide driver listing</li>
            </ul>
            <button class="btn btn-primary btn-block" onclick="App.navigate('register',{role:'driver'})">Get Driver Plan</button>
          </div>
        </div>
        <div class="bank-info-box">
          <h3>BSP Bank Transfer Details</h3>
          <div class="bank-grid">
            <div><span class="bi-lbl">Bank</span><span class="bi-val">Bank South Pacific (BSP)</span></div>
            <div><span class="bi-lbl">Account Name</span><span class="bi-val">BukaRide Services PNG</span></div>
            <div><span class="bi-lbl">Account Number</span><span class="bi-val">7014 8823 91</span></div>
            <div><span class="bi-lbl">Branch</span><span class="bi-val">Buka Branch</span></div>
          </div>
          <p class="bi-note">Always include your unique BukaRide Reference Code (generated at registration) in the transfer description so we can verify your payment fast.</p>
        </div>
      </div>
    </section>`;
};

Pages['how'] = function(user) {
  return `
    ${renderNav(user)}
    <section class="section" style="padding-top:3rem">
      <div class="container">
        <div class="section-tag">STEP-BY-STEP GUIDE</div>
        <h2 class="section-title">How BukaRide Works</h2>
        <div class="steps-grid">
          <div class="step-card"><div class="step-num">01</div><h3>Register Online</h3><p>Choose Passenger or Driver, enter your name, PNG phone number, town (Buka or Arawa), and plan.</p></div>
          <div class="step-card"><div class="step-num">02</div><h3>Get Your Reference Code</h3><p>The app generates a unique payment code (e.g. BKR-P-4821). Use this as your BSP transfer reference.</p></div>
          <div class="step-card"><div class="step-num">03</div><h3>Transfer &amp; Upload Receipt</h3><p>Pay via BSP mobile banking, ATM, or branch deposit, then upload your receipt screenshot in the app.</p></div>
          <div class="step-card"><div class="step-num">04</div><h3>Account Activated</h3><p>Our admin reviews your receipt and activates your account — usually within a few hours.</p></div>
        </div>
        <div style="text-align:center;margin-top:2.5rem">
          <button class="btn btn-primary btn-lg" data-nav="register">Create Your Account Now →</button>
        </div>
      </div>
    </section>`;
};

// ============================================================================
// LOGIN PAGE
// ============================================================================
Pages['login'] = function() {
  return `
    ${renderNav(null)}
    <div class="auth-wrap">
      <div class="auth-card">
        <h2>Welcome back</h2>
        <p class="auth-sub">Sign in to your BukaRide account</p>
        <div id="loginError" class="alert alert-error" style="display:none"></div>
        <div class="form-group">
          <label>Email address</label>
          <input type="email" id="loginEmail" placeholder="you@example.com" />
        </div>
        <div class="form-group">
          <label>Password</label>
          <input type="password" id="loginPass" placeholder="••••••••" />
        </div>
        <button class="btn btn-primary btn-block" id="loginBtn" onclick="doLogin()">Sign in</button>
        ${renderSocialAuthSection()}
        <p class="auth-footer">Don't have an account? <a href="#" data-nav="register">Register here</a></p>
      </div>
    </div>`;
};

Pages['login_init'] = function() {
  initSocialAuthUI('passenger');
  const passEl = document.getElementById('loginPass');
  if (passEl) {
    passEl.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  }
};

async function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value;
  const errEl = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');
  errEl.style.display = 'none';

  if (!email || !pass) {
    errEl.textContent = 'Please enter your email and password.';
    errEl.style.display = 'block';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Signing in...';

  const res = await App.login(email, pass);
  if (!res.ok) {
    btn.disabled = false;
    btn.textContent = 'Sign in';
    errEl.textContent = res.error;
    errEl.style.display = 'block';
  }
}

// ============================================================================
// REGISTER + SUBSCRIPTION PAYMENT FLOW
// ============================================================================
Pages['register'] = function() {
  const preRole = (App._navData && App._navData.role) || 'passenger';
  return `
    ${renderNav(null)}
    <div class="auth-wrap">
      <div class="auth-card auth-card-wide">
        <h2>Create your account</h2>
        <p class="auth-sub">Step 1 of 2 — Your details &amp; subscription plan</p>
        <div id="regError" class="alert alert-error" style="display:none"></div>

        <div class="role-tabs">
          <button type="button" class="role-tab ${preRole==='passenger'?'active':''}" data-role="passenger" onclick="selectRole('passenger')">🧑 Passenger</button>
          <button type="button" class="role-tab ${preRole==='driver'?'active':''}" data-role="driver" onclick="selectRole('driver')">🚕 Driver</button>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Full Name *</label>
            <input type="text" id="regName" placeholder="e.g. Mary Kila" />
          </div>
          <div class="form-group">
            <label>Phone Number (PNG) *</label>
            <input type="tel" id="regPhone" placeholder="+675 7XXX XXXX" />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Email Address *</label>
            <input type="email" id="regEmail" placeholder="you@example.com" />
          </div>
          <div class="form-group">
            <label>Town *</label>
            <select id="regTown">
              <option value="Buka Town">Buka Town</option>
              <option value="Arawa Town">Arawa Town</option>
            </select>
          </div>
        </div>

        <div id="driverFields" style="display:${preRole==='driver'?'block':'none'}">
          <div class="form-row">
            <div class="form-group">
              <label>Vehicle Plate Number *</label>
              <input type="text" id="regPlate" placeholder="e.g. BKA-101" />
            </div>
            <div class="form-group">
              <label>Vehicle Make &amp; Model *</label>
              <input type="text" id="regMake" placeholder="e.g. Toyota Hilux" />
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Password *</label>
          <input type="password" id="regPass" placeholder="At least 6 characters" />
        </div>

        <div class="form-group">
          <label>Subscription Plan *</label>
          <div class="plan-cards" id="planCards"></div>
        </div>

        <button class="btn btn-primary btn-block" id="regBtn" onclick="doRegister()">Continue to Payment →</button>
        ${renderSocialAuthSection()}
        <p class="auth-footer">Already registered? <a href="#" data-nav="login">Sign in</a></p>
      </div>
    </div>`;
};

Pages['register_init'] = function() {
  const preRole = (App._navData && App._navData.role) || 'passenger';
  window._regRole = preRole;
  window._regPlan = 'monthly';
  renderPlanCards();
  initSocialAuthUI(preRole);
};

function selectRole(role) {
  window._regRole = role;
  document.querySelectorAll('.role-tab').forEach(b => b.classList.toggle('active', b.dataset.role === role));
  document.getElementById('driverFields').style.display = role === 'driver' ? 'block' : 'none';
  renderPlanCards();
}

function renderPlanCards() {
  const role = window._regRole || 'passenger';
  const monthly = role === 'driver' ? 150 : 15;
  const annual = role === 'driver' ? 1500 : 150;
  const el = document.getElementById('planCards');
  if (!el) return;
  el.innerHTML = `
    <div class="plan-opt ${window._regPlan==='monthly'?'selected':''}" onclick="selectPlan('monthly')">
      <div class="po-name">Monthly</div>
      <div class="po-price">PGK ${monthly}<span>/mo</span></div>
      <div class="po-note">Billed every 30 days</div>
    </div>
    <div class="plan-opt ${window._regPlan==='annual'?'selected':''}" onclick="selectPlan('annual')">
      <div class="po-badge">SAVE PGK ${role==='driver'?300:30}</div>
      <div class="po-name">Annual</div>
      <div class="po-price">PGK ${annual}<span>/yr</span></div>
      <div class="po-note">2 months free</div>
    </div>`;
}

function selectPlan(plan) {
  window._regPlan = plan;
  renderPlanCards();
}

async function doRegister() {
  const role = window._regRole || 'passenger';
  const plan = window._regPlan || 'monthly';
  const name = document.getElementById('regName').value.trim();
  const phone = document.getElementById('regPhone').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const town = document.getElementById('regTown').value;
  const pass = document.getElementById('regPass').value;
  const plate = document.getElementById('regPlate') ? document.getElementById('regPlate').value.trim() : '';
  const make = document.getElementById('regMake') ? document.getElementById('regMake').value.trim() : '';
  const errEl = document.getElementById('regError');
  const btn = document.getElementById('regBtn');
  errEl.style.display = 'none';

  if (!name || !phone || !email || !pass) {
    errEl.textContent = 'Please fill in all required fields.';
    errEl.style.display = 'block';
    return;
  }
  if (pass.length < 6) {
    errEl.textContent = 'Password must be at least 6 characters.';
    errEl.style.display = 'block';
    return;
  }
  if (role === 'driver' && (!plate || !make)) {
    errEl.textContent = 'Please enter your vehicle plate number and make/model.';
    errEl.style.display = 'block';
    return;
  }

  const amount = role === 'driver' ? (plan === 'annual' ? 1500 : 150) : (plan === 'annual' ? 150 : 15);
  const refCode = App.genRef(role);

  btn.disabled = true;
  btn.textContent = 'Creating account...';

  try {
    const res = await DB.register({
      name,
      email,
      phone,
      password: pass,
      role,
      town,
      vehicle: role === 'driver' ? plate : null,
      make: role === 'driver' ? make : null,
      plan,
      amount,
      refCode
    });

    App.currentUser = res.user;
    App.navigate('payment-proof', { paymentId: res.payment ? res.payment.id : null, refCode, amount, plan });
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'Continue to Payment →';
    errEl.textContent = err.message || 'Registration failed.';
    errEl.style.display = 'block';
  }
}

// ============================================================================
// PAYMENT & PROOF UPLOAD PAGE
// ============================================================================
Pages['payment-proof'] = function(user) {
  const data = App._navData || {};
  const role = user ? user.role : 'passenger';
  const plan = data.plan || (user && user.subscriptionPlan) || 'monthly';
  const amount = data.amount || (role === 'driver' ? (plan === 'annual' ? 1500 : 150) : (plan === 'annual' ? 150 : 15));
  const refCode = data.refCode || App.genRef(role);
  window._payData = { paymentId: data.paymentId || null, refCode, amount, plan };

  return `
    ${renderNav(user)}
    <div class="auth-wrap">
      <div class="auth-card auth-card-wide">
        <div class="step-pill">Step 2 of 2 — Bank Transfer &amp; Receipt Upload</div>
        <h2>Complete Your Subscription</h2>
        <p class="auth-sub">Transfer <strong id="payAmountText">PGK ${amount}</strong> to BukaRide's BSP account, then upload your receipt below.</p>

        ${!data.paymentId ? `
        <div class="form-group">
          <label>Select Subscription Plan</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.6rem;">
            <button type="button" id="payPlanMonthlyBtn" class="role-tab ${plan==='monthly'?'active':''}" onclick="switchProofPlan('monthly')">
              Monthly (PGK ${role==='driver'?150:15})
            </button>
            <button type="button" id="payPlanAnnualBtn" class="role-tab ${plan==='annual'?'active':''}" onclick="switchProofPlan('annual')">
              Annual (PGK ${role==='driver'?1500:150})
            </button>
          </div>
        </div>` : ''}

        <div class="transfer-box">
          <div class="tb-row"><span>Bank</span><strong>Bank South Pacific (BSP)</strong></div>
          <div class="tb-row"><span>Account Name</span><strong>BukaRide Services PNG</strong></div>
          <div class="tb-row"><span>Account Number</span><strong>7014 8823 91</strong></div>
          <div class="tb-row"><span>Amount Due</span><strong class="accent" id="payDueLabel">PGK ${amount} (${plan})</strong></div>
          <div class="tb-row ref-row">
            <span>Your Reference Code</span>
            <div class="ref-copy">
              <strong id="refCodeText">${refCode}</strong>
              <button type="button" class="btn btn-sm btn-outline" onclick="copyRef()">Copy</button>
            </div>
          </div>
        </div>
        <p class="bi-note" style="margin-bottom:1.25rem">⚠️ You must enter <strong>${refCode}</strong> in your BSP transfer description so we can match your payment.</p>

        <div id="proofError" class="alert alert-error" style="display:none"></div>
        <div class="form-group">
          <label>Upload Payment Receipt / Screenshot *</label>
          <div class="upload-zone" id="uploadZone" onclick="document.getElementById('proofFile').click()">
            <div id="uploadPreview">
              <div class="uz-icon">📎</div>
              <div class="uz-text">Tap to select receipt photo or screenshot</div>
              <div class="uz-sub">JPG, PNG, or PDF (max 5MB)</div>
            </div>
          </div>
          <input type="file" id="proofFile" accept="image/*,.pdf" style="display:none" onchange="handleProofFile(this)" />
        </div>

        <button class="btn btn-primary btn-block" id="proofBtn" onclick="submitProof()">Submit Payment Proof →</button>
      </div>
    </div>`;
};

function switchProofPlan(newPlan) {
  const role = (App.currentUser && App.currentUser.role) || 'passenger';
  const amount = role === 'driver' ? (newPlan === 'annual' ? 1500 : 150) : (newPlan === 'annual' ? 150 : 15);
  if (window._payData) {
    window._payData.plan = newPlan;
    window._payData.amount = amount;
  }
  const mBtn = document.getElementById('payPlanMonthlyBtn');
  const aBtn = document.getElementById('payPlanAnnualBtn');
  if (mBtn) mBtn.classList.toggle('active', newPlan === 'monthly');
  if (aBtn) aBtn.classList.toggle('active', newPlan === 'annual');
  const amtTxt = document.getElementById('payAmountText');
  const dueLbl = document.getElementById('payDueLabel');
  if (amtTxt) amtTxt.textContent = `PGK ${amount}`;
  if (dueLbl) dueLbl.textContent = `PGK ${amount} (${newPlan})`;
}

function copyRef() {
  const txt = document.getElementById('refCodeText').textContent;
  navigator.clipboard && navigator.clipboard.writeText(txt);
  App.toast('Reference code copied!', 'success');
}

function handleProofFile(input) {
  const file = input.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    App.toast('File too large. Max 5MB.', 'error');
    return;
  }
  window._proofFileObj = file;
  const preview = document.getElementById('uploadPreview');
  if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = e => {
      preview.innerHTML = `<img src="${e.target.result}" class="proof-thumb" /><div class="uz-sub">${file.name}</div>`;
    };
    reader.readAsDataURL(file);
  } else {
    preview.innerHTML = `<div class="uz-icon">📄</div><div class="uz-text">${file.name}</div>`;
  }
}

async function submitProof() {
  const errEl = document.getElementById('proofError');
  const btn = document.getElementById('proofBtn');
  errEl.style.display = 'none';

  if (!window._proofFileObj) {
    errEl.textContent = 'Please upload your bank transfer receipt or screenshot.';
    errEl.style.display = 'block';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Uploading receipt...';

  try {
    const pd = window._payData;
    let paymentId = pd.paymentId;

    if (!paymentId) {
      const created = await DB.createSubscriptionPayment({
        refCode: pd.refCode,
        plan: pd.plan,
        amount: pd.amount,
        role: App.currentUser.role,
        town: App.currentUser.town
      });
      paymentId = created.payment.id;
    }

    await DB.uploadPaymentProof(paymentId, window._proofFileObj);
    window._proofFileObj = null;
    App.navigate('pending-approval');
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'Submit Payment Proof →';
    errEl.textContent = err.message || 'Failed to upload receipt.';
    errEl.style.display = 'block';
  }
}

// ============================================================================
// PENDING APPROVAL PAGE
// ============================================================================
Pages['pending-approval'] = function(user) {
  return `
    ${renderNav(user)}
    <div class="auth-wrap">
      <div class="auth-card" style="text-align:center">
        <div class="pending-icon">⏳</div>
        <h2>Subscription Activation Required</h2>
        <p class="auth-sub">Welcome, <strong>${user ? user.name : ''}</strong>! Your account is currently pending subscription verification.</p>
        <div class="pending-steps">
          <div class="ps-item done">✓ Account created</div>
          <div class="ps-item active">📎 Upload your BSP transfer receipt if you haven't yet</div>
          <div class="ps-item active">⏳ Admin verification in progress</div>
        </div>
        <p style="font-size:0.88rem;color:var(--muted);margin:1.25rem 0">Haven't uploaded your payment receipt yet? Tap below to select your plan and upload your BSP transfer proof.</p>
        <button class="btn btn-primary btn-block" onclick="App.navigate('payment-proof')">📎 Upload Payment Receipt →</button>
        <button class="btn btn-outline btn-block" style="margin-top:0.65rem" id="checkStatusBtn" onclick="checkApprovalStatus()">Check Approval Status</button>
      </div>
    </div>`;
};

async function checkApprovalStatus() {
  const btn = document.getElementById('checkStatusBtn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Checking...';
  }

  const freshUser = await DB.refreshProfile();
  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Check Approval Status';
  }

  if (freshUser && freshUser.subscriptionStatus === 'active') {
    App.currentUser = freshUser;
    App.toast('Your subscription is active!', 'success');
    App.route();
  } else {
    App.toast('Still pending admin verification.', 'error');
  }
}

// ============================================================================
// PASSENGER DASHBOARD (AUTOMATIC GPS + TAP DESTINATION ON MAP + FARE APPROVAL)
// ============================================================================
Pages['passenger-dashboard'] = function(user) {
  const days = App.daysUntil(user.subscriptionExpiry);

  return `
    ${renderNav(user)}
    <div class="dash-layout">
      <aside class="sidebar">
        <div class="sb-nav">
          <button class="sb-item active" onclick="showTab('home', this)">🏠 Home</button>
          <button class="sb-item" onclick="showTab('history', this)">📋 Ride History</button>
          <button class="sb-item" onclick="showTab('profile', this)">👤 Profile</button>
          <button class="sb-item" onclick="App.navigate('payment-proof')">🔄 Renew Subscription</button>
        </div>
        <div class="sb-sub-box">
          <div class="ssb-plan">${(user.subscriptionPlan || 'monthly').toUpperCase()} PLAN</div>
          <div class="ssb-days">${days} days left</div>
          <div class="ssb-exp">Expires ${App.formatDate(user.subscriptionExpiry)}</div>
        </div>
      </aside>
      <main class="dash-main">
        <div id="tab-home">
          <div class="dash-header">
            <div>
              <h2>Good day, ${user.name.split(' ')[0]}! 👋</h2>
              <p class="online-count" id="onlineDriversLabel"><span class="pulse-dot"></span> Checking nearby drivers...</p>
            </div>
          </div>

          <!-- Request Ride Form (Visible when no active trip is running) -->
          <div class="ride-box" id="requestRideCard">
            <h3>Request a Ride</h3>
            <div class="route-inputs">
              <div class="ri-row">
                <span class="stop-dot from"></span>
                <input type="text" id="rideFrom" placeholder="Detecting your exact GPS location..." />
                <button type="button" class="btn btn-sm btn-outline" id="gpsRefreshBtn" onclick="detectPassengerGps()" title="Refresh my exact GPS location" style="padding:4px 8px;flex-shrink:0;">🎯</button>
              </div>
              <div id="gpsStatusHint" style="font-size:0.75rem;color:var(--green);padding:0 0.75rem 0.45rem 1.75rem;">
                📡 Detecting exact GPS coordinates...
              </div>
              <div class="ri-divider"></div>
              <div class="ri-row">
                <span class="stop-dot to"></span>
                <input type="text" id="rideTo" placeholder="Where to? (or tap Map →)" oninput="clearPickedDestinationCoords()" />
                <button type="button" class="btn btn-sm btn-outline" id="pickDestMapBtn" onclick="toggleDestinationMapPicker()" title="Tap destination on map" style="padding:4px 9px;flex-shrink:0;font-weight:700;color:var(--teal-dark);border-color:var(--teal);">
                  📍 Map
                </button>
              </div>
            </div>

            <!-- Interactive Tap-to-Pick Destination Map Drawer -->
            <div id="destPickerBox" style="display:none;margin-top:0.75rem;background:#f8fafc;border:1.5px solid var(--teal);border-radius:12px;padding:0.65rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.45rem;gap:0.5rem;">
                <span id="destPickerHint" style="font-size:0.78rem;font-weight:600;color:var(--teal-dark);">
                  👆 Tap anywhere on the map to set your destination
                </span>
                <button type="button" onclick="toggleDestinationMapPicker(false)" style="background:none;border:none;font-size:0.8rem;font-weight:700;color:var(--teal-dark);cursor:pointer;">
                  Done ✓
                </button>
              </div>
              <div id="destPickerMap" style="height:240px;width:100%;border-radius:10px;border:1px solid var(--border);z-index:1;"></div>
            </div>

            <div class="form-group" style="margin-top:0.75rem">
              <label>Town</label>
              <select id="rideTown" onchange="recenterDestinationPickerMap()">
                <option value="Buka Town" ${user.town==='Buka Town'?'selected':''}>Buka Town</option>
                <option value="Arawa Town" ${user.town==='Arawa Town'?'selected':''}>Arawa Town</option>
              </select>
            </div>
            <button class="btn btn-primary btn-block btn-lg" id="reqRideBtn" onclick="doRequestRide()">🚕 Request Ride</button>
          </div>

          <!-- Live Trip Map Radar, Fare Offer & Active Driver Tracker -->
          <div class="ride-box" id="liveTripTrackerCard" style="display:none;border:2px solid var(--green);">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
              <div>
                <h3 id="trackerHeaderTitle" style="margin:0;">📡 Finding a Driver...</h3>
                <p id="trackerRouteLabel" style="font-size:0.85rem;color:var(--muted);margin:0.2rem 0 0;"></p>
              </div>
              <span class="status-pill" id="trackerStatusBadge" style="background:#fef3c7;color:#92400e;">requested</span>
            </div>

            <!-- Assigned Driver Details Banner (Only shown after passenger accepts fare) -->
            <div id="assignedDriverBanner" style="display:none;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:0.85rem;margin-bottom:0.85rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;">
                <div>
                  <div id="assignedBannerSubtitle" style="font-size:0.72rem;font-weight:700;color:#065f46;text-transform:uppercase;letter-spacing:0.5px;">Your Driver Is On The Way</div>
                  <div id="assignedDriverName" style="font-weight:700;font-size:1.05rem;color:#0f172a;margin-top:0.15rem;"></div>
                  <div id="assignedDriverVehicle" style="font-size:0.85rem;color:#475569;"></div>
                  <div id="assignedRideFareLabel" style="font-size:0.85rem;font-weight:700;color:#065f46;margin-top:0.25rem;"></div>
                </div>
                <a id="assignedDriverCallBtn" href="#" class="btn btn-primary btn-sm" style="text-decoration:none;white-space:nowrap;">📞 Call</a>
              </div>
            </div>

            <!-- Driver Fare Offer Card (Shown when driver submits fare for passenger approval) -->
            <div id="fareOfferBanner" style="display:none;background:#fffbeb;border:2px solid #f59e0b;border-radius:12px;padding:1rem;margin-bottom:0.85rem;">
              <div style="font-size:0.75rem;font-weight:700;color:#b45309;text-transform:uppercase;letter-spacing:0.5px;">Driver Fare Quote Received</div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin:0.4rem 0 0.65rem;gap:0.75rem;">
                <div>
                  <div id="offerDriverName" style="font-weight:700;font-size:1rem;color:#0f172a;"></div>
                  <div id="offerDriverVehicle" style="font-size:0.82rem;color:#475569;"></div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:0.72rem;color:#64748b;">Proposed Fare</div>
                  <div id="offerFareAmount" style="font-size:1.35rem;font-weight:800;color:#065f46;"></div>
                </div>
              </div>
              <p style="font-size:0.78rem;color:#78350f;margin-bottom:0.75rem;">
                Direct driver fare (paid directly to your driver). Accept to confirm your trip.
              </p>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.6rem;">
                <button type="button" id="acceptFareBtn" class="btn btn-primary" onclick="respondToFareOffer(true)">✓ Accept &amp; Confirm</button>
                <button type="button" id="declineFareBtn" class="btn btn-outline" style="color:var(--coral);border-color:var(--coral);" onclick="respondToFareOffer(false)">✕ Decline</button>
              </div>
            </div>

            <p id="trackerSubtitle" style="font-size:0.85rem;color:var(--muted);margin-bottom:0.65rem;">
              Showing all available online drivers nearby...
            </p>

            <!-- Interactive Live Map Container (Expands automatically when accepted) -->
            <div id="passengerMapWrap" style="position:relative;z-index:1;">
              <button type="button" onclick="toggleExpandedMap('passengerMapWrap', this)" style="position:absolute;top:10px;right:10px;z-index:1000;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;font-size:0.78rem;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.18);">
                ⛶ Expand Map
              </button>
              <div id="passengerLiveMap" style="height:260px;width:100%;border-radius:12px;border:1px solid var(--border);z-index:1;"></div>
            </div>

            <button class="btn btn-outline btn-block" id="cancelTripBtn" style="margin-top:0.85rem;color:var(--coral);border-color:var(--coral)" onclick="cancelActiveTrip()">
              Cancel Trip
            </button>
          </div>

          <div class="section-label">RECENT RIDES</div>
          <div id="recentRidesList"><p class="empty-msg">Loading rides...</p></div>
        </div>

        <div id="tab-history" style="display:none">
          <h2>Ride History</h2>
          <div id="allRidesList" style="margin-top:1rem"><p class="empty-msg">Loading history...</p></div>
        </div>

        <div id="tab-profile" style="display:none">
          <h2>My Profile</h2>
          <div class="profile-card">
            <div class="pc-row"><span>Full Name</span><strong>${user.name}</strong></div>
            <div class="pc-row"><span>Phone</span><strong>${user.phone}</strong></div>
            <div class="pc-row"><span>Email</span><strong>${user.email}</strong></div>
            <div class="pc-row"><span>Town</span><strong>${user.town || 'Buka Town'}</strong></div>
            <div class="pc-row"><span>Subscription</span><strong class="accent">Active · ${(user.subscriptionPlan || 'monthly').toUpperCase()}</strong></div>
            <div class="pc-row"><span>Expires</span><strong>${App.formatDate(user.subscriptionExpiry)} (${days} days left)</strong></div>
          </div>
          <button class="btn btn-primary" style="margin-top:1.25rem" onclick="App.navigate('payment-proof')">Renew / Extend Subscription</button>
        </div>
      </main>
    </div>`;
};

Pages['passenger-dashboard_init'] = async function() {
  let passengerMap = null;
  let driverMarkersLayer = null;
  let destPickerMap = null;
  let destPickerMarker = null;
  let activeTripId = null;
  let pollInterval = null;
  let passengerGpsWatchId = null;
  let hasFittedAcceptedBounds = false;
  let detectedPickupCoords = null;
  let pickedDestinationCoords = null;

  window.clearPickedDestinationCoords = function() {
    pickedDestinationCoords = null;
  };

  window.recenterDestinationPickerMap = function() {
    if (!destPickerMap) return;
    const town = (document.getElementById('rideTown') || {}).value || 'Buka Town';
    const center = TOWN_COORDS[town] || TOWN_COORDS['Buka Town'];
    destPickerMap.setView(center, 15);
  };

  window.toggleDestinationMapPicker = async function(forceState) {
    const box = document.getElementById('destPickerBox');
    const btn = document.getElementById('pickDestMapBtn');
    if (!box) return;

    const shouldShow = typeof forceState === 'boolean' ? forceState : (box.style.display === 'none');
    box.style.display = shouldShow ? 'block' : 'none';
    if (btn) {
      btn.style.background = shouldShow ? 'var(--teal-light)' : '';
    }

    if (!shouldShow) return;

    const L = await ensureLeafletLoaded();
    const town = (document.getElementById('rideTown') || {}).value || 'Buka Town';
    const startCenter = pickedDestinationCoords
      ? [pickedDestinationCoords.lat, pickedDestinationCoords.lng]
      : (detectedPickupCoords
          ? [detectedPickupCoords.lat, detectedPickupCoords.lng]
          : (TOWN_COORDS[town] || TOWN_COORDS['Buka Town']));

    if (!destPickerMap) {
      destPickerMap = L.map('destPickerMap').setView(startCenter, 16);
      attachMapLayers(L, destPickerMap, 'satellite', true);

      if (detectedPickupCoords) {
        const pickupIcon = L.divIcon({
          html: '<div style="font-size:20px;line-height:1;">📍</div>',
          className: 'bkr-map-pin',
          iconSize: [24, 24],
          iconAnchor: [12, 22]
        });
        L.marker([detectedPickupCoords.lat, detectedPickupCoords.lng], { icon: pickupIcon })
          .addTo(destPickerMap)
          .bindPopup('Your Pickup Location');
      }

      destPickerMap.on('click', async (e) => {
        const { lat, lng } = e.latlng;
        pickedDestinationCoords = { lat, lng };
        const selectedTown = (document.getElementById('rideTown') || {}).value || 'Buka Town';

        const destIcon = L.divIcon({
          html: '<div style="font-size:26px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.45));">🎯</div>',
          className: 'bkr-dest-pin',
          iconSize: [30, 30],
          iconAnchor: [15, 28]
        });

        if (destPickerMarker) {
          destPickerMarker.setLatLng([lat, lng]);
        } else {
          destPickerMarker = L.marker([lat, lng], { icon: destIcon }).addTo(destPickerMap);
        }

        const hint = document.getElementById('destPickerHint');
        const toInput = document.getElementById('rideTo');
        if (hint) hint.textContent = '📡 Finding place name...';
        if (toInput) toInput.value = `${selectedTown} (${lat.toFixed(5)}, ${lng.toFixed(5)})`;

        const label = await reverseGeocodeLabel(lat, lng, selectedTown);
        if (toInput) toInput.value = label;
        if (hint) hint.textContent = `✓ Destination pinned: ${label}`;
        destPickerMarker.bindPopup(`<strong>🎯 Destination:</strong><br>${label}`).openPopup();
      });
    }

    setTimeout(() => destPickerMap && destPickerMap.invalidateSize(), 150);
  };

  function startPassengerLiveStream(rideId) {
    if (!navigator.geolocation || passengerGpsWatchId !== null) return;
    passengerGpsWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        detectedPickupCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        DB.updatePassengerLocation(rideId, pos.coords.latitude, pos.coords.longitude).catch(() => {});
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 10000 }
    );
  }

  function stopPassengerLiveStream() {
    if (passengerGpsWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(passengerGpsWatchId);
      passengerGpsWatchId = null;
    }
  }

  window.detectPassengerGps = function() {
    const fromInput = document.getElementById('rideFrom');
    const hintEl = document.getElementById('gpsStatusHint');
    const townSelect = document.getElementById('rideTown');

    if (!navigator.geolocation) {
      if (hintEl) {
        hintEl.textContent = 'GPS not supported on this browser — enter pickup manually.';
        hintEl.style.color = 'var(--muted)';
      }
      if (fromInput && !fromInput.value) fromInput.value = (App.currentUser && App.currentUser.town) || 'Buka Town';
      return;
    }

    if (hintEl) {
      hintEl.textContent = '📡 Locking onto your exact GPS location...';
      hintEl.style.color = 'var(--green)';
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        detectedPickupCoords = { lat, lng };

        const distBuka = Math.hypot(lat - TOWN_COORDS['Buka Town'][0], lng - TOWN_COORDS['Buka Town'][1]);
        const distArawa = Math.hypot(lat - TOWN_COORDS['Arawa Town'][0], lng - TOWN_COORDS['Arawa Town'][1]);
        const nearestTown = distArawa < distBuka ? 'Arawa Town' : 'Buka Town';
        if (townSelect) townSelect.value = nearestTown;

        const placeLabel = await reverseGeocodeLabel(lat, lng, nearestTown);

        if (fromInput) fromInput.value = placeLabel;
        if (hintEl) {
          hintEl.textContent = `✓ Exact GPS locked (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
          hintEl.style.color = 'var(--green)';
        }
      },
      () => {
        const fallbackTown = (App.currentUser && App.currentUser.town) || 'Buka Town';
        if (fromInput && !fromInput.value) fromInput.value = fallbackTown;
        if (hintEl) {
          hintEl.textContent = '⚠️ Location permission off — using default town (tap 🎯 to retry)';
          hintEl.style.color = '#b45309';
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  };

  detectPassengerGps();

  async function renderLiveMap(town, activeRide, onlineDrivers) {
    const L = await ensureLeafletLoaded();
    const mapEl = document.getElementById('passengerLiveMap');
    const wrapEl = document.getElementById('passengerMapWrap');
    if (!mapEl) return;

    const isOngoingTrip = activeRide.status === 'accepted' || activeRide.status === 'in_progress';

    if (isOngoingTrip && wrapEl && !wrapEl.classList.contains('bkr-map-fullscreen')) {
      mapEl.style.height = '56vh';
      mapEl.style.minHeight = '380px';
    } else if (!isOngoingTrip && wrapEl && !wrapEl.classList.contains('bkr-map-fullscreen')) {
      mapEl.style.height = '260px';
      mapEl.style.minHeight = '';
    }

    const fallbackCenter = TOWN_COORDS[town] || TOWN_COORDS['Buka Town'];
    const pickupCenter = detectedPickupCoords
      ? [detectedPickupCoords.lat, detectedPickupCoords.lng]
      : ((activeRide.pickupLat && activeRide.pickupLng)
          ? [parseFloat(activeRide.pickupLat), parseFloat(activeRide.pickupLng)]
          : fallbackCenter);

    if (!passengerMap) {
      passengerMap = L.map('passengerLiveMap').setView(pickupCenter, 16);
      attachMapLayers(L, passengerMap, 'satellite', true);
      driverMarkersLayer = L.layerGroup().addTo(passengerMap);
    }

    setTimeout(() => passengerMap && passengerMap.invalidateSize(), 150);
    driverMarkersLayer.clearLayers();

    const destCenter = (activeRide.dropoffLat && activeRide.dropoffLng)
      ? [parseFloat(activeRide.dropoffLat), parseFloat(activeRide.dropoffLng)]
      : null;

    if (destCenter) {
      const destIcon = L.divIcon({
        html: '<div style="font-size:24px;line-height:1;">🎯</div>',
        className: 'bkr-dest-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 26]
      });
      L.marker(destCenter, { icon: destIcon })
        .addTo(driverMarkersLayer)
        .bindPopup(`<strong>Destination:</strong> ${activeRide.to}`);
    }

    const taxiIcon = L.divIcon({
      html: '<div style="font-size:26px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));">🚕</div>',
      className: 'bkr-taxi-pin',
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    if (activeRide.status === 'in_progress') {
      const coords = getMarkerCoords(activeRide, town, 0);
      const targetCenter = destCenter || pickupCenter;
      const routeData = destCenter ? await fetchStreetRoute(coords, destCenter) : null;
      const distText = routeData ? formatRoadDistance(routeData.distanceMeters) : '';
      const etaText = routeData ? formatEtaDuration(routeData.durationSeconds) : '';

      const subEl = document.getElementById('trackerSubtitle');
      if (subEl) {
        subEl.innerHTML = `En route to <strong>${activeRide.to}</strong>${etaText ? ` · <strong style="color:var(--green)">${etaText} (${distText})</strong>` : ''}`;
      }
      setMapRoutePill('passengerMapWrap', etaText, distText, 'To destination');

      L.marker(coords, { icon: taxiIcon })
        .addTo(driverMarkersLayer)
        .bindPopup(`<strong>🚕 ${activeRide.driverName || 'Your Driver'}</strong><br>Heading to ${activeRide.to}${etaText ? `<br><em>⏱️ ${etaText} (${distText})</em>` : ''}`);

      if (destCenter && routeData) {
        L.polyline(routeData.coords, {
          color: '#0f766e',
          weight: 5,
          opacity: 0.92
        }).addTo(driverMarkersLayer);
      }

      if (hasFittedAcceptedBounds !== 'in_progress') {
        const fitPoints = routeData && routeData.coords.length > 1 ? routeData.coords : [coords, targetCenter];
        passengerMap.fitBounds(fitPoints, { padding: [45, 45], maxZoom: 16 });
        hasFittedAcceptedBounds = 'in_progress';
      }
    } else if (activeRide.status === 'accepted') {
      const passengerIcon = L.divIcon({
        html: '<div style="font-size:24px;line-height:1;">📍</div>',
        className: 'bkr-map-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 26]
      });
      L.marker(pickupCenter, { icon: passengerIcon })
        .addTo(driverMarkersLayer)
        .bindPopup(`<strong>Your Location:</strong> ${activeRide.from}`);

      const coords = getMarkerCoords(activeRide, town, 0);
      const routeData = await fetchStreetRoute(coords, pickupCenter);
      const distText = routeData ? formatRoadDistance(routeData.distanceMeters) : '';
      const etaText = routeData ? formatEtaDuration(routeData.durationSeconds) : '';

      const subEl = document.getElementById('trackerSubtitle');
      if (subEl) {
        subEl.innerHTML = `Driver arriving${etaText ? ` in <strong style="color:var(--green)">${etaText} (${distText})</strong>` : ''}`;
      }
      setMapRoutePill('passengerMapWrap', etaText, distText, 'Driver pickup ETA');

      L.marker(coords, { icon: taxiIcon })
        .addTo(driverMarkersLayer)
        .bindPopup(`<strong>🚕 ${activeRide.driverName || 'Your Driver'}</strong><br>${activeRide.driverVehicle || 'Taxi'}${etaText ? `<br><em>⏱️ ${etaText} (${distText})</em>` : ''}`)
        .openPopup();

      L.polyline(routeData ? routeData.coords : [coords, pickupCenter], {
        color: '#0f766e',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.88
      }).addTo(driverMarkersLayer);

      if (hasFittedAcceptedBounds !== 'accepted') {
        const fitPoints = routeData && routeData.coords.length > 1 ? routeData.coords : [pickupCenter, coords];
        passengerMap.fitBounds(fitPoints, { padding: [45, 45], maxZoom: 16 });
        hasFittedAcceptedBounds = 'accepted';
      }
    } else {
      hasFittedAcceptedBounds = false;
      setMapRoutePill('passengerMapWrap', '', '');
      const passengerIcon = L.divIcon({
        html: '<div style="font-size:24px;line-height:1;">📍</div>',
        className: 'bkr-map-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 26]
      });
      L.marker(pickupCenter, { icon: passengerIcon })
        .addTo(driverMarkersLayer)
        .bindPopup(`<strong>Your Location:</strong> ${activeRide.from}`);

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
      const [drivers, rides] = await Promise.all([
        DB.getOnlineDrivers(),
        DB.getMyRides()
      ]);

      const countEl = document.getElementById('onlineDriversLabel');
      if (countEl) {
        countEl.innerHTML = `<span class="pulse-dot"></span> ${drivers.length} driver${drivers.length !== 1 ? 's' : ''} online nearby`;
      }

      const activeRide = [...rides].reverse().find(r =>
        r.status === 'requested' || r.status === 'fare_offered' || r.status === 'accepted' || r.status === 'in_progress'
      );
      const formCard = document.getElementById('requestRideCard');
      const trackerCard = document.getElementById('liveTripTrackerCard');

      if (activeRide && formCard && trackerCard) {
        activeTripId = activeRide.id;
        formCard.style.display = 'none';
        trackerCard.style.display = 'block';

        document.getElementById('trackerRouteLabel').textContent = `${activeRide.from} → ${activeRide.to}`;
        const badge = document.getElementById('trackerStatusBadge');
        badge.textContent = activeRide.status === 'fare_offered'
          ? 'fare quote'
          : (activeRide.status === 'in_progress' ? 'on trip' : activeRide.status);

        const driverCard = document.getElementById('assignedDriverBanner');
        const offerCard = document.getElementById('fareOfferBanner');
        const cancelBtn = document.getElementById('cancelTripBtn');

        if (activeRide.status === 'accepted' || activeRide.status === 'in_progress') {
          startPassengerLiveStream(activeRide.id);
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
          const fareVal = parseFloat(activeRide.fareAmount);
          const fareLbl = document.getElementById('assignedRideFareLabel');
          if (fareLbl) {
            fareLbl.textContent = !isNaN(fareVal) && fareVal > 0 ? `Agreed Fare: PGK ${fareVal.toFixed(2)}` : '';
          }
          const callBtn = document.getElementById('assignedDriverCallBtn');
          if (callBtn && activeRide.driverPhone) {
            callBtn.href = `tel:${activeRide.driverPhone}`;
          }
          if (cancelBtn) {
            cancelBtn.style.display = activeRide.status === 'in_progress' ? 'none' : 'block';
            if (!cancelBtn.dataset.confirming) cancelBtn.textContent = 'Cancel Trip';
          }
        } else if (activeRide.status === 'fare_offered') {
          stopPassengerLiveStream();
          document.getElementById('trackerHeaderTitle').textContent = '💰 Fare Quote Received';
          badge.style.background = '#fef3c7';
          badge.style.color = '#92400e';
          driverCard.style.display = 'none';
          if (offerCard) {
            offerCard.style.display = 'block';
            document.getElementById('offerDriverName').textContent = `🚕 ${activeRide.driverName || 'Driver'}`;
            document.getElementById('offerDriverVehicle').textContent =
              `${activeRide.driverVehicle || 'Taxi'}${activeRide.driverMake ? ' · ' + activeRide.driverMake : ''}`;
            const fareVal = parseFloat(activeRide.fareAmount) || 0;
            document.getElementById('offerFareAmount').textContent = `PGK ${fareVal.toFixed(2)}`;
          }
          document.getElementById('trackerSubtitle').textContent =
            'Review the driver’s proposed fare above to confirm your trip.';
          if (cancelBtn) {
            cancelBtn.style.display = 'block';
            if (!cancelBtn.dataset.confirming) cancelBtn.textContent = 'Cancel Trip';
          }
        } else {
          stopPassengerLiveStream();
          document.getElementById('trackerHeaderTitle').textContent = '📡 Finding a Driver...';
          badge.style.background = '#fef3c7';
          badge.style.color = '#92400e';
          driverCard.style.display = 'none';
          if (offerCard) offerCard.style.display = 'none';
          document.getElementById('trackerSubtitle').textContent =
            `Waiting for a driver to send a fare quote (${drivers.length} online nearby)...`;
          if (cancelBtn) {
            cancelBtn.style.display = 'block';
            if (!cancelBtn.dataset.confirming) cancelBtn.textContent = 'Cancel Trip';
          }
        }

        await renderLiveMap(activeRide.town || App.currentUser.town, activeRide, drivers);
      } else if (formCard && trackerCard) {
        stopPassengerLiveStream();
        hasFittedAcceptedBounds = false;
        activeTripId = null;
        formCard.style.display = 'block';
        trackerCard.style.display = 'none';
      }

      const recentEl = document.getElementById('recentRidesList');
      const allEl = document.getElementById('allRidesList');
      const recent = rides.slice(-3).reverse();

      if (recentEl) {
        recentEl.innerHTML = recent.length
          ? recent.map(r => renderRideItem(r)).join('')
          : '<p class="empty-msg">No rides yet. Request your first ride above!</p>';
      }
      if (allEl) {
        allEl.innerHTML = rides.length
          ? [...rides].reverse().map(r => renderRideItem(r)).join('')
          : '<p class="empty-msg">No ride history yet.</p>';
      }
    } catch (err) {
      console.error('Passenger data load error:', err);
    }
  }

  window.respondToFareOffer = async function(accepted) {
    if (!activeTripId) return;
    const accBtn = document.getElementById('acceptFareBtn');
    const decBtn = document.getElementById('declineFareBtn');
    if (accBtn) accBtn.disabled = true;
    if (decBtn) decBtn.disabled = true;

    try {
      if (accepted) {
        await DB.acceptRideFare(activeTripId);
        App.toast('Fare accepted! Your trip is confirmed.', 'success');
      } else {
        await DB.declineRideFare(activeTripId);
        App.toast('Fare declined. Searching for another driver quote...', 'info');
      }
      await loadPassengerData();
    } catch (err) {
      App.toast(err.message || 'Could not respond to fare offer.', 'error');
    } finally {
      if (accBtn) accBtn.disabled = false;
      if (decBtn) decBtn.disabled = false;
    }
  };

  window.cancelActiveTrip = async function() {
    if (!activeTripId) return;
    const cancelBtn = document.getElementById('cancelTripBtn');
    if (cancelBtn && !cancelBtn.dataset.confirming) {
      cancelBtn.dataset.confirming = '1';
      cancelBtn.textContent = '⚠️ Tap again to confirm cancellation';
      cancelBtn.style.background = '#fee2e2';
      setTimeout(() => {
        if (cancelBtn) {
          delete cancelBtn.dataset.confirming;
          cancelBtn.textContent = 'Cancel Trip';
          cancelBtn.style.background = '';
        }
      }, 4000);
      return;
    }

    try {
      if (cancelBtn) {
        cancelBtn.disabled = true;
        cancelBtn.textContent = 'Cancelling...';
      }
      stopPassengerLiveStream();
      await DB.updateRideStatus(activeTripId, 'cancelled');
      App.toast('Trip cancelled.', 'success');
      activeTripId = null;
      hasFittedAcceptedBounds = false;
      if (cancelBtn) {
        delete cancelBtn.dataset.confirming;
        cancelBtn.disabled = false;
        cancelBtn.style.background = '';
        cancelBtn.textContent = 'Cancel Trip';
      }
      await loadPassengerData();
    } catch (err) {
      if (cancelBtn) {
        delete cancelBtn.dataset.confirming;
        cancelBtn.disabled = false;
        cancelBtn.style.background = '';
        cancelBtn.textContent = 'Cancel Trip';
      }
      App.toast(err.message || 'Could not cancel trip.', 'error');
    }
  };

  window.reloadPassengerDashboard = loadPassengerData;
  window.getDetectedPickupCoords = () => detectedPickupCoords;
  window.getPickedDestinationCoords = () => pickedDestinationCoords;
  window.resetDestinationPicker = () => {
    pickedDestinationCoords = null;
    if (destPickerMarker && destPickerMap) {
      destPickerMap.removeLayer(destPickerMarker);
      destPickerMarker = null;
    }
    const box = document.getElementById('destPickerBox');
    if (box) box.style.display = 'none';
  };

  await loadPassengerData();

  pollInterval = setInterval(() => {
    if (document.getElementById('tab-home')) {
      loadPassengerData();
    } else {
      stopPassengerLiveStream();
      clearInterval(pollInterval);
    }
  }, 3000);
};

function renderRideItem(r) {
  const fare = parseFloat(r.fareAmount);
  const fareStr = !isNaN(fare) && fare > 0 ? ` · PGK ${fare.toFixed(2)}` : '';
  const statusLabel = r.status === 'fare_offered'
    ? 'fare quote'
    : (r.status === 'in_progress' ? 'on trip' : r.status);
  return `
    <div class="ride-item">
      <div class="ri-icon">🚕</div>
      <div class="ri-details">
        <div class="ri-route">${r.from} → ${r.to}</div>
        <div class="ri-meta">${App.formatDate(r.date)} · ${statusLabel}${fareStr}${r.driverName ? ' · Driver: ' + r.driverName : ''}</div>
      </div>
      <span class="status-pill status-${r.status}">${statusLabel}</span>
    </div>`;
}

async function doRequestRide() {
  const from = document.getElementById('rideFrom').value.trim();
  const to = document.getElementById('rideTo').value.trim();
  const town = document.getElementById('rideTown').value;
  const btn = document.getElementById('reqRideBtn');

  if (!from || !to) {
    App.toast('Please enter pickup and destination.', 'error');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Requesting ride...';

  const coords = typeof window.getDetectedPickupCoords === 'function' ? window.getDetectedPickupCoords() : null;
  const destCoords = typeof window.getPickedDestinationCoords === 'function' ? window.getPickedDestinationCoords() : null;

  try {
    await DB.createRideRequest({
      from,
      to,
      town,
      pickupLat: coords ? coords.lat : null,
      pickupLng: coords ? coords.lng : null,
      dropoffLat: destCoords ? destCoords.lat : null,
      dropoffLng: destCoords ? destCoords.lng : null
    });
    document.getElementById('rideTo').value = '';
    if (typeof window.resetDestinationPicker === 'function') window.resetDestinationPicker();
    App.toast('Ride requested! Waiting for driver fare quotes...', 'success');
    if (typeof window.reloadPassengerDashboard === 'function') {
      await window.reloadPassengerDashboard();
    }
  } catch (err) {
    App.toast(err.message || 'Could not request ride.', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '🚕 Request Ride';
  }
}

function showTab(name, btn) {
  ['home', 'history', 'profile'].forEach(t => {
    const el = document.getElementById('tab-' + t);
    if (el) el.style.display = t === name ? 'block' : 'none';
  });
  document.querySelectorAll('.sb-item').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

// ============================================================================
// DRIVER DASHBOARD (FARE QUOTES + PICKED UP -> DESTINATION ROUTE)
// ============================================================================
Pages['driver-dashboard'] = function(user) {
  const days = App.daysUntil(user.subscriptionExpiry);

  return `
    ${renderNav(user)}
    <div class="dash-layout">
      <aside class="sidebar">
        <div class="sb-nav">
          <button class="sb-item active" onclick="showDriverTab('drive', this)">🚕 Drive</button>
          <button class="sb-item" onclick="showDriverTab('trips', this)">📋 Trip History</button>
          <button class="sb-item" onclick="showDriverTab('profile', this)">👤 Profile</button>
          <button class="sb-item" onclick="App.navigate('payment-proof')">🔄 Renew Subscription</button>
        </div>
        <div class="sb-sub-box">
          <div class="ssb-plan">DRIVER · ${(user.subscriptionPlan || 'monthly').toUpperCase()}</div>
          <div class="ssb-days">${days} days left</div>
          <div class="ssb-exp">Expires ${App.formatDate(user.subscriptionExpiry)}</div>
        </div>
      </aside>
      <main class="dash-main">
        <div id="dtab-drive">
          <div class="dash-header">
            <div>
              <h2>Ready to drive, ${user.name.split(' ')[0]}? 🚕</h2>
              <p class="online-count">Vehicle: ${user.vehicle || 'N/A'} · ${user.make || ''}</p>
            </div>
          </div>

          <div class="online-toggle-card">
            <div>
              <div class="otc-label">Driver status</div>
              <div class="otc-status" id="driverStatusText">Offline</div>
            </div>
            <button class="toggle-switch" id="driverToggle" onclick="toggleDriverOnline()">
              <span class="toggle-knob"></span>
            </button>
          </div>

          <div id="rideRequestsSection" style="display:none">
            <div class="section-label">INCOMING RIDE REQUESTS</div>
            <div id="rideRequestsList"><p class="empty-msg">Checking for requests...</p></div>
          </div>

          <div id="activeRideSection" style="display:none">
            <div class="section-label">ACTIVE RIDE</div>
            <div id="activeRideCard"></div>
          </div>
        </div>

        <div id="dtab-trips" style="display:none">
          <h2>Completed Trips</h2>
          <div id="driverTripsList" style="margin-top:1rem"><p class="empty-msg">Loading trips...</p></div>
        </div>

        <div id="dtab-profile" style="display:none">
          <h2>Driver Profile</h2>
          <div class="profile-card">
            <div class="pc-row"><span>Full Name</span><strong>${user.name}</strong></div>
            <div class="pc-row"><span>Phone</span><strong>${user.phone}</strong></div>
            <div class="pc-row"><span>Vehicle</span><strong>${user.vehicle || 'N/A'} · ${user.make || ''}</strong></div>
            <div class="pc-row"><span>Town</span><strong>${user.town || 'Buka Town'}</strong></div>
            <div class="pc-row"><span>Subscription</span><strong class="accent">Active · ${(user.subscriptionPlan || 'monthly').toUpperCase()}</strong></div>
            <div class="pc-row"><span>Expires</span><strong>${App.formatDate(user.subscriptionExpiry)} (${days} days left)</strong></div>
          </div>
        </div>
      </main>
    </div>`;
};

Pages['driver-dashboard_init'] = async function() {
  let isOnline = Boolean(App.currentUser && App.currentUser.isOnline);
  let gpsWatchId = null;
  let driverPollInterval = null;
  let driverActiveMap = null;
  let driverMapLayer = null;
  let currentDriverCoords = null;
  let hasFittedDriverBounds = false;
  let lastRenderedReqSignature = '';
  updateToggleUI(isOnline);

  async function renderDriverPassengerMap(mapContainerId, pickupLat, pickupLng, passengerName, pickupLabel, town, dropoffLat = null, dropoffLng = null, dropoffLabel = '', rideStatus = 'accepted') {
    const L = await ensureLeafletLoaded();
    const mapEl = document.getElementById(mapContainerId);
    if (!mapEl) return;

    const fallback = TOWN_COORDS[town] || TOWN_COORDS['Buka Town'];
    const passCoords = (pickupLat && pickupLng)
      ? [parseFloat(pickupLat), parseFloat(pickupLng)]
      : fallback;

    const destCoords = (dropoffLat && dropoffLng)
      ? [parseFloat(dropoffLat), parseFloat(dropoffLng)]
      : null;

    if (mapContainerId === 'driverActiveRideMap') {
      if (!driverActiveMap) {
        driverActiveMap = L.map(mapContainerId).setView(passCoords, 16);
        attachMapLayers(L, driverActiveMap, 'satellite', true);
        driverMapLayer = L.layerGroup().addTo(driverActiveMap);
      }
      setTimeout(() => driverActiveMap && driverActiveMap.invalidateSize(), 150);
      driverMapLayer.clearLayers();

      const distBadge = document.getElementById('driverPassengerDistance');

      if (rideStatus === 'in_progress') {
        const startCoords = currentDriverCoords || passCoords;
        const routeData = destCoords ? await fetchStreetRoute(startCoords, destCoords) : null;
        const distText = routeData ? formatRoadDistance(routeData.distanceMeters) : '';
        const etaText = routeData ? formatEtaDuration(routeData.durationSeconds) : '';

        if (distBadge) {
          distBadge.textContent = destCoords
            ? `🎯 ${dropoffLabel}${etaText ? ` · ⏱️ ${etaText} (${distText})` : ''}`
            : `🎯 Heading to destination: ${dropoffLabel}`;
        }
        setMapRoutePill('driverMapWrap', etaText, distText, 'To drop-off');

        const taxiIcon = L.divIcon({
          html: '<div style="font-size:26px;line-height:1;">🚕</div>',
          className: 'bkr-taxi-pin',
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        });
        L.marker(startCoords, { icon: taxiIcon })
          .addTo(driverMapLayer)
          .bindPopup(`<strong>🚕 Your Taxi (with ${passengerName})</strong>`);

        if (destCoords && routeData) {
          const destIcon = L.divIcon({
            html: '<div style="font-size:28px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.45));">🎯</div>',
            className: 'bkr-dest-pin',
            iconSize: [32, 32],
            iconAnchor: [16, 28]
          });
          const destMarker = L.marker(destCoords, { icon: destIcon })
            .addTo(driverMapLayer)
            .bindPopup(`<strong>🎯 Destination:</strong><br>${dropoffLabel || 'Drop-off'}${etaText ? `<br><em>⏱️ ${etaText} (${distText})</em>` : ''}`);

          L.polyline(routeData.coords, {
            color: '#0f766e',
            weight: 5,
            opacity: 0.92
          }).addTo(driverMapLayer);

          if (hasFittedDriverBounds !== 'in_progress') {
            destMarker.openPopup();
            setTimeout(() => {
              if (destMarker && driverActiveMap) destMarker.closePopup();
            }, 3500);
            const fitPoints = routeData.coords.length > 1 ? routeData.coords : [startCoords, destCoords];
            driverActiveMap.fitBounds(fitPoints, { padding: [45, 45], maxZoom: 16 });
            hasFittedDriverBounds = 'in_progress';
          }
        } else {
          driverActiveMap.setView(startCoords, 16);
        }
        return;
      }

      const pickupRouteData = currentDriverCoords ? await fetchStreetRoute(currentDriverCoords, passCoords) : null;
      const distText = pickupRouteData ? formatRoadDistance(pickupRouteData.distanceMeters) : '';
      const etaText = pickupRouteData ? formatEtaDuration(pickupRouteData.durationSeconds) : '';

      if (distBadge) {
        distBadge.textContent = etaText ? `📍 Passenger pickup · ⏱️ ${etaText} (${distText})` : '📍 Tracking passenger live location';
      }
      setMapRoutePill('driverMapWrap', etaText, distText, 'To passenger pickup');

      const passengerIcon = L.divIcon({
        html: '<div style="font-size:26px;line-height:1;">🧑</div>',
        className: 'bkr-map-pin',
        iconSize: [30, 30],
        iconAnchor: [15, 26]
      });
      const passengerMarker = L.marker(passCoords, { icon: passengerIcon })
        .addTo(driverMapLayer)
        .bindPopup(`<strong>🧑 ${passengerName}</strong><br>Pickup: ${pickupLabel}${etaText ? `<br><em>⏱️ ${etaText} (${distText})</em>` : ''}`);

      if (hasFittedDriverBounds !== 'accepted') {
        passengerMarker.openPopup();
        setTimeout(() => {
          if (passengerMarker && driverActiveMap) passengerMarker.closePopup();
        }, 3500);
      }

      if (destCoords) {
        const destIcon = L.divIcon({
          html: '<div style="font-size:24px;line-height:1;">🎯</div>',
          className: 'bkr-dest-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 26]
        });
        L.marker(destCoords, { icon: destIcon })
          .addTo(driverMapLayer)
          .bindPopup(`<strong>🎯 Destination:</strong><br>${dropoffLabel || 'Drop-off'}`);
      }

      if (currentDriverCoords) {
        const taxiIcon = L.divIcon({
          html: '<div style="font-size:26px;line-height:1;">🚕</div>',
          className: 'bkr-taxi-pin',
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        });
        L.marker(currentDriverCoords, { icon: taxiIcon })
          .addTo(driverMapLayer)
          .bindPopup('<strong>🚕 Your Taxi</strong>');

        L.polyline(pickupRouteData ? pickupRouteData.coords : [currentDriverCoords, passCoords], {
          color: '#0f766e',
          weight: 4,
          dashArray: '8, 8',
          opacity: 0.88
        }).addTo(driverMapLayer);

        if (hasFittedDriverBounds !== 'accepted') {
          const fitPoints = pickupRouteData && pickupRouteData.coords.length > 1 ? pickupRouteData.coords : [passCoords, currentDriverCoords];
          driverActiveMap.fitBounds(fitPoints, { padding: [45, 45], maxZoom: 16 });
          hasFittedDriverBounds = 'accepted';
        }
      } else {
        driverActiveMap.setView(passCoords, 15);
      }
    } else {
      let previewMap = mapEl._bkrMap;
      let previewLayer = mapEl._bkrLayer;
      if (!previewMap) {
        previewMap = L.map(mapContainerId, { zoomControl: false, dragging: false }).setView(passCoords, 16);
        attachMapLayers(L, previewMap, 'satellite', false);
        previewLayer = L.layerGroup().addTo(previewMap);
        mapEl._bkrMap = previewMap;
        mapEl._bkrLayer = previewLayer;
      } else {
        previewLayer.clearLayers();
      }

      const passengerIcon = L.divIcon({
        html: '<div style="font-size:22px;line-height:1;">📍</div>',
        className: 'bkr-map-pin',
        iconSize: [26, 26],
        iconAnchor: [13, 24]
      });
      L.marker(passCoords, { icon: passengerIcon })
        .addTo(previewLayer)
        .bindPopup(`<strong>${passengerName}</strong><br>${pickupLabel}`);

      if (dropoffLat && dropoffLng) {
        const dCoords = [parseFloat(dropoffLat), parseFloat(dropoffLng)];
        const destIcon = L.divIcon({
          html: '<div style="font-size:22px;line-height:1;">🎯</div>',
          className: 'bkr-dest-pin',
          iconSize: [26, 26],
          iconAnchor: [13, 24]
        });
        L.marker(dCoords, { icon: destIcon })
          .addTo(previewLayer)
          .bindPopup(`<strong>🎯 Destination:</strong><br>${dropoffLabel || 'Drop-off'}`);
        previewMap.fitBounds([passCoords, dCoords], { padding: [25, 25], maxZoom: 16 });
      } else {
        previewMap.setView(passCoords, 16);
      }
    }
  }

  function startGpsBroadcast() {
    if (!navigator.geolocation || gpsWatchId !== null) return;
    gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        currentDriverCoords = [pos.coords.latitude, pos.coords.longitude];
        DB.updateDriverLocation(pos.coords.latitude, pos.coords.longitude).catch(() => {});
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  }

  function stopGpsBroadcast() {
    if (gpsWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(gpsWatchId);
      gpsWatchId = null;
    }
  }

  if (isOnline) startGpsBroadcast();

  async function loadDriverRides() {
    try {
      const rides = await DB.getMyRides();
      const tripsEl = document.getElementById('driverTripsList');
      if (tripsEl) {
        tripsEl.innerHTML = rides.length
          ? [...rides].reverse().map(r => renderRideItem(r)).join('')
          : '<p class="empty-msg">No trips completed yet.</p>';
      }

      const activeRide = [...rides].reverse().find(r => r.status === 'accepted' || r.status === 'in_progress');
      const activeSection = document.getElementById('activeRideSection');
      const activeCard = document.getElementById('activeRideCard');
      const reqSection = document.getElementById('rideRequestsSection');

      if (activeRide && activeSection && activeCard) {
        if (reqSection) reqSection.style.display = 'none';
        activeSection.style.display = 'block';
        lastRenderedReqSignature = '';

        const isPickedUp = activeRide.status === 'in_progress';

        if (!document.getElementById('driverActiveRideMap')) {
          const agreedFare = parseFloat(activeRide.fareAmount);
          activeCard.innerHTML = `
            <div class="active-ride-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div class="arc-passenger">🧑 ${activeRide.passengerName || 'Passenger'}</div>
                <div style="display:flex;align-items:center;gap:0.5rem;">
                  ${!isNaN(agreedFare) && agreedFare > 0 ? `<span style="background:#d1fae5;color:#065f46;font-weight:700;font-size:0.82rem;padding:4px 10px;border-radius:999px;">PGK ${agreedFare.toFixed(2)}</span>` : ''}
                  ${activeRide.passengerPhone ? `<a href="tel:${activeRide.passengerPhone}" class="btn btn-sm btn-outline" style="text-decoration:none;">📞 Call</a>` : ''}
                </div>
              </div>
              <div id="driverPassengerDistance" style="font-size:0.82rem;font-weight:700;color:var(--green);margin-top:0.35rem;">📍 Tracking passenger live location...</div>
              <div class="rri-route" style="margin:0.65rem 0">
                <span class="rri-from">📍 ${activeRide.from}</span>
                <span class="rri-arrow">→</span>
                <span class="rri-to">🎯 ${activeRide.to}</span>
              </div>
              <div id="driverMapWrap" style="position:relative;margin-bottom:0.85rem;z-index:1;">
                <button type="button" onclick="toggleExpandedMap('driverMapWrap', this)" style="position:absolute;top:10px;right:10px;z-index:1000;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;font-size:0.78rem;font-weight:700;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.18);">
                  ⛶ Expand Map
                </button>
                <div id="driverActiveRideMap" style="height:56vh;min-height:380px;width:100%;border-radius:12px;border:1px solid var(--border);z-index:1;"></div>
              </div>
              <button id="driverTripActionBtn" class="btn btn-primary btn-block"
                style="${isPickedUp ? '' : 'background:#0284c7;border-color:#0284c7;'}"
                onclick="${isPickedUp ? `completeRide('${activeRide.id}')` : `markPassengerPickedUp('${activeRide.id}')`}">
                ${isPickedUp ? '✓ Complete Trip' : '🧑 Passenger Picked Up'}
              </button>
            </div>`;
        } else {
          const actionBtn = document.getElementById('driverTripActionBtn');
          if (actionBtn) {
            actionBtn.textContent = isPickedUp ? '✓ Complete Trip' : '🧑 Passenger Picked Up';
            actionBtn.style.background = isPickedUp ? '' : '#0284c7';
            actionBtn.style.borderColor = isPickedUp ? '' : '#0284c7';
            actionBtn.setAttribute('onclick', isPickedUp ? `completeRide('${activeRide.id}')` : `markPassengerPickedUp('${activeRide.id}')`);
          }
        }

        await renderDriverPassengerMap(
          'driverActiveRideMap',
          activeRide.pickupLat,
          activeRide.pickupLng,
          activeRide.passengerName || 'Passenger',
          activeRide.from,
          activeRide.town,
          activeRide.dropoffLat,
          activeRide.dropoffLng,
          activeRide.to,
          activeRide.status
        );
      } else if (activeSection && activeSection.style.display !== 'none') {
        activeSection.style.display = 'none';
        driverActiveMap = null;
        hasFittedDriverBounds = false;
        lastRenderedReqSignature = '';
        if (isOnline && reqSection) reqSection.style.display = 'block';
      }
    } catch (e) {
      console.error('Error loading driver trips:', e);
    }
  }

  await loadDriverRides();
  if (isOnline) await pollRequests(true);

  driverPollInterval = setInterval(async () => {
    if (!document.getElementById('driverToggle')) {
      clearInterval(driverPollInterval);
      return;
    }
    await loadDriverRides();
    const activeSection = document.getElementById('activeRideSection');
    if (isOnline && (!activeSection || activeSection.style.display === 'none')) {
      const reqSection = document.getElementById('rideRequestsSection');
      if (reqSection && reqSection.style.display !== 'none') {
        await pollRequests(false);
      }
    }
  }, 3000);

  window.toggleDriverOnline = async function() {
    isOnline = !isOnline;
    try {
      let coords = {};
      if (isOnline && navigator.geolocation) {
        try {
          const pos = await new Promise((res, rej) =>
            navigator.geolocation.getCurrentPosition(res, rej, { timeout: 4000 })
          );
          coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          currentDriverCoords = [pos.coords.latitude, pos.coords.longitude];
        } catch (e) {}
      }
      await DB.setDriverOnline(isOnline, coords);
      App.currentUser.isOnline = isOnline;
      sessionStorage.setItem('bukaride_user', JSON.stringify(App.currentUser));
      updateToggleUI(isOnline);

      if (isOnline) {
        startGpsBroadcast();
        lastRenderedReqSignature = '';
        App.toast('You are now Online! Watching for ride requests.', 'success');
        await pollRequests(true);
      } else {
        stopGpsBroadcast();
        lastRenderedReqSignature = '';
        App.toast('You are now Offline.', 'error');
      }
    } catch (e) {
      isOnline = !isOnline;
      App.toast(e.message || 'Could not update status.', 'error');
    }
  };

  function updateToggleUI(online) {
    const btn = document.getElementById('driverToggle');
    const txt = document.getElementById('driverStatusText');
    const sec = document.getElementById('rideRequestsSection');
    if (!btn) return;
    btn.classList.toggle('on', online);
    txt.textContent = online ? 'Online — Accepting Rides' : 'Offline';
    txt.style.color = online ? 'var(--green)' : 'var(--muted)';
    sec.style.display = online ? 'block' : 'none';
  }

  async function pollRequests(forceRedraw = false) {
    const list = document.getElementById('rideRequestsList');
    if (!list) return;
    try {
      const requests = await DB.getPendingRideRequests();
      if (!requests.length) {
        if (lastRenderedReqSignature !== 'EMPTY' || forceRedraw) {
          lastRenderedReqSignature = 'EMPTY';
          list.innerHTML = '<p class="empty-msg">No ride requests right now. Stay online — requests appear here automatically.</p>';
        }
        return;
      }

      const signature = requests.map(r => `${r.id}:${r.status}:${r.fareAmount || 0}`).join('|');
      if (!forceRedraw && signature === lastRenderedReqSignature) {
        return;
      }

      const savedDrafts = {};
      document.querySelectorAll('[id^="fareInput-"]').forEach(inp => {
        savedDrafts[inp.id] = inp.value;
      });

      lastRenderedReqSignature = signature;

      list.innerHTML = requests.map(r => {
        const isWaitingPassenger = r.status === 'fare_offered';
        const quotedFare = parseFloat(r.fareAmount) || '';
        const draftVal = savedDrafts[`fareInput-${r.id}`] ?? quotedFare;

        return `
        <div class="ride-req-item" style="flex-direction:column;align-items:stretch;gap:0.65rem;${isWaitingPassenger ? 'border:2px solid #f59e0b;background:#fffbeb;' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;">
            <div class="rri-info">
              <div class="rri-passenger">🧑 ${r.passengerName || 'Passenger'} · <span class="rri-town">${r.town}</span></div>
              <div class="rri-route"><span class="rri-from">📍 ${r.from}</span> <span class="rri-arrow">→</span> <span class="rri-to">🎯 ${r.to}</span></div>
            </div>
          </div>

          <div id="reqPreviewMap-${r.id}" style="height:140px;width:100%;border-radius:10px;border:1px solid var(--border);z-index:1;"></div>

          <div style="display:flex;align-items:center;gap:0.5rem;margin-top:0.15rem;">
            <div style="display:flex;align-items:center;background:#fff;border:1px solid var(--border);border-radius:8px;padding:0 0.65rem;flex:1;">
              <span style="font-weight:700;color:var(--muted);font-size:0.85rem;margin-right:0.35rem;">PGK</span>
              <input type="number" id="fareInput-${r.id}" min="1" step="0.5" placeholder="Enter fare" value="${draftVal}"
                style="border:none;outline:none;padding:0.55rem 0;width:100%;font-weight:700;font-size:0.95rem;" />
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="quoteBtn-${r.id}" onclick="sendFareQuote('${r.id}')">
              ${isWaitingPassenger ? 'Update Fare Quote' : 'Send Fare Quote →'}
            </button>
          </div>
          ${isWaitingPassenger ? `<div style="font-size:0.8rem;font-weight:600;color:#b45309;">⏳ Sent PGK ${Number(r.fareAmount).toFixed(2)} — waiting for passenger to accept...</div>` : ''}
        </div>`;
      }).join('');

      for (const r of requests) {
        await renderDriverPassengerMap(
          `reqPreviewMap-${r.id}`,
          r.pickupLat,
          r.pickupLng,
          r.passengerName || 'Passenger',
          r.from,
          r.town,
          r.dropoffLat,
          r.dropoffLng,
          r.to
        );
      }
    } catch (e) {
      if (!lastRenderedReqSignature) {
        list.innerHTML = '<p class="empty-msg">Waiting for ride requests...</p>';
      }
    }
  }

  window.sendFareQuote = async function(reqId) {
    const input = document.getElementById(`fareInput-${reqId}`);
    const btn = document.getElementById(`quoteBtn-${reqId}`);
    const fare = input ? parseFloat(input.value) : NaN;

    if (isNaN(fare) || fare <= 0) {
      App.toast('Please enter a valid fare amount in PGK.', 'error');
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Sending...';
    }

    try {
      await DB.offerRideFare(reqId, fare);
      App.toast(`Fare quote (PGK ${fare.toFixed(2)}) sent to passenger!`, 'success');
      await pollRequests(true);
    } catch (e) {
      App.toast(e.message || 'Could not send fare quote.', 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.markPassengerPickedUp = async function(reqId) {
    const btn = document.getElementById('driverTripActionBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Updating...';
    }
    try {
      await DB.updateRideStatus(reqId, 'in_progress');
      hasFittedDriverBounds = false;
      App.toast('Passenger picked up! Navigating to destination.', 'success');
      await loadDriverRides();
    } catch (e) {
      App.toast(e.message || 'Failed to update pickup status.', 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.completeRide = async function(reqId) {
    try {
      await DB.updateRideStatus(reqId, 'completed');
      document.getElementById('activeRideSection').style.display = 'none';
      driverActiveMap = null;
      hasFittedDriverBounds = false;
      lastRenderedReqSignature = '';
      if (isOnline) {
        document.getElementById('rideRequestsSection').style.display = 'block';
        await pollRequests(true);
      }
      await loadDriverRides();
      App.toast('Ride completed! Great job.', 'success');
    } catch (e) {
      App.toast(e.message || 'Failed to update ride status.', 'error');
    }
  };
};

function showDriverTab(name, btn) {
  ['drive', 'trips', 'profile'].forEach(t => {
    const el = document.getElementById('dtab-' + t);
    if (el) el.style.display = t === name ? 'block' : 'none';
  });
  document.querySelectorAll('.sb-item').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

// ============================================================================
// ADMIN PANEL (WITH MEMBER REMOVAL)
// ============================================================================
Pages['admin'] = function(user) {
  return `
    ${renderNav(user)}
    <div class="dash-layout">
      <aside class="sidebar">
        <div class="sb-nav">
          <button class="sb-item active" onclick="showAdminTab('approvals', this)">⏳ Approvals <span class="badge" id="pendingBadge">0</span></button>
          <button class="sb-item" onclick="showAdminTab('users', this)">👥 Members</button>
          <button class="sb-item" onclick="showAdminTab('rides', this)">🚕 All Rides</button>
        </div>
      </aside>
      <main class="dash-main">
        <div class="admin-stats">
          <div class="astat"><div class="astat-num" id="statPending">—</div><div class="astat-lbl">Pending Approvals</div></div>
          <div class="astat"><div class="astat-num" id="statActive">—</div><div class="astat-lbl">Active Subscribers</div></div>
          <div class="astat"><div class="astat-num" id="statDrivers">—</div><div class="astat-lbl">Active Drivers</div></div>
          <div class="astat"><div class="astat-num" id="statRides">—</div><div class="astat-lbl">Total Rides</div></div>
        </div>

        <div id="atab-approvals">
          <h2>Pending Payment Approvals</h2>
          <div id="approvalsList"><p class="empty-msg">Loading pending approvals...</p></div>
        </div>

        <div id="atab-users" style="display:none">
          <h2>All Registered Members</h2>
          <div class="table-wrap" id="adminUsersTable"><p class="empty-msg">Loading members...</p></div>
        </div>

        <div id="atab-rides" style="display:none">
          <h2>All Ride Requests</h2>
          <div id="adminRidesList"><p class="empty-msg">Loading rides...</p></div>
        </div>

        <!-- Payment Proof Attachment Preview Modal -->
        <div id="proofViewerModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.72);z-index:10000;align-items:center;justify-content:center;padding:1rem;">
          <div style="background:#fff;border-radius:16px;max-width:620px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 48px rgba(0,0,0,0.28);">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:1rem 1.25rem;border-bottom:1px solid var(--border);">
              <div>
                <h3 id="pvTitle" style="margin:0;font-size:1.05rem;">Payment Receipt</h3>
                <div id="pvSubtitle" style="font-size:0.8rem;color:var(--muted);"></div>
              </div>
              <button type="button" onclick="closeProofViewer()" style="background:none;border:none;font-size:1.4rem;cursor:pointer;color:var(--muted);">✕</button>
            </div>
            <div id="pvBody" style="padding:1.25rem;overflow:auto;text-align:center;background:#f8fafc;flex:1;">
              <p class="empty-msg">Loading attachment...</p>
            </div>
          </div>
        </div>
      </main>
    </div>`;
};

Pages['admin_init'] = async function() {
  async function loadAdminData() {
    try {
      const data = await DB.getAdminDashboard();
      const pending = data.pending || [];
      const users = data.users || [];
      const rides = data.rides || [];

      const activeUsers = users.filter(u => u.subscriptionStatus === 'active');
      const drivers = activeUsers.filter(u => u.role === 'driver');

      document.getElementById('pendingBadge').textContent = pending.length;
      document.getElementById('statPending').textContent = pending.length;
      document.getElementById('statActive').textContent = activeUsers.length;
      document.getElementById('statDrivers').textContent = drivers.length;
      document.getElementById('statRides').textContent = rides.length;

      const appList = document.getElementById('approvalsList');
      appList.innerHTML = pending.length ? pending.map(p => `
        <div class="approval-card" id="app-${p.id}">
          <div class="ac-header">
            <div>
              <div class="ac-name">${p.name} <span class="role-badge role-${p.role}">${p.role}</span></div>
              <div class="ac-meta">${p.phone} · ${p.town || ''} · Submitted ${App.formatDate(p.submittedAt)}</div>
            </div>
            <div class="ac-amount">PGK ${p.amount}<span class="ac-plan">${p.plan}</span></div>
          </div>
          <div class="ac-ref" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
            <span>Reference Code: <strong>${p.refCode}</strong></span>
            ${p.hasProof
              ? `<button type="button" class="btn btn-sm btn-outline" style="border-color:var(--teal);color:var(--teal-dark);font-weight:700;" onclick="viewPaymentProof('${p.id}', '${p.name.replace(/'/g, "\\'")}', '${p.refCode}')">📎 View Receipt Attachment</button>`
              : `<span style="font-size:0.78rem;color:var(--coral);font-weight:600;">⚠️ No receipt attached</span>`}
          </div>
          <div class="ac-actions">
            <button class="btn btn-primary" onclick="approvePayment('${p.id}')">✓ Approve &amp; Activate</button>
            <button class="btn btn-outline" style="color:var(--coral);border-color:var(--coral)" onclick="rejectPayment('${p.id}')">✕ Reject</button>
          </div>
        </div>`).join('') : '<p class="empty-msg">All caught up! No pending payment approvals.</p>';

      document.getElementById('adminUsersTable').innerHTML = `
        <table class="data-table">
          <thead><tr><th>Name</th><th>Role</th><th>Town</th><th>Phone</th><th>Status</th><th>Expires</th><th>Action</th></tr></thead>
          <tbody>
            ${users.map(u => `
              <tr id="member-row-${u.id}">
                <td><strong>${u.name}</strong></td>
                <td><span class="role-badge role-${u.role}">${u.role}</span></td>
                <td>${u.town || '—'}</td>
                <td>${u.phone}</td>
                <td><span class="status-pill status-${u.subscriptionStatus}">${u.subscriptionStatus}</span></td>
                <td>${App.formatDate(u.subscriptionExpiry)}</td>
                <td>
                  <button type="button" class="btn btn-sm btn-outline" style="color:var(--coral);border-color:var(--coral);padding:4px 10px;" onclick="removeMember('${u.id}', '${u.name.replace(/'/g, "\\'")}', this)">Remove</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>`;

      document.getElementById('adminRidesList').innerHTML = rides.length
        ? rides.map(r => renderRideItem(r)).join('')
        : '<p class="empty-msg">No rides yet.</p>';
    } catch (err) {
      App.toast(err.message || 'Failed to load admin data.', 'error');
    }
  }

  window.reloadAdminDashboard = loadAdminData;
  await loadAdminData();
};

function showAdminTab(name, btn) {
  ['approvals', 'users', 'rides'].forEach(t => {
    const el = document.getElementById('atab-' + t);
    if (el) el.style.display = t === name ? 'block' : 'none';
  });
  document.querySelectorAll('.sb-item').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

async function approvePayment(payId) {
  try {
    await DB.reviewPayment(payId, 'approved');
    App.toast('Subscription approved & activated!', 'success');
    if (window.reloadAdminDashboard) await window.reloadAdminDashboard();
  } catch (err) {
    App.toast(err.message || 'Approval failed.', 'error');
  }
}

async function viewPaymentProof(payId, userName, refCode) {
  const modal = document.getElementById('proofViewerModal');
  const titleEl = document.getElementById('pvTitle');
  const subEl = document.getElementById('pvSubtitle');
  const bodyEl = document.getElementById('pvBody');
  if (!modal) return;

  titleEl.textContent = `Receipt — ${userName}`;
  subEl.textContent = `Reference: ${refCode}`;
  bodyEl.innerHTML = '<p class="empty-msg">Loading uploaded attachment...</p>';
  modal.style.display = 'flex';

  try {
    const res = await DB.getPaymentProof(payId);
    if (res.proofMimeType === 'application/pdf') {
      bodyEl.innerHTML = `<iframe src="${res.proofData}" style="width:100%;height:65vh;border:none;border-radius:8px;"></iframe>`;
    } else {
      bodyEl.innerHTML = `<img src="${res.proofData}" alt="Payment Receipt" style="max-width:100%;max-height:68vh;border-radius:10px;box-shadow:0 4px 14px rgba(0,0,0,0.12);" />`;
    }
  } catch (err) {
    bodyEl.innerHTML = `<div class="alert alert-error">${err.message || 'Could not load attachment.'}</div>`;
  }
}

function closeProofViewer() {
  const modal = document.getElementById('proofViewerModal');
  if (modal) modal.style.display = 'none';
}

async function rejectPayment(payId) {
  try {
    await DB.reviewPayment(payId, 'rejected', 'Payment proof rejected by admin');
    App.toast('Payment rejected.', 'error');
    if (window.reloadAdminDashboard) await window.reloadAdminDashboard();
  } catch (err) {
    App.toast(err.message || 'Rejection failed.', 'error');
  }
}

async function removeMember(userId, name, btn) {
  if (!btn.dataset.confirming) {
    btn.dataset.confirming = '1';
    btn.textContent = 'Confirm?';
    btn.style.background = '#fee2e2';
    setTimeout(() => {
      if (btn && document.body.contains(btn)) {
        delete btn.dataset.confirming;
        btn.textContent = 'Remove';
        btn.style.background = '';
      }
    }, 4000);
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Removing...';

  try {
    await DB.deleteUser(userId);
    App.toast(`${name} has been removed.`, 'success');
    if (window.reloadAdminDashboard) await window.reloadAdminDashboard();
  } catch (err) {
    delete btn.dataset.confirming;
    btn.disabled = false;
    btn.textContent = 'Remove';
    btn.style.background = '';
    App.toast(err.message || 'Could not remove member.', 'error');
  }
}
