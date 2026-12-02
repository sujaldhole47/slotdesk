import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, CalendarClock, Clock, Loader2, X } from 'lucide-react';
import api from '../api/axios';

export default function RescheduleModal({ booking, onClose, onRescheduled }) {
  const todayIso = new Date().toISOString().split('T')[0];

  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (booking) {
      setDate(booking.date >= todayIso ? booking.date : todayIso);
      setSelectedSlot('');
      setError('');
    }
  }, [booking, todayIso]);

  useEffect(() => {
    if (!booking?.serviceId?._id || !date) return;

    const loadSlots = async () => {
      setLoadingSlots(true);
      setSelectedSlot('');
      setError('');
      try {
        const res = await api.get('/appointments/availability', {
          params: { serviceId: booking.serviceId._id, date },
        });
        setSlots(res.data.slots || []);
      } catch {
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };

    loadSlots();
  }, [booking, date]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      setError('Please pick a new time slot.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      const res = await api.patch(`/appointments/${booking._id}/reschedule`, {
        date,
        startTime: selectedSlot,
      });
      onRescheduled(res.data.appointment);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reschedule appointment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {booking && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !saving && onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl shadow-black/60 backdrop-blur-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">Reschedule Session</h2>
                  <p className="text-xs text-slate-400">
                    {booking.serviceId?.title} • Currently {booking.date} at {booking.startTime}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                  New Date
                </label>
                <input
                  type="date"
                  value={date}
                  min={todayIso}
                  onChange={(e) => e.target.value && setDate(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none transition focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-indigo-400" />
                  Available Time Slots
                </label>

                {loadingSlots ? (
                  <div className="grid grid-cols-3 gap-2">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="h-9 animate-pulse rounded-xl bg-slate-800/80" />
                    ))}
                  </div>
                ) : slots.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-800 py-5 text-center text-xs text-slate-400">
                    No open slots on this date. Try another day.
                  </p>
                ) : (
                  <div className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                    {slots.map((slot) => {
                      const active = selectedSlot === slot.startTime;
                      return (
                        <button
                          key={slot.startTime}
                          type="button"
                          onClick={() => setSelectedSlot(slot.startTime)}
                          className={`rounded-xl border px-2.5 py-2 text-xs font-semibold tabular-nums transition ${
                            active
                              ? 'border-indigo-400 bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                              : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-indigo-500/50 hover:text-white'
                          }`}
                        >
                          {slot.startTime} – {slot.endTime}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={onClose}
                  className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !selectedSlot}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Confirm New Time'
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}