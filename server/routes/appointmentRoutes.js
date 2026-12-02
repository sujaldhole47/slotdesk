import express from "express";
import Appointment from "../models/Appointment.js";
import Service from "../models/Service.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";
import {
  getAvailableSlots,
  hasTimeOverlap,
  minutesToTime,
  timeToMinutes,
} from "../utils/timeSlots.js";
import BlockedDate from "../models/BlockedDate.js";

const router = express.Router();

// GET /api/appointments/availability?serviceId=...&date=YYYY-MM-DD
router.get("/availability", async (req, res) => {
  try {
    const { serviceId, date } = req.query;

    if (!serviceId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      return res.status(400).json({
        message:
          "Valid serviceId and date (YYYY-MM-DD) query params are required",
      });
    }

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      return res.status(404).json({ message: "Active service not found" });
    }

    // Active bookings block time slots; cancelled bookings free them up
    const bookedAppointments = await Appointment.find({
      date: String(date),
      status: { $in: ["pending", "confirmed"] },
    }).select("startTime endTime");

    const slots = getAvailableSlots({
      durationMinutes: service.durationMinutes,
      bookedAppointments,
    });

    const isBlocked = await BlockedDate.exists({ date: String(date) });
    if (isBlocked) {
      return res.status(200).json({
        date: String(date),
        serviceId: service._id,
        durationMinutes: service.durationMinutes,
        blocked: true,
        slots: [],
      });
    }

    return res.status(200).json({
      date: String(date),
      serviceId: service._id,
      durationMinutes: service.durationMinutes,
      slots,
    });
  } catch (error) {
    console.error("Availability error:", error);
    return res
      .status(500)
      .json({ message: "Failed to check slot availability" });
  }
});

// POST /api/appointments (authenticated customer or admin)
router.post("/", protect, async (req, res) => {
  try {
    const { serviceId, date, startTime, notes } = req.body || {};

    if (!serviceId || !date || !startTime) {
      return res.status(400).json({
        message: "serviceId, date, and startTime are required",
      });
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^([01]\d|2[0-3]):([0-5]\d)$/.test(startTime)
    ) {
      return res.status(400).json({
        message: "Invalid date (YYYY-MM-DD) or startTime (HH:mm) format",
      });
    }

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      return res
        .status(404)
        .json({ message: "Selected service is unavailable" });
    }

    const startMin = timeToMinutes(startTime);
    const endMin = startMin + service.durationMinutes;
    const workOpenMin = timeToMinutes("09:00");
    const workCloseMin = timeToMinutes("18:00");

    if (startMin < workOpenMin || endMin > workCloseMin) {
      return res.status(400).json({
        message: "Appointment must fall within business hours (09:00 - 18:00)",
      });
    }

    const existingActive = await Appointment.find({
      date,
      status: { $in: ["pending", "confirmed"] },
    }).select("startTime endTime");

    const isConflict = existingActive.some((appt) =>
      hasTimeOverlap(
        startMin,
        endMin,
        timeToMinutes(appt.startTime),
        timeToMinutes(appt.endTime),
      ),
    );

    if (isConflict) {
      return res.status(409).json({
        message:
          "This time slot conflicts with an existing booking. Please choose another slot.",
      });
    }

    const appointment = await Appointment.create({
      customerId: req.user._id,
      serviceId: service._id,
      date,
      startTime,
      endTime: minutesToTime(endMin),
      status: "pending",
      notes: notes ? String(notes).trim() : "",
    });

    const populated = await appointment.populate([
      { path: "serviceId", select: "title durationMinutes price" },
      { path: "customerId", select: "name email" },
    ]);

    return res.status(201).json({ appointment: populated });
  } catch (error) {
    console.error("Create appointment error:", error);
    return res
      .status(400)
      .json({ message: error.message || "Failed to book appointment" });
  }
  const isDateBlocked = await BlockedDate.exists({ date });
  if (isDateBlocked) {
    return res
      .status(400)
      .json({ message: "Bookings are closed on this selected date." });
  }
});

