import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Moon,
  Sparkles,
  Sun,
  Sunset,
  Ticket,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/ToastContext";
import {downloadCalendarInvite} from "../utils/calendarInvite";

function buildUpcomingDays(count = 7) {
  const days = [];
  const base = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const iso = d.toISOString().split("T")[0];
    const weekday =
      i === 0
        ? "Today"
        : i === 1
          ? "Tomorrow"
          : d.toLocaleDateString("en-US", { weekday: "short" });
    const dayNum = d.toLocaleDateString("en-US", { day: "2-digit" });
    const month = d.toLocaleDateString("en-US", { month: "short" });
    days.push({ iso, weekday, dayNum, month });
  }
  return days;
}

function groupSlotsByPeriod(slots) {
  const groups = [
    { key: "morning", label: "Morning", icon: Sun, items: [] },
    { key: "afternoon", label: "Afternoon", icon: Sunset, items: [] },
    { key: "evening", label: "Evening", icon: Moon, items: [] },
  ];

  slots.forEach((slot) => {
    const hour = Number(slot.startTime.split(":")[0]);
    if (hour < 12) groups[0].items.push(slot);
    else if (hour < 16) groups[1].items.push(slot);
    else groups[2].items.push(slot);
  });

  return groups.filter((g) => g.items.length > 0);
}

