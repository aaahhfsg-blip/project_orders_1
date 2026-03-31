const express    = require('express');
const cors       = require('cors');
const bodyParser = require('body-parser');
const mongoose   = require('mongoose');
require('dotenv').config();

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(bodyParser.json());

/* ════════════════════════════════════════════════════════
   MONGOOSE SCHEMAS & MODELS
════════════════════════════════════════════════════════ */
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ['MANAGER','EMPLOYEE','DRIVER'], required: true },
  name:     { type: String, required: true },
  phone:    { type: String, default: '' },
}, { timestamps: true });

userSchema.set('toJSON', {
  virtuals: true,
  transform: (_, obj) => { obj.id = obj._id.toString(); return obj; },
});

const orderSchema = new mongoose.Schema({
  customerName: String,
  phone:        String,
  address:      String,
  city:         String,
  amount:       Number,
  status:       { type: String, enum: ['PENDING','ASSIGNED','IN_PROGRESS','DELIVERED','CANCELLED'], default: 'PENDING' },
  driverId:     mongoose.Schema.Types.Mixed,
  employeeId:   mongoose.Schema.Types.Mixed,
  assignedAt:   Date,
}, { timestamps: true });

orderSchema.set('toJSON', {
  virtuals: true,
  transform: (_, obj) => { obj.id = obj._id.toString(); return obj; },
});

const notificationSchema = new mongoose.Schema({
  userId:    mongoose.Schema.Types.Mixed,
  title:     String,
  titleAr:   String,
  message:   String,
  messageAr: String,
  readBy:    [{ type: String }],
}, { timestamps: true });

notificationSchema.set('toJSON', {
  virtuals: true,
  transform: (_, obj) => { obj.id = obj._id.toString(); obj.createdAt = obj.createdAt || obj.createdAt; return obj; },
});

const User         = mongoose.model('User',         userSchema);
const Order        = mongoose.model('Order',        orderSchema);
const Notification = mongoose.model('Notification', notificationSchema);

/* ════════════════════════════════════════════════════════
   IN-MEMORY FALLBACK  (used when MONGODB_URI is not set)
════════════════════════════════════════════════════════ */
const MEM = {
  users: [
    { id: '1', username: 'admin',    password: 'password', role: 'MANAGER',  name: 'Executive Admin', phone: '' },
    { id: '2', username: 'employee', password: 'password', role: 'EMPLOYEE', name: 'John Employee',   phone: '' },
    { id: '3', username: 'driver',   password: 'password', role: 'DRIVER',   name: 'Mark Driver',     phone: '0501112223' },
    { id: '4', username: 'driver2',  password: 'password', role: 'DRIVER',   name: 'Sarah Driver',    phone: '0504445556' },
  ],
  orders: [
    { id: 'ORD-1001', customerName: 'Ahmad Al-Harbi', phone: '0501234567', address: 'King Saud St', city: 'Riyadh', amount: 450, status: 'PENDING', driverId: null, employeeId: '2', assignedAt: null, createdAt: new Date().toISOString() },
  ],
  notifications: [
    { id: '1', userId: 'ALL', title: 'System Online', titleAr: 'النظام يعمل', message: 'SDMS is active and ready.', messageAr: 'SDMS جاهز للاستخدام.', readBy: [], createdAt: new Date().toISOString() },
  ],
  _noteId: 10,
};

/* ════════════════════════════════════════════════════════
   UNIFIED STORAGE LAYER
   Same interface works for both MongoDB and in-memory
════════════════════════════════════════════════════════ */
let isMongo = false;