// PATCH /api/appointments/:id/reschedule (owner or admin)
router.patch("/:id/reschedule", protect, async (req, res) => {
  try {
    const { date, startTime } = req.body || {};

    if (!date || !startTime) {
      return res
        .status(400)
        .json({ message: "New date and startTime are required." });
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^([01]\d|2[0-3]):([0-5]\d)$/.test(startTime)
    ) {
      return res.status(400).json({
        message: "Invalid date (YYYY-MM-DD) or startTime (HH:mm) format",
      });
    }

    const appointment = await Appointment.findById(req.params.id).populate(
      "serviceId",
      "title durationMinutes price",
    );
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found." });
    }

    const isOwner =
      appointment.customerId.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Not authorized to reschedule this booking." });
    }

    if (
      appointment.status === "cancelled" ||
      appointment.status === "completed"
    ) {
      return res
        .status(400)
        .json({
          message: "Completed or cancelled bookings cannot be rescheduled.",
        });
    }

    const duration = appointment.serviceId?.durationMinutes || 30;
    const startMin = timeToMinutes(startTime);
    const endMin = startMin + duration;

    if (startMin < timeToMinutes("09:00") || endMin > timeToMinutes("18:00")) {
      return res.status(400).json({
        message: "Appointment must fall within business hours (09:00 - 18:00)",
      });
    }

    const existingActive = await Appointment.find({
      _id: { $ne: appointment._id },
      date,
      status: { $in: ["pending", "confirmed"] },
    }).select("startTime endTime");

    const isConflict = existingActive.some((other) =>
      hasTimeOverlap(
        startMin,
        endMin,
        timeToMinutes(other.startTime),
        timeToMinutes(other.endTime),
      ),
    );

    if (isConflict) {
      return res.status(409).json({
        message: "That time slot was just taken. Please pick another slot.",
      });
    }

    appointment.date = date;
    appointment.startTime = startTime;
    appointment.endTime = minutesToTime(endMin);
    await appointment.save();

    const populated = await appointment.populate([
      { path: "serviceId", select: "title durationMinutes price" },
      { path: "customerId", select: "name email" },
    ]);

    return res.status(200).json({ appointment: populated });
  } catch (error) {
    console.error("Reschedule appointment error:", error);
    return res
      .status(400)
      .json({ message: error.message || "Failed to reschedule appointment" });
  }
});

// GET /api/appointments/my (logged-in user's bookings)
router.get("/my", protect, async (req, res) => {
  try {
    const appointments = await Appointment.find({ customerId: req.user._id })
      .populate("serviceId", "title durationMinutes price")
      .sort({ date: 1, startTime: 1 });

    return res.status(200).json({ appointments });
  } catch (error) {
    console.error("My appointments error:", error);
    return res
      .status(500)
      .json({ message: "Failed to load your appointments" });
  }
});

// GET /api/appointments (admin only: all bookings, optional ?status=...)
router.get("/", protect, authorize("admin"), async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = String(req.query.status);
    }

    const appointments = await Appointment.find(filter)
      .populate("serviceId", "title durationMinutes price")
      .populate("customerId", "name email")
      .sort({ date: 1, startTime: 1 });

    return res.status(200).json({ appointments });
  } catch (error) {
    console.error("Admin appointments error:", error);
    return res.status(500).json({ message: "Failed to load appointments" });
  }
});

// PATCH /api/appointments/:id/status (owner can cancel; admin can set any valid status)
router.patch("/:id/status", protect, async (req, res) => {
  try {
    const { status } = req.body || {};
    const validStatuses = ["pending", "confirmed", "completed", "cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid appointment status" });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const isAdmin = req.user.role === "admin";
    const isOwner =
      appointment.customerId.toString() === req.user._id.toString();

    if (!isAdmin && !isOwner) {
      return res
        .status(403)
        .json({ message: "Not authorized to update this appointment" });
    }

    if (!isAdmin && status !== "cancelled") {
      return res.status(403).json({
        message: "Customers can only cancel their own appointments",
      });
    }

    appointment.status = status;
    await appointment.save();

    const populated = await appointment.populate([
      { path: "serviceId", select: "title durationMinutes price" },
      { path: "customerId", select: "name email" },
    ]);

    return res.status(200).json({ appointment: populated });
  } catch (error) {
    console.error("Update appointment status error:", error);
    return res
      .status(400)
      .json({ message: error.message || "Failed to update status" });
  }
});

export default router;
