import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileText,
  IndianRupee,
  Loader2,
  Plus,
  Sparkles,
  XCircle,
} from 'lucide-react';
import api from '../api/axios';
import ConfirmModal from '../components/ConfirmModal';
import RescheduleModal from '../components/RescheduleModal';
import { useToast } from '../context/ToastContext';
import { downloadCalendarInvite } from '../utils/calendarInvite';

const STATUS_CONFIG = {
  pending: {
    label: 'Pending',
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    dotClass: 'bg-amber-400',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    dotClass: 'bg-emerald-400',
    icon: CheckCircle2,
  },
  completed: {
    label: 'Completed',
    badgeClass: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
    dotClass: 'bg-indigo-400',
    icon: Sparkles,
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    dotClass: 'bg-rose-400',
    icon: XCircle,
  },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;

  return (
    <motion.span
      key={status}
      initial={{ scale: 0.88, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${cfg.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dotClass}`} />
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </motion.span>
  );
}

export default function MyBookingsPage() {
  const [appointments, setAppointments] = useState([]);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [pendingCancelBooking, setPendingCancelBooking] = useState(null);
  const [rescheduleBooking, setRescheduleBooking] = useState(null);
  const [error, setError] = useState('');

  const { showToast } = useToast();

  const loadBookings = async () => {
    try {
      setError('');
      const res = await api.get('/appointments/my');
      setAppointments(res.data.appointments || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const confirmCancelBooking = async () => {
    if (!pendingCancelBooking) return;
    const id = pendingCancelBooking._id;

    try {
      setError('');
      setCancellingId(id);
      await api.patch(`/appointments/${id}/status`, { status: 'cancelled' });

      setAppointments((prev) =>
        prev.map((appt) => (appt._id === id ? { ...appt, status: 'cancelled' } : appt))
      );
      showToast('Booking cancelled and slot released.', 'info');
      setPendingCancelBooking(null);
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not cancel this appointment.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const upcomingAppointments = appointments.filter(
    (a) => a.status === 'pending' || a.status === 'confirmed'
  );
  const pastAppointments = appointments.filter(
    (a) => a.status === 'completed' || a.status === 'cancelled'
  );
  const displayedAppointments =
    activeTab === 'upcoming' ? upcomingAppointments : pastAppointments;

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6 h-8 w-48 animate-pulse rounded-lg bg-slate-800" />
        <div className="space-y-4">
          {[...Array(3)].map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-slate-800/80 bg-slate-900/60"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            My Appointments
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track upcoming sessions, reschedule times, or save bookings to your calendar.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          New Booking
        </Link>
      </div>

      <AnimatePresence>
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

      {appointments.length > 0 && (
        <div className="mb-6 inline-flex rounded-2xl border border-slate-800 bg-slate-900/80 p-1">
          {[
            { key: 'upcoming', label: 'Upcoming', count: upcomingAppointments.length },
            { key: 'past', label: 'Past & Cancelled', count: pastAppointments.length },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative z-10 flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bookingsFilterTab"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-xl bg-indigo-600 shadow-sm"
                  />
                )}
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {appointments.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 px-6 py-12 text-center"
        >
          <Calendar className="mx-auto h-10 w-10 text-indigo-400/80" />
          <h2 className="mt-3 text-base font-semibold text-white">No appointments yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Pick a service and open time slot to schedule your first visit.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500"
          >
            Browse Services
          </Link>
        </motion.div>
      ) : displayedAppointments.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-10 text-center text-sm text-slate-400"
        >
          No {activeTab === 'upcoming' ? 'upcoming' : 'past or cancelled'} appointments right now.
        </motion.div>
      ) : (
        <motion.div layout className="space-y-4">
          <AnimatePresence mode="popLayout">
            {displayedAppointments.map((appt) => {
              const isActive = appt.status === 'pending' || appt.status === 'confirmed';
              const isCancelling = cancellingId === appt._id;

              return (
                <motion.div
                  key={appt._id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.25 }}
                  className={`rounded-2xl border p-5 transition ${
                    appt.status === 'cancelled'
                      ? 'border-slate-800/70 bg-slate-900/40 opacity-80'
                      : 'border-slate-800 bg-slate-900/75 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-lg font-semibold text-white">
                          {appt.serviceId?.title || 'Service'}
                        </h3>
                        <StatusBadge status={appt.status} />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 tabular-nums sm:text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-indigo-400" />
                          {appt.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-4 w-4 text-indigo-400" />
                          {appt.startTime} – {appt.endTime}
                          {appt.serviceId?.durationMinutes
                            ? ` (${appt.serviceId.durationMinutes} min)`
                            : ''}
                        </span>
                        {appt.serviceId?.price !== undefined && (
                          <span className="inline-flex items-center font-medium text-indigo-300">
                            <IndianRupee className="h-3.5 w-3.5" />
                            {appt.serviceId.price}
                          </span>
                        )}
                      </div>

                      {appt.notes && (
                        <p className="mt-3 flex items-start gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs text-slate-400">
                          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                          <span>{appt.notes}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {appt.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => {
                            downloadCalendarInvite({
                              title: appt.serviceId?.title || 'Appointment',
                              date: appt.date,
                              startTime: appt.startTime,
                              endTime: appt.endTime,
                              notes: appt.notes,
                            });
                            showToast('Calendar invite (.ics) downloaded.', 'info');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
                        >
                          <CalendarPlus className="h-3.5 w-3.5 text-indigo-400" />
                          Add to Calendar
                        </button>
                      )}

                      {isActive && (
                        <>
                          <button
                            type="button"
                            onClick={() => setRescheduleBooking(appt)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            Reschedule
                          </button>

                          <motion.button
                            type="button"
                            disabled={isCancelling}
                            whileHover={{ scale: isCancelling ? 1 : 1.02 }}
                            whileTap={{ scale: isCancelling ? 1 : 0.97 }}
                            onClick={() => setPendingCancelBooking(appt)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:border-rose-500/60 hover:bg-rose-500/20 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isCancelling ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Cancelling...
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5" />
                                Cancel
                              </>
                            )}
                          </motion.button>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      <RescheduleModal
        booking={rescheduleBooking}
        onClose={() => setRescheduleBooking(null)}
        onRescheduled={(updated) => {
          setAppointments((prev) =>
            prev.map((a) => (a._id === updated._id ? updated : a))
          );
          setRescheduleBooking(null);
          showToast(`Rescheduled to ${updated.date} at ${updated.startTime}.`, 'success');
        }}
      />

      <ConfirmModal
        open={Boolean(pendingCancelBooking)}
        title="Cancel this appointment?"
        description={
          pendingCancelBooking
            ? `Your ${pendingCancelBooking.serviceId?.title || 'appointment'} on ${pendingCancelBooking.date} at ${pendingCancelBooking.startTime} will be marked as cancelled.`
            : ''
        }
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Booking"
        loading={cancellingId === pendingCancelBooking?._id}
        onConfirm={confirmCancelBooking}
        onCancel={() => !cancellingId && setPendingCancelBooking(null)}
      />
    </div>
  );
}