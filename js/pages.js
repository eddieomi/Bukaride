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
// ... existing code ...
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
              Cancel Ride Request
            </button>
          </div>

          <div class="section-heading">Recent rides</div>
          <div class="rides-list" id="recentRidesList"><p class="empty-state">Loading rides...</p></div>
        </div>

        <!-- HISTORY TAB -->
// ... existing code ...
Pages['passenger-dashboard_init'] = async function() {
  let passengerMap = null;
  let driverMarkersLayer = null;
  let activeTripId = null;
  let pollInterval = null;

  function getMarkerCoords(item, fallbackTown, index = 0) {
    if (item && item.lat && item.lng) {
      return [parseFloat(item.lat), parseFloat(item.lng)];
    }
    if (item && item.driverLat && item.driverLng) {
      return [parseFloat(item.driverLat), parseFloat(item.driverLng)];
    }
    const base = TOWN_COORDS[fallbackTown] || TOWN_COORDS['Buka Town'];
    // Slight deterministic offset if driver hasn't shared browser GPS yet
    const angle = (index + 1) * 1.3;
    return [base[0] + Math.sin(angle) * 0.004, base[1] + Math.cos(angle) * 0.004];
  }

  async function renderLiveMap(town, activeRide, onlineDrivers) {
    const L = await ensureLeafletLoaded();
    const mapEl = document.getElementById('passengerLiveMap');
    if (!mapEl) return;

    const center = TOWN_COORDS[town] || TOWN_COORDS['Buka Town'];

    if (!passengerMap) {
      passengerMap = L.map('passengerLiveMap').setView(center, 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(passengerMap);
      driverMarkersLayer = L.layerGroup().addTo(passengerMap);
    }

    setTimeout(() => passengerMap && passengerMap.invalidateSize(), 150);
    driverMarkersLayer.clearLayers();

    // Passenger pickup pin
    const passengerIcon = L.divIcon({
      html: '<div style="font-size:22px;line-height:1;">📍</div>',
      className: 'bkr-map-pin',
      iconSize: [26, 26],
      iconAnchor: [13, 24]
    });
    L.marker(center, { icon: passengerIcon })
      .addTo(driverMarkersLayer)
      .bindPopup(`<strong>Pickup:</strong> ${activeRide.from}`);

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
      passengerMap.setView(coords, 15);
    } else {
      // Ride is 'requested': show ALL available online drivers nearby
      const bounds = [center];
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
        passengerMap.setView(center, 15);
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
          if (cancelBtn) cancelBtn.style.display = 'none';
        } else {
          document.getElementById('trackerHeaderTitle').textContent = '📡 Finding a Driver...';
          document.getElementById('trackerStatusBadge').style.background = 'var(--amber-light)';
          document.getElementById('trackerStatusBadge').style.color = 'var(--amber-dark)';
          document.getElementById('trackerSubtitle').textContent =
            drivers.length > 0
              ? `Showing ${drivers.length} available driver${drivers.length > 1 ? 's' : ''} nearby. Waiting for acceptance...`
              : 'Waiting for a driver to come online and accept...';
          driverCard.style.display = 'none';
          if (cancelBtn) cancelBtn.style.display = 'block';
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
  window.doRequestRide = async function() {
    const from = document.getElementById('rideFrom').value.trim();
    const to = document.getElementById('rideTo').value.trim();
    if (!from || !to) { App.toast('Please enter pickup and destination.', 'error'); return; }
    const btn = document.getElementById('reqRideBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Requesting...'; }
    try {
      await DB.createRideRequest({ from, to, town: document.getElementById('rideTown').value });
      App.toast('Ride requested! Showing available drivers...', 'success');
      document.getElementById('rideTo').value = '';
      await loadPassengerData(); // Immediately switch from Request Form to the Live Driver Map
    } catch (e) {
      App.toast(e.message || 'Could not request ride.', 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🚕 Request Ride'; }
    }
  };

  window.showDashTab = function(tab, el) {
// ... existing code ...
Pages['driver-dashboard_init'] = async function() {
  let isOnline = Boolean(App.currentUser && App.currentUser.isOnline);
  let gpsWatchId = null;
  updateToggleUI(isOnline);

  function startDriverGpsTracking() {
    if (!navigator.geolocation || gpsWatchId !== null) return;
    gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        DB.updateDriverLocation(pos.coords.latitude, pos.coords.longitude).catch(() => {});
      },
      () => {
        // Fallback to driver's registered town coordinates if browser GPS permission is blocked
        const fallback = TOWN_COORDS[App.currentUser.town] || TOWN_COORDS['Buka Town'];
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
// ... existing code ...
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
// ... existing code ...
