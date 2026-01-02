// import express from "express";
// import cors from "cors";
// import dotenv from "dotenv";
// import connectDB from "./config/db.js";
// import authRoutes from "./routes/authRoutes.js";
// import incomeRoutes from "./routes/incomeRoutes.js";
// import expenseRoutes from "./routes/expenseRoutes.js";
// import goalRoutes from "./routes/goalRoutes.js";
// import summaryRoutes from "./routes/summaryRoutes.js";

// dotenv.config();
// connectDB();

// const app = express();

// // Enhanced CORS configuration - FIXED for Vite (port 5173)
// app.use(
//   cors({
//     origin: function (origin, callback) {
//       if (!origin) return callback(null, true);

//      const allowedOrigins = [
//   'http://localhost:3000',
//   'http://localhost:5173',
//   'http://127.0.0.1:3000',
//   'http://127.0.0.1:5173',
//   // 👇 add your local network IP here
//   'http://192.168.1.8:5173' // Replace with your own local IP
// ];

// app.use(cors({
//   origin: function (origin, callback) {
//     if (!origin) return callback(null, true);
//     if (allowedOrigins.includes(origin)) {
//       return callback(null, true);
//     } else {
//       console.log("❌ Blocked by CORS:", origin);
//       return callback(new Error("Not allowed by CORS"), false);
//     }
//   },
//   credentials: true,
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
//   allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
// }));



// app.use(express.json());

// // Routes
// app.use("/api/auth", authRoutes);
// app.use("/api/income", incomeRoutes);
// app.use("/api/expenses", expenseRoutes);
// app.use("/api/goals", goalRoutes);
// app.use("/api/summary", summaryRoutes);

// // Health check endpoint
// app.get("/api/health", (req, res) => {
//   res.status(200).json({
//     status: "OK",
//     message: "Server is running",
//     timestamp: new Date().toISOString(),
//   });
// });

// // 404 handler
// app.use((req, res) => {
//   res.status(404).json({
//     success: false,
//     message: `Route ${req.originalUrl} not found`,
//   });
// });

// // Global error handler
// app.use((error, req, res, next) => {
//   console.error("Global Error Handler:", error);
//   res.status(500).json({
//     success: false,
//     message: "Internal server error",
//     error:
//       process.env.NODE_ENV === "development"
//         ? error.message
//         : "Something went wrong",
//   });
// });

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, "0.0.0.0", () =>
//   console.log(`✅ Server running on port ${PORT}`)
// );


// import express from "express";
// import cors from "cors";
// import dotenv from "dotenv";
// import connectDB from "./config/db.js";
// import authRoutes from "./routes/authRoutes.js";
// import incomeRoutes from "./routes/incomeRoutes.js";
// import expenseRoutes from "./routes/expenseRoutes.js";
// import goalRoutes from "./routes/goalRoutes.js";
// import summaryRoutes from "./routes/summaryRoutes.js";

// dotenv.config();
// connectDB();

// const app = express();

// // ✅ Dynamic CORS configuration
// const allowedOrigins = [
//   "http://localhost:3000",
//   "http://localhost:5173",
//   "http://127.0.0.1:3000",
//   "http://127.0.0.1:5173",
//   "http://192.168.31.229:5173/" 
// ];

// app.use(
//   cors({
//     origin: function (origin, callback) {
//       console.log("🌍 Request Origin:", origin);

//       // Always allow no-origin requests (mobile, curl, Postman)
//       if (!origin) return callback(null, true);

//       // In development, allow everything (mobile access works)
//       if (process.env.NODE_ENV === "development") {
//         return callback(null, true);
//       }

//       // In production, restrict to known origins
//       if (allowedOrigins.includes(origin)) {
//         return callback(null, true);
//       }

//       console.log("❌ Blocked by CORS:", origin);
//       return callback(new Error("Not allowed by CORS"), false);
//     },
//     credentials: true,
//     methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
//     allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
//   })
// );

// app.use(express.json());

// // ✅ Routes
// app.use("/api/auth", authRoutes);
// app.use("/api/income", incomeRoutes);
// app.use("/api/expenses", expenseRoutes);
// app.use("/api/goals", goalRoutes);
// app.use("/api/summary", summaryRoutes);

// // ✅ Health check
// app.get("/api/health", (req, res) => {
//   res.status(200).json({
//     status: "OK",
//     message: "Server is running",
//     timestamp: new Date().toISOString(),
//   });
// });

// // ✅ 404 handler
// app.use((req, res) => {
//   res.status(404).json({
//     success: false,
//     message: `Route ${req.originalUrl} not found`,
//   });
// });

// // ✅ Global error handler
// app.use((error, req, res, next) => {
//   console.error("Global Error Handler:", error);
//   res.status(500).json({
//     success: false,
//     message: "Internal server error",
//     error:
//       process.env.NODE_ENV === "development"
//         ? error.message
//         : "Something went wrong",
//   });
// });

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, "0.0.0.0", () =>
//   console.log(`✅ Server running on port ${PORT}`)
// );


// mobile testing

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import incomeRoutes from "./routes/incomeRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import goalRoutes from "./routes/goalRoutes.js";
import summaryRoutes from "./routes/summaryRoutes.js";

dotenv.config();
connectDB();

const app = express();

// ✅ Get your local IP dynamically (for convenience)
import os from "os";
const networkInterfaces = os.networkInterfaces();
let localIP = "localhost";
for (const iface of Object.values(networkInterfaces)) {
  for (const config of iface) {
    if (config.family === "IPv4" && !config.internal) {
      localIP = config.address;
      break;
    }
  }
}

// ✅ Allowed Origins (localhost + local IP)
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
  `http://${localIP}:5173`,
];

// ✅ Dynamic & Developer-Friendly CORS Configuration
app.use(
  cors({
    origin: function (origin, callback) {
      console.log("🌍 Request Origin:", origin);

      // Allow requests with no origin (mobile, curl, Postman)
      if (!origin) return callback(null, true);

      // In development, allow all for easier testing
      if (process.env.NODE_ENV === "development") {
        return callback(null, true);
      }

      // Check if origin is allowed
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log("❌ Blocked by CORS:", origin);
      return callback(new Error("Not allowed by CORS"), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

app.use(express.json());

// ✅ Routes
app.use("/api/auth", authRoutes);
app.use("/api/income", incomeRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/summary", summaryRoutes);

// ✅ Health Check Endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Server is running",
    localIP,
    timestamp: new Date().toISOString(),
  });
});

// ✅ 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// ✅ Global Error Handler
app.use((error, req, res, next) => {
  console.error("Global Error Handler:", error);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    error:
      process.env.NODE_ENV === "development"
        ? error.message
        : "Something went wrong",
  });
});

// ✅ Start Server on all network interfaces
const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Server running on:`);
  console.log(`   → Local:   http://localhost:${PORT}`);
  console.log(`   → Network: http://${localIP}:${PORT}`);
});
