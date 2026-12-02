// BukaRide - Router & Utilities
const App = {
  currentUser: null,

  init() {
    this.currentUser = DB.getSession();
    this.route();
    this.bindGlobalEvents();
  },

  route() {
    const user = this.currentUser;
    if (user) {
      if (user.role === 'admin') return this.render('admin');
      if (user.role === 'passenger') {
        if (user.subscriptionStatus !== 'active') return this.render('pending-approval');
        return this.render('passenger-dashboard');
      }
      if (user.role === 'driver') {
        if (user.subscriptionStatus !== 'active') return this.render('pending-approval');
        return this.render('driver-dashboard');
      }
    }
    this.render('home');
  },

  render(page) {
    const app = document.getElementById('app');
    if (!app) return;
    const renderer = Pages[page];
    if (!renderer) { app.innerHTML = Pages['home'](); return; }
    app.innerHTML = renderer(this.currentUser);
    if (typeof Pages[page + '_init'] === 'function') Pages[page + '_init']();
    window.scrollTo(0, 0);
  },

  navigate(page, data) {
    window.App._navData = data || {};
    this.render(page);
  },

  login(email, password) {
    const user = DB.getUserByEmail(email);
    if (!user || user.password !== password) return { ok: false, error: 'Invalid email or password.' };
    DB.setSession(user.id);
    this.currentUser = user;
    this.route();
    return { ok: true };
  },

  logout() {
    DB.clearSession();
    this.currentUser = null;
    this.render('home');
  },

  bindGlobalEvents() {
    document.addEventListener('click', e => {
      const nav = e.target.closest('[data-nav]');
      if (nav) { e.preventDefault(); App.navigate(nav.dataset.nav); }
      const logout = e.target.closest('[data-logout]');
      if (logout) { e.preventDefault(); App.logout(); }
    });
  },

  genRef(role) {
    const prefix = role === 'driver' ? 'BKR-D' : 'BKR-P';
    return prefix + '-' + String(Math.floor(1000 + Math.random() * 9000));
  },

  formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  formatTime(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' });
  },

  daysUntil(iso) {
    if (!iso) return 0;
    const diff = new Date(iso) - new Date();
    return Math.max(0, Math.ceil(diff / 86400000));
  },

  toast(msg, type) {
    type = type || 'success';
    const existing = document.getElementById('toast');
    if (existing) existing.remove();
    const t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast toast-' + type;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function(){ t.classList.add('show'); }, 10);
    setTimeout(function(){ t.classList.remove('show'); setTimeout(function(){ if(t.parentNode) t.remove(); }, 300); }, 3200);
  }
};

window.App = App;

