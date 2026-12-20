/**
 * Custom API error class.
 * Stores the HTTP status code, error code, and error message.
 */
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * Validates that dtoIn is a JSON object.
 */
export function assertPlainObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    // ERROR: INVALID_INPUT (400)
    // The request body is missing or is not a valid JSON object.
    throw new ApiError(400, "INVALID_INPUT", "Request body must be a JSON object");
  }
}

/**
 * Checks that dtoIn contains only supported attributes.
 */
export function validateKeys(value, expectedKeys) {
  const extra = Object.keys(value).filter((key) => !expectedKeys.includes(key));

  if (extra.length) {
    // ERROR: INVALID_INPUT (400)
    // DtoIn contains unsupported attributes.
    throw new ApiError(400, "INVALID_INPUT", `Unsupported field(s): ${extra.join(", ")}`);
  }
}

/**
 * Validates input data for creating or updating a plant.
 */
export function validatePlantInput(input) {
  assertPlainObject(input);
  validateKeys(input, ["name", "wateringInterval"]);

  if (typeof input.name !== "string" || input.name.trim().length < 1 || input.name.trim().length > 80) {
    // ERROR: INVALID_INPUT (400)
    // Plant name is missing, empty, or longer than 80 characters.
    throw new ApiError(400, "INVALID_INPUT", "name must contain 1–80 non-whitespace characters");
  }

  if (!Number.isInteger(input.wateringInterval) || input.wateringInterval < 1 || input.wateringInterval > 365) {
    // ERROR: INVALID_INPUT (400)
    // Watering interval must be a whole number between 1 and 365 days.
    throw new ApiError(400, "INVALID_INPUT", "wateringInterval must be an integer between 1 and 365");
  }

  // Return validated plant data.
  return {
    name: input.name.trim(),
    wateringInterval: input.wateringInterval,
  };
}

/**
 * Validates input data for creating or updating a watering record.
 */
export function validateWateringInput(input, today) {
  assertPlainObject(input);
  validateKeys(input, ["plantId", "date"]);

  if (typeof input.plantId !== "string" || !input.plantId.trim()) {
    // ERROR: INVALID_INPUT (400)
    // Plant ID is missing, empty, or not a string.
    throw new ApiError(400, "INVALID_INPUT", "plantId is required");
  }

  if (typeof input.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    // ERROR: INVALID_INPUT (400)
    // Watering date is missing or does not use YYYY-MM-DD format.
    throw new ApiError(400, "INVALID_INPUT", "date must use YYYY-MM-DD format");
  }

  const parsed = new Date(`${input.date}T00:00:00.000Z`);

  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input.date) {
    // ERROR: INVALID_INPUT (400)
    // The provided date does not exist in the calendar.
    // Example: 2026-02-30.
    throw new ApiError(400, "INVALID_INPUT", "date must be a valid calendar date");
  }

  if (input.date > today) {
    // ERROR: INVALID_INPUT (400)
    // Watering records cannot be created with a future date.
    throw new ApiError(400, "INVALID_INPUT", "Watering date cannot be in the future");
  }

  // Return validated watering data.
  return {
    plantId: input.plantId,
    date: input.date,
  };
}
