import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleGetAlarms, handleGetRecentAlarms } from "./routes/alarms";
import { handleGetUnitStatus, handleGetUnitKPIs, handleGetUnitAlarms } from "./routes/units";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "pong";
    res.json({ message: ping });
  });

  // Database connection test endpoint
  app.get("/api/test-db", async (_req, res) => {
    try {
      const { testDatabaseConnection } = await import("./config/database");
      const isConnected = await testDatabaseConnection();

      if (isConnected) {
        res.json({
          status: "connected",
          message: "Database connection successful",
          timestamp: new Date().toISOString()
        });
      } else {
        res.status(500).json({
          status: "disconnected",
          message: "Database connection failed",
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Database test error:', error);
      res.status(500).json({
        status: "error",
        message: error instanceof Error ? error.message : 'Database test failed',
        timestamp: new Date().toISOString()
      });
    }
  });

  app.get("/api/demo", handleDemo);

  // Alarm routes
  app.get("/api/alarms", handleGetAlarms);
  app.get("/api/alarms/recent", handleGetRecentAlarms);

  // Unit routes
  app.get("/api/units/:unitId/status", handleGetUnitStatus);
  app.get("/api/units/:unitId/kpis", handleGetUnitKPIs);
  app.get("/api/units/:unitId/alarms", handleGetUnitAlarms);

  // Error handling middleware
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Express server error:', err);
    res.status(500).json({
      error: 'Internal server error',
      message: err.message,
      timestamp: new Date().toISOString()
    });
  });

  return app;
}

// Start the server if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createServer();
  const port = process.env.PORT || 3000;

  app.listen(port, () => {
    console.log(`🚀 Express server running on port ${port}`);
    console.log(`🔧 API endpoints available at http://localhost:${port}/api`);
  });
}
