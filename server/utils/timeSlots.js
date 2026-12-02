export const timeToMinutes = (hhmm) => {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
};

export const minutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

export const hasTimeOverlap = (startA, endA, startB, endB) => {
  return startA < endB && endA > startB;
};

export const getAvailableSlots = ({
  durationMinutes,
  bookedAppointments,
  workStart = '09:00',
  workEnd = '18:00',
  stepMinutes = 30,
}) => {
  const openMin = timeToMinutes(workStart);
  const closeMin = timeToMinutes(workEnd);

  const busyIntervals = bookedAppointments.map((appt) => ({
    start: timeToMinutes(appt.startTime),
    end: timeToMinutes(appt.endTime),
  }));

  const availableSlots = [];

  for (let candidateStart = openMin; candidateStart + durationMinutes <= closeMin; candidateStart += stepMinutes) {
    const candidateEnd = candidateStart + durationMinutes;

    const conflicts = busyIntervals.some((busy) =>
      hasTimeOverlap(candidateStart, candidateEnd, busy.start, busy.end)
    );

    if (!conflicts) {
      availableSlots.push({
        startTime: minutesToTime(candidateStart),
        endTime: minutesToTime(candidateEnd),
      });
    }
  }

  return availableSlots;
};

// We are at time slot