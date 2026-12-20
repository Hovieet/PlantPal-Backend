// Get current date in Prague timezone
export function todayInPrague(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const part = (type) => parts.find((item) => item.type === type).value;

  return `${part("year")}-${part("month")}-${part("day")}`;
}

// Add a specified number of days to a date
export function addCalendarDays(isoDate, days) {
  const date = new Date(`${isoDate}T00:00:00.000Z`);

  date.setUTCDate(date.getUTCDate() + days);

  return date.toISOString().slice(0, 10);
}

// Generate dashboard data for all plants
export function buildDashboard(plants, waterings, today = todayInPrague()) {
  // Find the latest watering date for each plant
  const lastWateringByPlant = new Map();

  for (const record of waterings) {
    const previous = lastWateringByPlant.get(record.plantId);

    if (!previous || record.date > previous) {
      lastWateringByPlant.set(record.plantId, record.date);
    }
  }

  // Calculate watering dates and statuses
  const result = plants.map((plant) => {
    // Get the last watering date
    const lastWateringDate = lastWateringByPlant.get(plant.id) ?? null;

    // Calculate the next watering date
    const nextWateringDate = lastWateringDate ? addCalendarDays(lastWateringDate, plant.wateringInterval) : null;

    // Determine the watering status
    const wateringStatus =
      nextWateringDate === null ? "no_records" : nextWateringDate <= today ? "needs_watering" : "watered";

    // Return plant with calculated information
    return {
      ...plant,
      lastWateringDate,
      nextWateringDate,
      wateringStatus,
    };
  });

  // Return dashboard overview and statistics
  return {
    today,
    summary: {
      total: result.length,

      // Count plants that need watering
      needsWatering: result.filter((p) => p.wateringStatus === "needs_watering").length,

      // Count plants that do not need watering yet
      watered: result.filter((p) => p.wateringStatus === "watered").length,

      // Count plants without watering records
      noRecords: result.filter((p) => p.wateringStatus === "no_records").length,
    },

    // List of plants with calculated watering information
    plants: result,
  };
}