export default function ServicesPage() {
  const upcomingDays = useMemo(() => buildUpcomingDays(7), []);

  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [date, setDate] = useState(() => upcomingDays[0].iso);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [error, setError] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);

  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await api.get("/services");
        const list = res.data.services || [];
        setServices(list);
        if (list.length > 0) setSelectedServiceId(list[0]._id);
      } catch {
        setError("Could not load services");
      }
    };
    fetchServices();
  }, []);

  useEffect(() => {
    if (!selectedServiceId || !date) return;
    const loadSlots = async () => {
      setLoadingSlots(true);
      setSelectedSlot("");
      setError("");
      try {
        const res = await api.get("/appointments/availability", {
          params: { serviceId: selectedServiceId, date },
        });
        setSlots(res.data.slots || []);
      } catch {
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };
    loadSlots();
  }, [selectedServiceId, date]);

  const selectedService = services.find((s) => s._id === selectedServiceId);
  const groupedSlots = useMemo(() => groupSlotsByPeriod(slots), [slots]);

  const handleBook = async (e) => {
    e.preventDefault();
    setError("");
    setConfirmedBooking(null);

    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (!selectedSlot) {
      setError("Please select a time slot first.");
      return;
    }

    const chosenSlotObj = slots.find((s) => s.startTime === selectedSlot);

    try {
      await api.post("/appointments", {
        serviceId: selectedServiceId,
        date,
        startTime: selectedSlot,
        notes,
      });

      setConfirmedBooking({
        serviceTitle: selectedService?.title || "Appointment",
        durationMinutes: selectedService?.durationMinutes,
        price: selectedService?.price,
        date,
        startTime: selectedSlot,
        endTime: chosenSlotObj?.endTime || "",
      });

      showToast("Appointment booked! Your time slot is locked.", "success");
      setNotes("");

      const res = await api.get("/appointments/availability", {
        params: { serviceId: selectedServiceId, date },
      });
      setSlots(res.data.slots || []);
      setSelectedSlot("");
    } catch (err) {
      const msg = err.response?.data?.message || "Booking failed";
      setError(msg);
      showToast(msg, "error");
    }
  };

  return (
    <div
      className={`mx-auto max-w-4xl px-4 py-8 ${selectedSlot ? "pb-28 sm:pb-8" : ""}`}
    >
      <div className="mb-8 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" /> Instant Real-Time Scheduling
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Book Your Appointment
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Choose a service, tap a date, and lock in an open slot in seconds.
        </p>
      </div>

      {/* Confirmation Receipt Card */}
      <AnimatePresence>
        {confirmedBooking && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="mb-6 overflow-hidden rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-emerald-950/70 via-slate-900 to-slate-900 p-5 shadow-xl shadow-emerald-950/30"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Booking Confirmed
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-white">
                    {confirmedBooking.serviceTitle}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300 tabular-nums">
                    {confirmedBooking.date} • {confirmedBooking.startTime}
                    {confirmedBooking.endTime
                      ? ` – ${confirmedBooking.endTime}`
                      : ""}
                    {confirmedBooking.price !== undefined
                      ? ` • ₹${confirmedBooking.price}`
                      : ""}
                  </p>
                </div>
              </div>

              <Link
                to="/my-bookings"
                className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                View in My Bookings
                <ArrowRight className="h-3.5 w-3.5" />
                <button
                  type="button"
                  onClick={() =>
                    downloadCalendarInvite({
                      title: confirmedBooking.serviceTitle,
                      date: confirmedBooking.date,
                      startTime: confirmedBooking.startTime,
                      endTime: confirmedBooking.endTime,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Add to Calendar
                </button>
              </Link>
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleBook} className="space-y-8">
        {/* Step 1: Select Service */}
        <div>
          <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-slate-400">
            1. Select Service
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            {services.map((svc) => {
              const active = svc._id === selectedServiceId;
              return (
                <motion.button
                  key={svc._id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setSelectedServiceId(svc._id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-indigo-500 bg-indigo-500/10 shadow-lg shadow-indigo-500/10"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-white">{svc.title}</h3>
                    <span className="inline-flex items-center rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-indigo-300 tabular-nums">
                      <IndianRupee className="h-3 w-3" />
                      {svc.price}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    {svc.description || "Professional studio session"}
                  </p>
                  <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-300 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-indigo-400" />
                    {svc.durationMinutes} mins
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Interactive 7-Day Date Strip + Custom Calendar Input */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Calendar className="h-4 w-4 text-indigo-400" />
              2. Choose Date
            </label>
            <input
              type="date"
              value={date}
              min={upcomingDays[0].iso}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              aria-label="Pick custom date"
              className="rounded-lg border border-slate-700/90 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 outline-none transition focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
            {upcomingDays.map((d) => {
              const active = date === d.iso;
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => setDate(d.iso)}
                  className={`relative z-10 flex flex-col items-center rounded-xl border px-2 py-2.5 text-center transition ${
                    active
                      ? "border-indigo-400/80 text-white shadow-md shadow-indigo-500/20"
                      : "border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="selectedDateCard"
                      transition={{
                        type: "spring",
                        stiffness: 450,
                        damping: 32,
                      }}
                      className="absolute inset-0 -z-10 rounded-xl bg-indigo-600"
                    />
                  )}
                  <span className="text-[10px] font-medium uppercase tracking-wider opacity-85">
                    {d.weekday}
                  </span>
                  <span className="mt-0.5 text-base font-bold tabular-nums">
                    {d.dayNum}
                  </span>
                  <span className="text-[10px] opacity-80">{d.month}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Time-of-Day Grouped Slots */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              3. Pick an Available Time Slot
            </p>
            {!loadingSlots && slots.length > 0 && (
              <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300 tabular-nums">
                {slots.length} open
              </span>
            )}
          </div>

          {loadingSlots ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="h-10 animate-pulse rounded-xl bg-slate-800/80"
                />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 py-6 text-center text-sm text-slate-400">
              No open slots left for this date. Try another day above.
            </p>
          ) : (
            <div className="space-y-5">
              {groupedSlots.map((group) => {
                const PeriodIcon = group.icon;
                return (
                  <div key={group.key}>
                    <div className="mb-2.5 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                        <PeriodIcon className="h-3.5 w-3.5 text-indigo-400" />
                        {group.label}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {group.items.length}{" "}
                        {group.items.length === 1 ? "slot" : "slots"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {group.items.map((slot, index) => {
                        const active = selectedSlot === slot.startTime;
                        return (
                          <motion.button
                            key={slot.startTime}
                            type="button"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.015 }}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setSelectedSlot(slot.startTime)}
                            className={`relative z-10 rounded-xl border px-3 py-2.5 text-xs font-semibold tabular-nums transition ${
                              active
                                ? "border-indigo-400/80 text-white shadow-lg shadow-indigo-500/20"
                                : "border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-indigo-500/50 hover:text-white"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="activeSlotPill"
                                transition={{
                                  type: "spring",
                                  stiffness: 460,
                                  damping: 34,
                                }}
                                className="absolute inset-0 -z-10 rounded-xl bg-indigo-600"
                              />
                            )}
                            {slot.startTime} – {slot.endTime}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 4: Notes, Live Ticket Preview & Confirm Button */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
            4. Notes (Optional)
          </label>
          <input
            type="text"
            placeholder="Any stylist preference, request, or note..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500"
          />

          <AnimatePresence>
            {selectedService && selectedSlot && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 overflow-hidden"
              >
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4">
                  <div className="flex items-center justify-between border-b border-dashed border-indigo-500/25 pb-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      <Ticket className="h-3.5 w-3.5" /> Booking Summary
                    </span>
                    <span className="text-xs font-bold text-white tabular-nums">
                      ₹{selectedService.price}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200 tabular-nums">
                    <span>
                      <strong>{selectedService.title}</strong> (
                      {selectedService.durationMinutes} min)
                    </span>
                    <span className="text-indigo-200">
                      {date} •{" "}
                      <strong>
                        {selectedSlot} –{" "}
                        {
                          slots.find((s) => s.startTime === selectedSlot)
                            ?.endTime
                        }
                      </strong>
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-5 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-4 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-400">
              {selectedSlot
                ? "Your chosen slot locks immediately upon confirmation."
                : "Select an open time slot above to preview your booking ticket."}
            </p>
            <motion.button
              type="submit"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 sm:w-auto"
            >
              {isAuthenticated ? "Confirm Booking" : "Sign In to Book"}
            </motion.button>
          </div>
        </div>
      </form>

      {/* Mobile Sticky Action Bar */}
      <AnimatePresence>
        {selectedService && selectedSlot && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-800 bg-slate-950/90 px-4 py-3 backdrop-blur-xl sm:hidden"
          >
            <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">
                  {selectedService.title}
                </p>
                <p className="text-[11px] text-indigo-300 tabular-nums">
                  {selectedSlot} • ₹{selectedService.price}
                </p>
              </div>
              <button
                type="button"
                onClick={handleBook}
                className="shrink-0 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25"
              >
                {isAuthenticated ? "Confirm Booking" : "Sign In"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
