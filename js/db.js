// BukaRide - Local Database (localStorage-based, replace with real backend)
const DB = {
  _key: 'bukaride_db',

  _defaults() {
    return {
      users: [
        {
          id: 'admin_001', role: 'admin', name: 'BukaRide Admin',
          email: 'admin@bukaride.pg', password: 'admin123',
          createdAt: new Date().toISOString()
        }
      ],
      sessions: {},
      payments: [
        {
          id: 'pay_001', userId: 'demo_pass', refCode: 'BKR-P-0041',
          plan: 'monthly', amount: 5, role: 'passenger',
          status: 'pending', submittedAt: new Date(Date.now() - 3600000).toISOString(),
          proofFilename: 'proof_transfer.jpg', name: 'John Toropo', phone: '+675 7234 0041', town: 'Buka Town'
        },
        {
          id: 'pay_002', userId: 'demo_driv', refCode: 'BKR-D-0012',
          plan: 'annual', amount: 150, role: 'driver',
          status: 'pending', submittedAt: new Date(Date.now() - 7200000).toISOString(),
          proofFilename: 'bsp_transfer.png', name: 'Anna Kupuna', phone: '+675 7345 0012', town: 'Arawa Town',
          vehicle: 'PNG 1234'
        },
        {
          id: 'pay_003', userId: 'demo_pass2', refCode: 'BKR-P-0042',
          plan: 'monthly', amount: 5, role: 'passenger',
          status: 'pending', submittedAt: new Date(Date.now() - 1800000).toISOString(),
          proofFilename: 'screenshot.png', name: 'Sarah Bana', phone: '+675 7456 0042', town: 'Buka Town'
        }
      ],
      rides: [
        { id: 'ride_001', passengerId: 'usr_mt', driverId: 'usr_pk', from: 'Buka Town Centre', to: 'Buka General Hospital', status: 'completed', date: new Date(Date.now() - 86400000).toISOString() },
        { id: 'ride_002', passengerId: 'usr_mt', driverId: 'usr_rn', from: 'Market Street', to: 'Kokopau Wharf', status: 'completed', date: new Date(Date.now() - 172800000).toISOString() }
      ],
      stats: { totalRides: 284, totalRevenue: 2145, bukaTown: 38, arawatown: 27 }
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(this._key);
      if (!raw) { const d = this._defaults(); localStorage.setItem(this._key, JSON.stringify(d)); return d; }
      return JSON.parse(raw);
    } catch { return this._defaults(); }
  },

  save(data) {
    localStorage.setItem(this._key, JSON.stringify(data));
  },

  getUsers() { return this.load().users; },
  getPayments() { return this.load().payments; },
  getRides() { return this.load().rides; },
  getStats() { return this.load().stats; },

  getUserByEmail(email) {
    return this.getUsers().find(u => u.email === email);
  },

  getUserById(id) {
    return this.getUsers().find(u => u.id === id);
  },

  createUser(data) {
    const db = this.load();
    const user = { ...data, id: 'usr_' + Date.now(), createdAt: new Date().toISOString() };
    db.users.push(user);
    this.save(db);
    return user;
  },

  createPayment(data) {
    const db = this.load();
    const pay = { ...data, id: 'pay_' + Date.now(), submittedAt: new Date().toISOString() };
    db.payments.push(pay);
    this.save(db);
    return pay;
  },

  updatePaymentStatus(payId, status) {
    const db = this.load();
    const idx = db.payments.findIndex(p => p.id === payId);
    if (idx !== -1) { db.payments[idx].status = status; db.payments[idx].reviewedAt = new Date().toISOString(); }
    this.save(db);
  },

  activateUser(userId, plan, role) {
    const db = this.load();
    const idx = db.users.findIndex(u => u.id === userId);
    const now = new Date();
    const expiry = new Date(now);
    if (plan === 'monthly') expiry.setMonth(expiry.getMonth() + 1);
    else expiry.setFullYear(expiry.getFullYear() + 1);
    if (idx !== -1) {
      db.users[idx].subscriptionStatus = 'active';
      db.users[idx].subscriptionPlan = plan;
      db.users[idx].subscriptionExpiry = expiry.toISOString();
    }
    this.save(db);
  },

  setSession(userId) {
    const db = this.load();
    const token = 'tok_' + Math.random().toString(36).slice(2);
    db.sessions[token] = { userId, createdAt: new Date().toISOString() };
    this.save(db);
    localStorage.setItem('bukaride_session', token);
    return token;
  },

  getSession() {
    const token = localStorage.getItem('bukaride_session');
    if (!token) return null;
    const db = this.load();
    const session = db.sessions[token];
    if (!session) return null;
    return this.getUserById(session.userId);
  },

  clearSession() {
    const token = localStorage.getItem('bukaride_session');
    if (token) {
      const db = this.load();
      delete db.sessions[token];
      this.save(db);
    }
    localStorage.removeItem('bukaride_session');
  },

  getPendingPayments() {
    return this.getPayments().filter(p => p.status === 'pending');
  },

  getActiveUsers() {
    return this.getUsers().filter(u => u.subscriptionStatus === 'active');
  },

  getUserRides(userId) {
    const rides = this.getRides();
    const user = this.getUserById(userId);
    if (!user) return [];
    if (user.role === 'passenger') return rides.filter(r => r.passengerId === userId);
    if (user.role === 'driver') return rides.filter(r => r.driverId === userId);
    return rides;
  },

  getOnlineDrivers() {
    const db = this.load();
    return (db.onlineDrivers || []);
  },

  setDriverOnline(driverId, online) {
    const db = this.load();
    if (!db.onlineDrivers) db.onlineDrivers = [];
    if (online && !db.onlineDrivers.includes(driverId)) db.onlineDrivers.push(driverId);
    if (!online) db.onlineDrivers = db.onlineDrivers.filter(id => id !== driverId);
    this.save(db);
  },

  createRideRequest(data) {
    const db = this.load();
    if (!db.rideRequests) db.rideRequests = [];
    const req = { ...data, id: 'req_' + Date.now(), status: 'pending', createdAt: new Date().toISOString() };
    db.rideRequests.push(req);
    this.save(db);
    return req;
  },

  getRideRequests() {
    const db = this.load();
    return db.rideRequests || [];
  },

  updateRideRequest(reqId, update) {
    const db = this.load();
    if (!db.rideRequests) db.rideRequests = [];
    const idx = db.rideRequests.findIndex(r => r.id === reqId);
    if (idx !== -1) Object.assign(db.rideRequests[idx], update);
    this.save(db);
  }
};

window.DB = DB;

