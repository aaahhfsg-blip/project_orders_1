import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, FileText, Truck, Users, Bell, BarChart3, Settings,
  LogOut, Plus, MapPin, Moon, Sun, User, Lock, X, Menu
} from 'lucide-react';
import './index.css';

const T = {
  en: {
    brand: 'Smart Delivery',
    roles: { manager: 'Manager', employee: 'Employee', driver: 'Driver' },
    nav: { dashboard: 'Dashboard', orders: 'Orders', drivers: 'Drivers Fleet', employees: 'Employees', notifications: 'Notifications', reports: 'Reports', settings: 'Settings', logout: 'Logout' },
    login: { title: 'Smart Portal', subtitle: 'Enterprise Logistics Command & Control', btn: 'Authorize & Enter', username: 'Username', password: 'Password', hint: 'Manager: admin | Employee: employee | Driver: driver — password: password' },
    stats: { revenue: 'Total Revenue', orders: 'Daily Orders', drivers: 'Active Drivers' },
    actions: { create: 'New Order', assign: 'Assign Driver', accept: 'Accept Order', complete: 'Mark Delivered', addUser: 'Add User', save: 'Save' },
    table: { id: 'Order ID', customer: 'Customer', city: 'City', status: 'Status', name: 'Name', phone: 'Phone', ordersCount: 'Orders', revenue: 'Revenue', recentOrders: 'Recent Orders', noOrders: 'No orders yet.', noDrivers: 'No drivers yet.', noEmployees: 'No employees yet.', noNotif: 'No notifications.', panel: 'Panel', levelExpert: 'Level Expert', timerExpired: 'Time Expired' },
    form: { customerName: 'Customer Name', address: 'Address', city: 'City', amount: 'Amount ($)', fullName: 'Full Name', username: 'Username', driver: 'Driver', employee: 'Employee', namePlaceholder: 'e.g. John Smith', usernamePlaceholder: 'e.g. johnsmith' },
    settings: { language: 'Language', theme: 'Theme', light: 'Light', dark: 'Dark' },
    reports: { deliveryRate: 'Delivery Rate', totalRevenue: 'Total Revenue', completedOrders: 'Completed Orders' },
    status: { pending: 'Pending', assigned: 'Awaiting Acceptance', in_progress: 'In Progress', delivered: 'Delivered', cancelled: 'Cancelled' },
    notifText: { submitShipment: 'Commit Shipment', online: 'Online' },
  },
  ar: {
    brand: 'نظام التوصيل الذكي',
    roles: { manager: 'المدير', employee: 'الموظف', driver: 'السائق' },
    nav: { dashboard: 'الرئيسية', orders: 'الطلبات', drivers: 'أسطول السائقين', employees: 'الموظفين', notifications: 'التنبيهات', reports: 'التقارير', settings: 'الإعدادات', logout: 'الخروج' },
    login: { title: 'البوابة الذكية', subtitle: 'نظام القيادة والتحكم اللوجستي', btn: 'دخول النظام', username: 'اسم المستخدم', password: 'كلمة المرور', hint: 'مدير: admin | موظف: employee | سائق: driver — كلمة المرور: password' },
    stats: { revenue: 'إجمالي الإيرادات', orders: 'الطلبات اليومية', drivers: 'السائقون النشطون' },
    actions: { create: 'طلب جديد', assign: 'تعيين سائق', accept: 'قبول الطلب', complete: 'تأكيد التوصيل', addUser: 'إضافة مستخدم', save: 'حفظ' },
    table: { id: 'رقم الطلب', customer: 'العميل', city: 'المدينة', status: 'الحالة', name: 'الاسم', phone: 'الهاتف', ordersCount: 'الطلبات', revenue: 'الإيرادات', recentOrders: 'آخر الطلبات', noOrders: 'لا توجد طلبات بعد.', noDrivers: 'لا يوجد سائقون بعد.', noEmployees: 'لا يوجد موظفون بعد.', noNotif: 'لا توجد تنبيهات.', panel: 'لوحة', levelExpert: 'مستوى الخبير', timerExpired: 'انتهت المهلة' },
    form: { customerName: 'اسم العميل', address: 'العنوان', city: 'المدينة', amount: 'المبلغ ($)', fullName: 'الاسم الكامل', username: 'اسم المستخدم', driver: 'سائق', employee: 'موظف', namePlaceholder: 'مثال: خالد أحمد', usernamePlaceholder: 'مثال: khaled88' },
    settings: { language: 'اللغة', theme: 'المظهر', light: 'فاتح', dark: 'داكن' },
    reports: { deliveryRate: 'معدل التوصيل', totalRevenue: 'إجمالي الإيرادات', completedOrders: 'الطلبات المكتملة' },
    status: { pending: 'قيد الانتظار', assigned: 'بانتظار القبول', in_progress: 'قيد التنفيذ', delivered: 'تم التوصيل', cancelled: 'ملغي' },
    notifText: { submitShipment: 'تأكيد الشحنة', online: 'متصل' },
  },
};