const db = {
  /* ── Users ── */
  async getUser(query) {
    if (isMongo) {
      const u = await User.findOne(query).lean();
      return u ? { ...u, id: u._id.toString() } : null;
    }
    return MEM.users.find(u => Object.keys(query).every(k => u[k] === query[k])) || null;
  },

  async getUsers(query = {}) {
    if (isMongo) {
      const list = await User.find(query).lean();
      return list.map(u => ({ ...u, id: u._id.toString() }));
    }
    const keys = Object.keys(query);
    return keys.length ? MEM.users.filter(u => keys.every(k => u[k] === query[k])) : MEM.users;
  },

  async createUser(data) {
    if (isMongo) {
      const u = await User.create(data);
      return { ...u.toObject(), id: u._id.toString() };
    }
    const u = { id: String(Date.now()), ...data };
    MEM.users.push(u);
    return u;
  },

  /* ── Orders ── */
  async getOrders() {
    if (isMongo) {
      const list = await Order.find().sort({ createdAt: -1 }).lean();
      return list.map(o => ({ ...o, id: o._id.toString() }));
    }
    return MEM.orders;
  },

  async getOrderById(id) {
    if (isMongo) {
      try {
        const o = await Order.findById(id).lean();
        return o ? { ...o, id: o._id.toString() } : null;
      } catch { return null; }
    }
    return MEM.orders.find(o => o.id === id) || null;
  },

  async createOrder(data) {
    if (isMongo) {
      const o = await Order.create(data);
      return { ...o.toObject(), id: o._id.toString() };
    }
    const o = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'PENDING',
      driverId: null,
      assignedAt: null,
      createdAt: new Date().toISOString(),
      ...data,
    };
    MEM.orders.push(o);
    return o;
  },

  async updateOrder(id, updates) {
    if (isMongo) {
      try {
        const o = await Order.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
        return o ? { ...o, id: o._id.toString() } : null;
      } catch { return null; }
    }
    const o = MEM.orders.find(o => o.id === id);
    if (o) Object.assign(o, updates);
    return o;
  },

  /* ── Drivers ── */
  async getDrivers() {
    const driverUsers = await this.getUsers({ role: 'DRIVER' });
    const orders = await this.getOrders();
    return driverUsers.map(d => {
      const dOrders = orders.filter(o => String(o.driverId) === String(d.id));
      return { ...d, ordersCount: dOrders.length, totalAmount: dOrders.reduce((s, o) => s + (Number(o.amount) || 0), 0) };
    });
  },

  /* ── Notifications ── */
  async getNotifications(userId, role) {
    const uid = String(userId);
    if (isMongo) {
      const notes = await Notification.find({
        $or: [{ userId: 'ALL' }, { userId: role }, { userId: uid }]
      }).sort({ createdAt: -1 }).lean();
      return notes.map(n => ({ ...n, id: n._id.toString(), createdAt: n.createdAt || n.updatedAt }));
    }
    return MEM.notifications
      .filter(n => n.userId === 'ALL' || n.userId === role || String(n.userId) === uid)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async addNotification(userId, title, titleAr, message, messageAr) {
    if (isMongo) {
      await Notification.create({ userId: String(userId), title, titleAr, message, messageAr, readBy: [] });
    } else {
      MEM.notifications.push({
        id: String(++MEM._noteId),
        userId: String(userId), title, titleAr, message, messageAr,
        readBy: [], createdAt: new Date().toISOString(),
      });
    }
  },

  async markRead(noteId, userId) {
    const uid = String(userId);
    if (isMongo) {
      try { await Notification.updateOne({ _id: noteId }, { $addToSet: { readBy: uid } }); }
      catch { /* invalid id, ignore */ }
    } else {
      const n = MEM.notifications.find(n => n.id === noteId);
      if (n && !n.readBy.includes(uid)) n.readBy.push(uid);
    }
  },
};

/* ════════════════════════════════════════════════════════
   SEED DEFAULT USERS (MongoDB only, runs once)
════════════════════════════════════════════════════════ */
async function seedDB() {
  const count = await User.countDocuments();
  if (count > 0) return; // already seeded
  await User.insertMany([
    { username: 'admin',    password: 'password', role: 'MANAGER',  name: 'Executive Admin' },
    { username: 'employee', password: 'password', role: 'EMPLOYEE', name: 'John Employee' },
    { username: 'driver',   password: 'password', role: 'DRIVER',   name: 'Mark Driver',  phone: '0501112223' },
    { username: 'driver2',  password: 'password', role: 'DRIVER',   name: 'Sarah Driver', phone: '0504445556' },
  ]);
  await Notification.create({
    userId: 'ALL',
    title: 'System Online', titleAr: 'النظام يعمل',
    message: 'SDMS is now active and ready.', messageAr: 'نظام SDMS جاهز للاستخدام.',
    readBy: [],
  });
  console.log('✅ Database seeded with default users');
}

