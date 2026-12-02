import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  IndianRupee,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Power,
  Scissors,
  Search,
  Sparkles,
  User,
  X,
  XCircle,
} from 'lucide-react';
import api from '../api/axios';
import EditServiceModal from '../components/EditServiceModal';
import { useToast } from '../context/ToastContext';

const STATUS_STYLES = {
  pending: {
    label: 'Pending',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  completed: {
    label: 'Completed',
    className: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  },
};

function AppointmentStatusBadge({ status }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <motion.span
      key={status}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 24 }}
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.className}`}
    >
      {cfg.label}
    </motion.span>
  );
}

export default function AdminDashboardPage() {
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [blockedDates, setBlockedDates] = useState([]);

  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [price, setPrice] = useState(300);

  const [blockDateInput, setBlockDateInput] = useState('');
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [blockingDate, setBlockingDate] = useState(false);

  const [editingService, setEditingService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const { showToast } = useToast();

  const loadData = async (filter = statusFilter) => {
    try {
      setError('');
      const [svcRes, apptRes, blkRes] = await Promise.all([
        api.get('/services', { params: { includeInactive: true } }),
        api.get('/appointments', { params: filter ? { status: filter } : {} }),
        api.get('/blocked-dates'),
      ]);
      setServices(svcRes.data.services || []);
      setAppointments(apptRes.data.appointments || []);
      setBlockedDates(blkRes.data.blockedDates || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(statusFilter);
  }, [statusFilter]);

  const handleCreateService = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setCreating(true);
    try {
      await api.post('/services', {
        title,
        description,
        durationMinutes: Number(durationMinutes),
        price: Number(price),
      });
      setTitle('');
      setDescription('');
      setDurationMinutes(30);
      setPrice(300);
      setMessage('New service created and added to booking list.');
      showToast('New service added!', 'success');
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create service.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleService = async (svc) => {
    try {
      setError('');
      setMessage('');
      setBusyId(svc._id);
      const nextActive = !svc.isActive;
      await api.patch(`/services/${svc._id}`, { isActive: nextActive });
      showToast(`${svc.title} is now ${nextActive ? 'active' : 'inactive'}.`, 'info');
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update service status.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (apptId, status) => {
    try {
      setError('');
      setMessage('');
      setBusyId(apptId);
      await api.patch(`/appointments/${apptId}/status`, { status });
      showToast(`Appointment marked as ${status}.`, 'success');
      await loadData();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update appointment status.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleBlockDate = async (e) => {
  e.preventDefault();

  const normalizedDate = String(blockDateInput || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
    showToast('Please pick a complete date from the calendar picker.', 'error');
    return;
  }

  try {
    setBlockingDate(true);
    await api.post('/blocked-dates', {
      date: normalizedDate,
      reason: blockReasonInput.trim() || 'Studio Closed',
    });
    setBlockDateInput('');
    setBlockReasonInput('');
    showToast(`Blocked ${normalizedDate} for bookings.`, 'info');
    await loadData();
  } catch (err) {
    showToast(err.response?.data?.message || 'Could not block date.', 'error');
  } finally {
    setBlockingDate(false);
  }
};

  const handleUnblockDate = async (id) => {
    try {
      await api.delete(`/blocked-dates/${id}`);
      showToast('Date reopened for bookings.', 'success');
      await loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not unblock date.', 'error');
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    if (dateFilter && appt.date !== dateFilter) return false;
    if (!searchQuery.trim()) return true;

    const q = searchQuery.toLowerCase();
    const customerName = (appt.customerId?.name || '').toLowerCase();
    const customerEmail = (appt.customerId?.email || '').toLowerCase();
    const serviceTitle = (appt.serviceId?.title || '').toLowerCase();

    return (
      customerName.includes(q) ||
      customerEmail.includes(q) ||
      serviceTitle.includes(q)
    );
  });

  const hasActiveFilters = Boolean(statusFilter || searchQuery.trim() || dateFilter);
  const activeServicesCount = services.filter((s) => s.isActive).length;
  const confirmedCount = filteredAppointments.filter((a) => a.status === 'confirmed').length;

  const todayIso = new Date().toISOString().split('T')[0];

  const realizedRevenue = appointments
    .filter((a) => a.status === 'confirmed' || a.status === 'completed')
    .reduce((sum, a) => sum + Number(a.serviceId?.price || 0), 0);

  const pendingRevenue = appointments
    .filter((a) => a.status === 'pending')
    .reduce((sum, a) => sum + Number(a.serviceId?.price || 0), 0);

  const activeBookingCount = appointments.filter(
    (a) => a.status === 'pending' || a.status === 'confirmed'
  ).length;

  const topServiceEntry = Object.values(
    appointments
      .filter((a) => a.status !== 'cancelled')
      .reduce((acc, a) => {
        const svcTitle = a.serviceId?.title || 'Service';
        const svcPrice = Number(a.serviceId?.price || 0);
        if (!acc[svcTitle]) acc[svcTitle] = { title: svcTitle, count: 0, revenue: 0 };
        acc[svcTitle].count += 1;
        acc[svcTitle].revenue += svcPrice;
        return acc;
      }, {})
  ).sort((a, b) => b.revenue - a.revenue || b.count - a.count)[0];

  const dailyCapacitySlots = 18;
  const targetDateForUtilization = dateFilter || todayIso;
  const bookedOnTargetDate = appointments.filter(
    (a) =>
      a.date === targetDateForUtilization &&
      (a.status === 'pending' || a.status === 'confirmed')
  ).length;
  const utilizationPct = Math.min(
    100,
    Math.round((bookedOnTargetDate / dailyCapacitySlots) * 100)
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
          <Sparkles className="h-3.5 w-3.5" /> Studio Operations
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Track revenue, manage services and closed dates, and update customer appointments.
        </p>
      </div>

      {/* Revenue & Operations Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/75 p-4">
          <p className="text-xs font-medium text-emerald-300/90">Confirmed &amp; Completed</p>
          <p className="mt-1 inline-flex items-center text-2xl font-bold text-white tabular-nums">
            <IndianRupee className="h-5 w-5 text-emerald-400" />
            {realizedRevenue.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
            +₹{pendingRevenue.toLocaleString('en-IN')} pending
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <p className="text-xs font-medium text-slate-400">Active Bookings</p>
          <p className="mt-1 text-2xl font-bold text-indigo-300 tabular-nums">
            {activeBookingCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
            {confirmedCount} confirmed
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <p className="text-xs font-medium text-slate-400">Top Service</p>
          <p className="mt-1 truncate text-base font-bold text-white">
            {topServiceEntry ? topServiceEntry.title : 'No bookings yet'}
          </p>
          <p className="mt-1 text-[11px] text-indigo-300 tabular-nums">
            {topServiceEntry
              ? `${topServiceEntry.count} bookings • ₹${topServiceEntry.revenue.toLocaleString('en-IN')}`
              : 'Waiting for first booking'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
          <p className="text-xs font-medium text-slate-400">Active Services</p>
          <p className="mt-1 text-2xl font-bold text-white tabular-nums">
            {activeServicesCount}
            <span className="text-sm font-normal text-slate-500">/{services.length}</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">Hours: 09:00 – 18:00</p>
        </div>
      </div>

      {/* Daily Slot Utilization Bar */}
      <div className="mb-8 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            Slot Utilization ({targetDateForUtilization})
          </span>
          <span className="font-medium text-indigo-300 tabular-nums">
            {bookedOnTargetDate}/{dailyCapacitySlots} active slots ({utilizationPct}%)
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${utilizationPct}%` }}
            transition={{ type: 'spring', stiffness: 180, damping: 24 }}
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400"
          />
        </div>
      </div>

      {/* Alerts */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            {message}
          </motion.div>
        )}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-6 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add New Service */}
      <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Scissors className="h-4 w-4 text-indigo-400" />
          <h2 className="text-lg font-semibold text-white">Add New Service</h2>
        </div>

        <form onSubmit={handleCreateService} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Service Title
              </label>
              <input
                type="text"
                placeholder="e.g., Beard Trim & Grooming"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Description (Optional)
              </label>
              <input
                type="text"
                placeholder="Short summary of what is included"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:max-w-md">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Duration (mins)
              </label>
              <input
                type="number"
                min={10}
                max={480}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white tabular-nums outline-none transition focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white tabular-nums outline-none transition focus:border-indigo-500"
              />
            </div>
          </div>

          <motion.button
            type="submit"
            disabled={creating}
            whileHover={{ scale: creating ? 1 : 1.02 }}
            whileTap={{ scale: creating ? 1 : 0.98 }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Create Service
              </>
            )}
          </motion.button>
        </form>
      </section>

      {/* Services List */}
      <section className="mb-8">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Services ({services.length})
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-900/70" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
            No services created yet. Add your first service above.
          </p>
        ) : (
          <motion.div layout className="space-y-3">
            {services.map((svc) => {
              const isRowBusy = busyId === svc._id;
              return (
                <motion.div
                  key={svc._id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-semibold text-white">{svc.title}</span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          svc.isActive
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-slate-700 bg-slate-800 text-slate-400'
                        }`}
                      >
                        {svc.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-indigo-400" />
                        {svc.durationMinutes} min
                      </span>
                      <span className="inline-flex items-center font-medium text-indigo-300">
                        <IndianRupee className="h-3.5 w-3.5" />
                        {svc.price}
                      </span>
                      {svc.description && <span>{svc.description}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingService(svc)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5 text-indigo-400" />
                      Edit
                    </button>

                    <motion.button
                      type="button"
                      disabled={isRowBusy}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleToggleService(svc)}
                      className={`inline-flex w-fit items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                        svc.isActive
                          ? 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-amber-500/40 hover:text-amber-200'
                          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      {svc.isActive ? 'Deactivate' : 'Activate'}
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </section>

      {/* Blocked Dates / Shop Closed */}
      <section className="mb-8 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-rose-400" />
          <h2 className="text-lg font-semibold text-white">Blocked Dates (Studio Closed)</h2>
        </div>

        <form onSubmit={handleBlockDate} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Date</label>
            <input
              type="date"
              value={blockDateInput}
              onChange={(e) => setBlockDateInput(e.target.value)}
              required
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Reason (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Holiday, Maintenance"
              value={blockReasonInput}
              onChange={(e) => setBlockReasonInput(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={blockingDate}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-500 disabled:opacity-60"
          >
            {blockingDate ? 'Blocking...' : 'Block Date'}
          </button>
        </form>

        {blockedDates.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {blockedDates.map((bd) => (
              <span
                key={bd._id}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-200 tabular-nums"
              >
                <strong>{bd.date}</strong>
                {bd.reason && <span className="text-rose-300/80">• {bd.reason}</span>}
                <button
                  type="button"
                  onClick={() => handleUnblockDate(bd._id)}
                  aria-label={`Unblock ${bd.date}`}
                  className="rounded p-0.5 text-rose-300 hover:bg-rose-500/20 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Appointments Management */}
      <section>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-lg font-semibold text-white">
            All Appointments ({filteredAppointments.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, service..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2 pr-3 pl-8 text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:border-indigo-500"
              />
            </div>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter appointments by date"
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none transition focus:border-indigo-500"
            />

            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-indigo-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 outline-none transition focus:border-indigo-500"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('');
                  setSearchQuery('');
                  setDateFilter('');
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
            No appointments match your current filters.
          </div>
        ) : (
          <motion.div layout className="space-y-3">
            <AnimatePresence mode="popLayout">
              {filteredAppointments.map((appt) => {
                const isRowBusy = busyId === appt._id;
                return (
                  <motion.div
                    key={appt._id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    whileHover={{ y: -2 }}
                    className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-base font-semibold text-white">
                            {appt.serviceId?.title || 'Service'}
                          </h3>
                          <AppointmentStatusBadge status={appt.status} />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1 text-slate-200">
                            <User className="h-3.5 w-3.5 text-indigo-400" />
                            {appt.customerId?.name || 'Customer'}
                          </span>
                          {appt.customerId?.email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3.5 w-3.5 text-slate-500" />
                              {appt.customerId.email}
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-300 tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                            {appt.date}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-indigo-400" />
                            {appt.startTime} – {appt.endTime}
                          </span>
                        </div>

                        {appt.notes && (
                          <p className="mt-2.5 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs text-slate-400">
                            Note: {appt.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {appt.status !== 'confirmed' && (
                          <motion.button
                            type="button"
                            disabled={isRowBusy}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => handleStatusChange(appt._id, 'confirmed')}
                            className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50"
                          >
                            Confirm
                          </motion.button>
                        )}
                        {appt.status !== 'completed' && (
                          <motion.button
                            type="button"
                            disabled={isRowBusy}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => handleStatusChange(appt._id, 'completed')}
                            className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20 disabled:opacity-50"
                          >
                            Complete
                          </motion.button>
                        )}
                        {appt.status !== 'cancelled' && (
                          <motion.button
                            type="button"
                            disabled={isRowBusy}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => handleStatusChange(appt._id, 'cancelled')}
                            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            Cancel
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </section>

      <EditServiceModal
        service={editingService}
        onClose={() => setEditingService(null)}
        onUpdated={(updated) => {
          setServices((prev) => prev.map((s) => (s._id === updated._id ? updated : s)));
          setEditingService(null);
          showToast(`Updated "${updated.title}".`, 'success');
        }}
      />
    </div>
  );
}