export default function App() {
  const [view, setView]           = useState('login');   // 'login' | 'dashboard'
  const [lang, setLang]           = useState('en');
  const [theme, setTheme]         = useState('light');
  const [role, setRole]           = useState('MANAGER');
  const [user, setUser]           = useState(null);
  const [username, setUsername]   = useState('');
  const [password, setPassword]   = useState('');
  const [busy, setBusy]           = useState(false);
  const [activeTab, setActiveTab] = useState('DASHBOARD');
  const [orders, setOrders]       = useState([]);
  const [drivers, setDrivers]     = useState([]);
  const [employees, setEmployees] = useState([]);
  const [notes, setNotes]         = useState([]);
  const [showOrder, setShowOrder]       = useState(false);
  const [showUser, setShowUser]         = useState(false);
  const [sidebarOpen, setSidebarOpen]   = useState(false);

  const t = T[lang];

  /* ── theme / direction ─────────────────────────────── */
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('data-theme', theme);
  }, [lang, theme]);

  /* ── data fetching ──────────────────────────────────── */
  const refresh = async (currentUser, currentRole) => {
    try {
      const [o, d, n, u] = await Promise.all([
        axios.get('/api/orders'),
        axios.get('/api/drivers'),
        axios.get('/api/notifications'),
        axios.get('/api/users'),
      ]);
      setOrders(o.data || []);
      setDrivers(d.data || []);
      setEmployees((u.data || []).filter(x => x.role === 'EMPLOYEE'));
      const uid  = currentUser?.id  ?? null;
      const urole = currentRole    ?? null;
      const filtered = (n.data || [])
        .filter(item => item && (
          item.userId === 'ALL' ||
          item.userId === urole ||
          String(item.userId) === String(uid)
        ))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setNotes(filtered);
    } catch (e) { console.error('Refresh failed:', e); }
  };

  useEffect(() => {
    if (view !== 'dashboard') return;
    refresh(user, role);
    const timer = setInterval(() => refresh(user, role), 10_000);
    return () => clearInterval(timer);
  }, [view, role]);   // eslint-disable-line

  /* ── auth ───────────────────────────────────────────── */
  const handleLogin = async e => {
    e.preventDefault();
    setBusy(true);
    try {
      const cleanUsername = username.trim().toLowerCase();
      const cleanPassword = password.trim();
      const res = await axios.post('/api/login', { username: cleanUsername, password: cleanPassword, role });
      if (res.data.success) {
        setUser(res.data.user);
        setView('dashboard');
        setActiveTab('DASHBOARD');
        await refresh(res.data.user, role);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Login failed. Check credentials.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    setView('login');
    setUser(null);
    setUsername('');
    setPassword('');
    setOrders([]);
    setNotes([]);
    setActiveTab('DASHBOARD');
  };

  /* ── helpers ────────────────────────────────────────── */
  const unread = notes.filter(n => user && n.readBy && !n.readBy.includes(user.id)).length;

  const markRead = async id => {
    try {
      await axios.post('/api/notifications/read', { id, userId: user?.id });
      refresh(user, role);
    } catch (_) {}
  };

  /* ══════════════════════════════════════════════════════
     LOGIN SCREEN
  ══════════════════════════════════════════════════════ */
  if (view === 'login') {
    return (
      <div className="login-screen">
        {/* Left hero panel */}
        <div className="login-hero">
          <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="hero-inner"
          >
            <div className="brand-logo">
              <svg width="48" height="48" viewBox="0 0 48 48">
                <rect width="48" height="48" rx="14" fill="var(--accent)" />
                <path d="M24 12L36 32H12L24 12Z" fill="white" />
              </svg>
            </div>
            <h1>{t.brand}.</h1>
            <p>{t.login.subtitle}</p>
            <div className="hero-line" />
          </motion.div>
        </div>

        {/* Right form panel */}
        <div className="login-panel">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="login-card"
          >
            <h2 className="login-title">{t.login.title}</h2>

            {/* Role selector */}
            <div className="role-tabs">
              {['MANAGER', 'EMPLOYEE', 'DRIVER'].map(r => (
                <button
                  key={r}
                  type="button"
                  className={`role-tab${role === r ? ' active' : ''}`}
                  onClick={() => setRole(r)}
                >
                  {t.roles[r.toLowerCase()]}
                </button>
              ))}
            </div>

            <form onSubmit={handleLogin} className="login-form">
              <div className="field">
                <label>{t.login.username}</label>
                <div className="input-row">
                  <User size={18} className="input-icon" />
                  <input
                    className="field-input"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="admin"
                    required
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="field">
                <label>{t.login.password}</label>
                <div className="input-row">
                  <Lock size={18} className="input-icon" />
                  <input
                    type="password"
                    className="field-input"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="password"
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>

              <button className="btn-primary full-width" disabled={busy}>
                {busy ? (lang === 'ar' ? 'جاري التحقق...' : 'Authenticating...') : t.login.btn}
              </button>
            </form>

            <p className="login-hint">{t.login.hint}</p>
          </motion.div>
        </div>
      </div>
    );
  }

  /* ══════════════════════════════════════════════════════
     DASHBOARD SHELL
  ══════════════════════════════════════════════════════ */
  const NAV_ITEMS = [
    { id: 'DASHBOARD',     label: t.nav.dashboard,     icon: <LayoutDashboard size={20} />, roles: null },
    { id: 'ORDERS',        label: t.nav.orders,         icon: <FileText size={20} />,        roles: null },
    { id: 'DRIVERS',       label: t.nav.drivers,        icon: <Truck size={20} />,           roles: ['MANAGER'] },
    { id: 'EMPLOYEES',     label: t.nav.employees,      icon: <Users size={20} />,           roles: ['MANAGER'] },
    { id: 'NOTIFICATIONS', label: t.nav.notifications,  icon: <Bell size={20} />,            roles: null },
    { id: 'REPORTS',       label: t.nav.reports,        icon: <BarChart3 size={20} />,       roles: ['MANAGER'] },
    { id: 'SETTINGS',      label: t.nav.settings,       icon: <Settings size={20} />,        roles: null },
  ].filter(item => !item.roles || item.roles.includes(role));

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="app-shell">
      {/* ── Mobile overlay backdrop ── */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}

      {/* ── Sidebar ── */}
      <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
        <div className="sidebar-logo-row">
          <svg width="36" height="36" viewBox="0 0 48 48">
            <rect width="48" height="48" rx="12" fill="var(--primary)" />
            <path d="M24 12L36 32H12L24 12Z" fill="white" />
          </svg>
          <span className="sidebar-brand">{t.brand}</span>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`nav-btn${activeTab === item.id ? ' active' : ''}`}
              onClick={() => { setActiveTab(item.id); closeSidebar(); }}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.id === 'NOTIFICATIONS' && unread > 0 && (
                <span className="nav-badge">{unread}</span>
              )}
            </button>
          ))}
        </nav>

        <button className="nav-btn logout-btn" onClick={() => { handleLogout(); closeSidebar(); }}>
          <LogOut size={20} />
          <span>{t.nav.logout}</span>
        </button>
      </aside>

      {/* ── Main area ── */}
      <div className="main-area">
        {/* Top bar */}
        <header className="topbar">
          <div className="topbar-left">
            <button className="hamburger" onClick={() => setSidebarOpen(o => !o)} aria-label="Menu">
              <Menu size={22} />
            </button>
            <div>
              <div className="topbar-role">{t.roles[role.toLowerCase()]} {t.table.panel}</div>
              <div className="topbar-name">{user?.name || '—'}</div>
            </div>
          </div>
          <div className="topbar-right">
            <button className={`notif-btn${unread > 0 ? ' has-dot' : ''}`} onClick={() => { setActiveTab('NOTIFICATIONS'); closeSidebar(); }}>
              <Bell size={20} />
            </button>
            <div className="avatar">{user?.name?.[0] ?? '?'}</div>
          </div>
        </header>

        {/* Tab content */}
        <div className="content-area">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'DASHBOARD'     && <DashboardTab orders={orders} drivers={drivers} role={role} setShowOrder={setShowOrder} t={t} lang={lang} />}
              {activeTab === 'ORDERS'        && <OrdersTab orders={orders} drivers={drivers} role={role} user={user} setShowOrder={setShowOrder} refresh={() => refresh(user, role)} t={t} lang={lang} />}
              {activeTab === 'DRIVERS'       && <DriversTab drivers={drivers} setShowUser={setShowUser} t={t} />}
              {activeTab === 'EMPLOYEES'     && <EmployeesTab employees={employees} setShowUser={setShowUser} t={t} />}
              {activeTab === 'NOTIFICATIONS' && <NotificationsTab notes={notes} user={user} markRead={markRead} t={t} lang={lang} />}
              {activeTab === 'REPORTS'       && <ReportsTab orders={orders} t={t} />}
              {activeTab === 'SETTINGS'      && <SettingsTab lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} t={t} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── Modals ── */}
      {showOrder && (
        <OrderModal
          user={user}
          onClose={() => setShowOrder(false)}
          onDone={() => { setShowOrder(false); refresh(user, role); }}
          t={t}
        />
      )}
      {showUser && (
        <UserModal
          onClose={() => setShowUser(false)}
          onDone={() => { setShowUser(false); refresh(user, role); }}
          t={t}
        />
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   TAB COMPONENTS
══════════════════════════════════════════════════════ */

function DashboardTab({ orders, drivers, role, setShowOrder, t, lang }) {
  const revenue = orders
    .filter(o => o.status === 'DELIVERED')
    .reduce((s, o) => s + (Number(o.amount) || 0), 0);

  return (
    <div className="tab-content">
      <div className="page-header">
        <h2>{t.nav.dashboard}</h2>
        {role === 'EMPLOYEE' && (
          <button className="btn-primary" onClick={() => setShowOrder(true)}>
            <Plus size={18} /> {t.actions.create}
          </button>
        )}
      </div>

      <div className="stats-row">
        <StatCard label={t.stats.revenue}   value={`$${revenue.toLocaleString()}`} color="var(--primary)" />
        <StatCard label={t.stats.orders}    value={orders.length}                  color="var(--accent)" />
        <StatCard label={t.stats.drivers}   value={drivers.length}                 color="#10B981" />
      </div>

      <div className="card">
        <h3 className="card-title">{t.table.recentOrders}</h3>
        <table className="data-table">
          <thead>
            <tr><th>{t.table.id}</th><th>{t.table.customer}</th><th>{t.table.city}</th><th>{t.table.status}</th></tr>
          </thead>
          <tbody>
            {orders.slice(0, 6).map(o => (
              <tr key={o.id}>
                <td className="fw-bold">#{o.id}</td>
                <td>{o.customerName}</td>
                <td>{o.city}</td>
                <td><span className={`badge badge-${(o.status || '').toLowerCase().replace('_','-')}`}>{t.status[(o.status || '').toLowerCase().replace('-','_')] || o.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="empty-msg">{t.table.noOrders}</p>}
      </div>
    </div>
  );
}

function OrdersTab({ orders, drivers, role, user, setShowOrder, refresh, t, lang }) {
  // Drivers only see their own assigned/in_progress orders
  const visibleOrders = role === 'DRIVER'
    ? orders.filter(o => String(o.driverId) === String(user?.id))
    : orders;

  return (
    <div className="tab-content">
      <div className="page-header">
        <h2>{t.nav.orders}</h2>
        {role === 'EMPLOYEE' && (
          <button className="btn-primary" onClick={() => setShowOrder(true)}>
            <Plus size={18} /> {t.actions.create}
          </button>
        )}
      </div>

      <div className="cards-grid">
        {visibleOrders.map(o => (
          <motion.div key={o.id} layout className="order-card">
            <div className="order-card-head">
              <span className="fw-bold">#{o.id}</span>
              <span className={`badge badge-${(o.status || '').toLowerCase().replace('_','-')}`}>{t.status[(o.status || '').toLowerCase().replace('-','_')] || o.status}</span>
            </div>
            <div className="order-info">
              <div className="order-customer">{o.customerName}</div>
              <div className="order-addr"><MapPin size={13} /> {o.address}, {o.city}</div>
            </div>
            <div className="order-footer">
              <span className="order-amount">${o.amount}</span>
              {role === 'MANAGER' && o.status === 'PENDING' && (
                <button
                  className="btn-sm btn-primary"
                  onClick={async () => {
                    await axios.put(`/api/orders/${o.id}/status`, {
                      status: 'ASSIGNED',
                      driverId: drivers[0]?.id ?? 3,
                    });
                    refresh();
                  }}
                >
                  {t.actions.assign}
                </button>
              )}
              {role === 'DRIVER' && o.status === 'ASSIGNED' && (
                <>
                  <CountdownTimer assignedAt={o.assignedAt} t={t} />
                  <button
                    className="btn-sm btn-primary"
                    onClick={async () => {
                      await axios.put(`/api/orders/${o.id}/status`, { status: 'IN_PROGRESS' });
                      refresh();
                    }}
                  >
                    {t.actions.accept}
                  </button>
                </>
              )}
              {role === 'DRIVER' && o.status === 'IN_PROGRESS' && (
                <button
                  className="btn-sm btn-success"
                  onClick={async () => {
                    await axios.put(`/api/orders/${o.id}/status`, { status: 'DELIVERED' });
                    refresh();
                  }}
                >
                  {t.actions.complete}
                </button>
              )}
            </div>
          </motion.div>
        ))}
        {visibleOrders.length === 0 && <p className="empty-msg">{t.table.noOrders}</p>}
      </div>
    </div>
  );
}

function DriversTab({ drivers, setShowUser, t }) {
  return (
    <div className="tab-content">
      <div className="page-header">
        <h2>{t.nav.drivers}</h2>
        <button className="btn-primary" onClick={() => setShowUser(true)}>
          <Plus size={18} /> {t.actions.addUser}
        </button>
      </div>
      <div className="card">
        <table className="data-table">
          <thead>
            <tr><th>{t.table.name}</th><th>{t.table.phone}</th><th>{t.table.ordersCount}</th><th>{t.table.revenue}</th></tr>
          </thead>
          <tbody>
            {drivers.map(d => (
              <tr key={d.id}>
                <td className="fw-bold">{d.name}</td>
                <td>{d.phone}</td>
                <td>{d.ordersCount ?? 0}</td>
                <td>${(d.totalAmount ?? 0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {drivers.length === 0 && <p className="empty-msg">{t.table.noDrivers}</p>}
      </div>
    </div>
  );
}

function EmployeesTab({ employees, setShowUser, t }) {
  return (
    <div className="tab-content">
      <div className="page-header">
        <h2>{t.nav.employees}</h2>
        <button className="btn-primary" onClick={() => setShowUser(true)}>
          <Plus size={18} /> {t.actions.addUser}
        </button>
      </div>
      <div className="cards-grid">
        {employees.map(e => (
          <div key={e.id} className="user-card">
            <div className="user-avatar">{e.name?.[0] ?? '?'}</div>
            <div>
              <div className="fw-bold">{e.name}</div>
              <div className="text-muted">@{e.username}</div>
            </div>
          </div>
        ))}
        {employees.length === 0 && <p className="empty-msg">{t.table.noEmployees}</p>}
      </div>
    </div>
  );
}

function NotificationsTab({ notes, user, markRead, t, lang }) {
  return (
    <div className="tab-content">
      <div className="page-header"><h2>{t.nav.notifications}</h2></div>
      <div className="notif-list">
        {notes.map(n => {
          const isRead      = user && Array.isArray(n.readBy) && n.readBy.includes(user.id);
          const dispTitle   = (lang === 'ar' && n.titleAr)   ? n.titleAr   : n.title;
          const dispMessage = (lang === 'ar' && n.messageAr) ? n.messageAr : n.message;
          return (
            <div
              key={n.id}
              className={`notif-item${isRead ? '' : ' unread'}`}
              onClick={() => !isRead && markRead(n.id)}
            >
              <div className="notif-icon"><Bell size={18} /></div>
              <div className="notif-body">
                <div className="notif-title">{dispTitle}</div>
                <div className="notif-msg">{dispMessage}</div>
                <div className="notif-time">{new Date(n.createdAt).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}</div>
              </div>
              {!isRead && <div className="unread-dot" />}
            </div>
          );
        })}
        {notes.length === 0 && <p className="empty-msg">{t.table.noNotif}</p>}
      </div>
    </div>
  );
}

function ReportsTab({ orders, t }) {
  const delivered  = orders.filter(o => o.status === 'DELIVERED').length;
  const total      = orders.length;
  const rate       = total ? Math.round((delivered / total) * 100) : 0;
  const revenue    = orders.filter(o => o.status === 'DELIVERED').reduce((s, o) => s + (Number(o.amount) || 0), 0);

  return (
    <div className="tab-content">
      <div className="page-header"><h2>{t.nav.reports}</h2></div>
      <div className="stats-row">
        <StatCard label={t.reports.deliveryRate}    value={`${rate}%`}                    color="var(--primary)" />
        <StatCard label={t.reports.totalRevenue}    value={`$${revenue.toLocaleString()}`} color="var(--accent)" />
        <StatCard label={t.reports.completedOrders} value={delivered}                      color="#10B981" />
      </div>
    </div>
  );
}

function SettingsTab({ lang, setLang, theme, setTheme, t }) {
  return (
    <div className="tab-content">
      <div className="page-header"><h2>{t.nav.settings}</h2></div>
      <div className="card settings-card">
        <div className="setting-row">
          <span className="setting-label">{t.settings.language}</span>
          <div className="toggle-group">
            <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>English</button>
            <button className={lang === 'ar' ? 'active' : ''} onClick={() => setLang('ar')}>العربية</button>
          </div>
        </div>
        <div className="setting-row">
          <span className="setting-label">{t.settings.theme}</span>
          <div className="toggle-group">
            <button className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')}><Sun size={16} /> {t.settings.light}</button>
            <button className={theme === 'dark'  ? 'active' : ''} onClick={() => setTheme('dark')}><Moon size={16} /> {t.settings.dark}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   COUNTDOWN TIMER — for driver ASSIGNED orders
══════════════════════════════════════════════════════ */
const TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

function CountdownTimer({ assignedAt, t }) {
  const calcRemaining = () => {
    if (!assignedAt) return TIMEOUT_MS;
    const elapsed = Date.now() - new Date(assignedAt).getTime();
    return Math.max(0, TIMEOUT_MS - elapsed);
  };

  const [remaining, setRemaining] = useState(calcRemaining);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining(calcRemaining());
    }, 1000);
    return () => clearInterval(interval);
  }, [assignedAt]); // eslint-disable-line

  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const isUrgent  = remaining > 0 && remaining < 60000;
  const isExpired = remaining <= 0;

  if (isExpired) {
    return (
      <span className="timer-badge expired">
        ⏰ {t?.table?.timerExpired ?? 'Time Expired'}
      </span>
    );
  }

  return (
    <span className={`timer-badge${isUrgent ? ' urgent' : ''}`}>
      ⏱ {mins}:{secs.toString().padStart(2, '0')}
    </span>
  );
}

/* ══════════════════════════════════════════════════════
   STAT CARD
══════════════════════════════════════════════════════ */
function StatCard({ label, value, color }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color }}>{value}</div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   MODALS
══════════════════════════════════════════════════════ */
function OrderModal({ user, onClose, onDone, t }) {
  const [form, setForm] = useState({ customerName: '', address: '', city: 'Riyadh', amount: '' });

  const handleSubmit = async e => {
    e.preventDefault();
    try {
      await axios.post('/api/orders', { ...form, amount: Number(form.amount), employeeId: user?.id });
      onDone();
    } catch (err) {
      alert('Failed to create order');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <motion.div
        className="modal-box"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{t.actions.create}</h3>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="field"><label>{t.form.customerName}</label><input className="field-input" value={form.customerName} onChange={e => setForm({ ...form, customerName: e.target.value })} required /></div>
          <div className="field"><label>{t.form.address}</label><input className="field-input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} required /></div>
          <div className="field-row">
            <div className="field"><label>{t.form.city}</label><input className="field-input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} required /></div>
            <div className="field"><label>{t.form.amount}</label><input type="number" min="0" className="field-input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required /></div>
          </div>
          <button type="submit" className="btn-primary full-width" style={{ marginTop: 20 }}>{t.actions.save}</button>
        </form>
      </motion.div>
    </div>
  );
}

function UserModal({ onClose, onDone, t }) {
  const [form, setForm] = useState({ name: '', username: '', password: 'password', role: 'DRIVER' });

  const handleSubmit = async e => {
    e.preventDefault();
    try {
      await axios.post('/api/users', form);
      onDone();
    } catch (err) {
      alert('Failed to add user');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <motion.div
        className="modal-box"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{t.actions.addUser}</h3>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="role-tabs" style={{ marginBottom: 20 }}>
            <button type="button" className={`role-tab${form.role === 'DRIVER'   ? ' active' : ''}`} onClick={() => setForm({ ...form, role: 'DRIVER' })}>{t.form.driver}</button>
            <button type="button" className={`role-tab${form.role === 'EMPLOYEE' ? ' active' : ''}`} onClick={() => setForm({ ...form, role: 'EMPLOYEE' })}>{t.form.employee}</button>
          </div>
          <div className="field"><label>{t.form.fullName}</label><input className="field-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder={t.form.namePlaceholder} /></div>
          <div className="field"><label>{t.form.username}</label><input className="field-input" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required placeholder={t.form.usernamePlaceholder} /></div>
          <button type="submit" className="btn-primary full-width" style={{ marginTop: 20 }}>{t.actions.addUser}</button>
        </form>
      </motion.div>
    </div>
  );
}
