import express from "express";
import { plantRouter } from "./routes/plantRoutes.js";
import { wateringRouter } from "./routes/wateringRoutes.js";
import { readDatabase } from "./dao/storage.js";
import { buildDashboard } from "./utils/dashboard.js";
import { ApiError } from "./utils/errors.js";

// Create Express application
export const app = express();

// Disable Express identification header
app.disable("x-powered-by");

// Configure CORS
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Handle preflight requests
  if (req.method === "OPTIONS") return res.status(204).end();

  next();
});

// Parse incoming JSON requests
app.use(express.json({ limit: "100kb" }));

// Check server availability
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// Get dashboard data and watering statuses
app.get("/api/dashboard", (_req, res) => {
  const db = readDatabase();
  res.json(buildDashboard(db.plants, db.waterings));
});

// Register plant and watering API routes
app.use("/api/plants", plantRouter);
app.use("/api/waterings", wateringRouter);

// Handle unknown endpoints (404)
app.use((_req, _res, next) => next(new ApiError(404, "ENDPOINT_NOT_FOUND", "Endpoint not found")));

// Handle API and server errors
app.use((err, _req, res, _next) => {
  // Handle malformed JSON (400)
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
      },
    });
  }

  // Handle custom API errors
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  // Handle unexpected server errors (500)
  console.error(err);
  return res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Unexpected server error",
    },
  });
});