/* ════════════════════════════════════════════════════════
   DRIVER TIMEOUT TIMERS  (in-memory — process level)
   5 min = 300,000 ms
════════════════════════════════════════════════════════ */
const TIMEOUT_MS  = 5 * 60 * 1000;
const orderTimers = {};

async function startDriverTimer(orderId, driverId) {
  if (orderTimers[orderId]) clearTimeout(orderTimers[orderId]);

  orderTimers[orderId] = setTimeout(async () => {
    const order = await db.getOrderById(orderId);
    if (order && order.status === 'ASSIGNED') {
      const driver = await db.getUser({ _id: driverId }).catch(() => null)
                  || MEM.users.find(u => String(u.id) === String(driverId));
      const name = driver?.name || `Driver #${driverId}`;
      await db.addNotification('MANAGER', '⏰ Driver Timeout', '⏰ تجاوز السائق المهلة',
        `Driver "${name}" did not accept order ${orderId} within 5 minutes.`,
        `السائق "${name}" لم يقبل الطلب ${orderId} خلال 5 دقائق.`);
      await db.addNotification('EMPLOYEE', '⏰ Driver Timeout', '⏰ تجاوز السائق المهلة',
        `Driver "${name}" did not accept order ${orderId} in time.`,
        `السائق "${name}" لم يقبل الطلب ${orderId} في الوقت المحدد.`);
    }
    delete orderTimers[orderId];
  }, TIMEOUT_MS);
}

function cancelDriverTimer(orderId) {
  if (orderTimers[orderId]) { clearTimeout(orderTimers[orderId]); delete orderTimers[orderId]; }
}

/* ════════════════════════════════════════════════════════
   ROUTES
════════════════════════════════════════════════════════ */

/* ── Auth ── */
app.post('/api/login', async (req, res) => {
  try {
    const { username, password, role } = req.body;
    const user = await db.getUser({ username, password, role });
    if (user) return res.json({ success: true, user });
    res.status(401).json({ success: false, message: 'Invalid credentials. Please check username, password and role.' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

/* ── Users ── */
app.get('/api/users', async (req, res) => {
  try { res.json(await db.getUsers()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/users', async (req, res) => {
  try {
    const newUser = await db.createUser({ password: 'password', ...req.body });
    await db.addNotification('MANAGER',
      'New User Added', 'تمت إضافة مستخدم جديد',
      `${newUser.role} "${newUser.name}" has been added to the system.`,
      `تمت إضافة "${newUser.name}" للنظام بدور ${newUser.role === 'DRIVER' ? 'سائق' : 'موظف'}.`
    );
    res.json({ success: true, user: newUser });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

/* ── Orders ── */
app.get('/api/orders', async (req, res) => {
  try { res.json(await db.getOrders()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/orders', async (req, res) => {
  try {
    const order = await db.createOrder(req.body);
    await db.addNotification('MANAGER',
      'New Order Created', 'تم إنشاء طلب جديد',
      `Order ${order.id} for "${order.customerName}" awaits assignment.`,
      `الطلب ${order.id} للعميل "${order.customerName}" ينتظر التعيين.`
    );
    res.json({ success: true, order });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

app.put('/api/orders/:id/status', async (req, res) => {
  try {
    const { status, driverId } = req.body;
    const updates = {};
    if (status)             updates.status     = status;
    if (driverId !== undefined) updates.driverId = driverId;

    const order = await db.updateOrder(req.params.id, updates);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    const assignedDriverId = driverId ?? order.driverId;

    if (status === 'ASSIGNED') {
      updates.assignedAt = new Date().toISOString();
      await db.updateOrder(req.params.id, { assignedAt: updates.assignedAt });

      await db.addNotification(String(assignedDriverId),
        'New Delivery Assigned', 'تم تعيين توصيل جديد',
        `Order ${order.id} for "${order.customerName}" was assigned to you. Accept within 5 minutes.`,
        `الطلب ${order.id} للعميل "${order.customerName}" تم تعيينه لك. يرجى القبول خلال 5 دقائق.`
      );
      await db.addNotification('MANAGER',
        'Driver Dispatched', 'تم إرسال السائق',
        `Order ${order.id} was dispatched to driver #${assignedDriverId}.`,
        `تم إرسال الطلب ${order.id} إلى السائق رقم ${assignedDriverId}.`
      );
      startDriverTimer(order.id, assignedDriverId);

    } else if (status === 'IN_PROGRESS') {
      cancelDriverTimer(order.id);
      await db.addNotification('MANAGER',
        '✅ Order Accepted by Driver', '✅ السائق قبل الطلب',
        `Driver accepted order ${order.id} and is on the way.`,
        `السائق قبل الطلب ${order.id} وهو في الطريق.`
      );
      await db.addNotification('EMPLOYEE',
        '✅ Order In Progress', '✅ الطلب قيد التنفيذ',
        `Order ${order.id} is now being delivered.`,
        `الطلب ${order.id} جاري توصيله الآن.`
      );

    } else if (status === 'DELIVERED') {
      cancelDriverTimer(order.id);
      await db.addNotification('MANAGER',
        '📦 Delivery Completed', '📦 تم اكتمال التوصيل',
        `Order ${order.id} for "${order.customerName}" delivered successfully.`,
        `تم توصيل الطلب ${order.id} للعميل "${order.customerName}" بنجاح.`
      );
      await db.addNotification('EMPLOYEE',
        '📦 Order Delivered', '📦 تم توصيل الطلب',
        `Order ${order.id} has been fulfilled.`,
        `تم إتمام الطلب ${order.id} بنجاح.`
      );

    } else if (status === 'CANCELLED') {
      cancelDriverTimer(order.id);
      await db.addNotification('MANAGER',
        '❌ Order Cancelled', '❌ تم إلغاء الطلب',
        `Order ${order.id} was cancelled.`,
        `تم إلغاء الطلب ${order.id}.`
      );
    }

    res.json({ success: true, order });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

/* ── Drivers ── */
app.get('/api/drivers', async (req, res) => {
  try { res.json(await db.getDrivers()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

/* ── Notifications ── */
app.get('/api/notifications', async (req, res) => {
  try {
    const { userId, role } = req.query;
    if (!userId && !role) {
      // Return all (fallback)
      if (isMongo) {
        const n = await Notification.find().sort({ createdAt: -1 }).lean();
        return res.json(n.map(x => ({ ...x, id: x._id.toString() })));
      }
      return res.json([...MEM.notifications].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)));
    }
    res.json(await db.getNotifications(userId, role));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/notifications/read', async (req, res) => {
  try {
    const { id, userId } = req.body;
    await db.markRead(id, userId);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

/* ════════════════════════════════════════════════════════
   STARTUP
════════════════════════════════════════════════════════ */
async function start() {
  console.log('\n──────────────────────────────────────────────────');
  if (process.env.MONGODB_URI) {
    try {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
      isMongo = true;
      console.log('✅ Connected to MongoDB Atlas');
      await seedDB();
    } catch (err) {
      console.warn('⚠️  MongoDB connection failed, falling back to in-memory storage');
      console.warn('   Error:', err.message);
      isMongo = false;
    }
  } else {
    console.log('ℹ️  No MONGODB_URI set — using in-memory storage (data resets on restart)');
  }

  const server = app.listen(PORT, () => {
    console.log(`✅ SDMS Backend running on port ${PORT} [${isMongo ? 'MongoDB' : 'In-Memory'}]`);
    console.log('──────────────────────────────────────────────────\n');
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      const alt = Number(PORT) + 1;
      console.warn(`⚠️  Port ${PORT} busy → trying port ${alt}`);
      app.listen(alt, () => {
        console.log(`✅ SDMS Backend running on port ${alt}`);
        console.log('──────────────────────────────────────────────────\n');
      });
    } else throw err;
  });
}

start();
