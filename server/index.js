import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { mountHealthRoutes, requireDatabase, startDatabase } from "./database.js";

import authRoutes       from "./routes/auth.js";
import personalRoutes   from "./routes/personal.js";
import skillsRoutes     from "./routes/skills.js";
import experienceRoutes from "./routes/experience.js";
import projectsRoutes   from "./routes/projects.js";
import messagesRoutes   from "./routes/messages.js";

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: [
    "http://localhost:5173",   // Vite dev server
    "http://localhost:4173",   // Vite preview
    "https://humaissoftneer.vercel.app", // production portfolio
  ],
  credentials: true,
}));
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────
mountHealthRoutes(app);
app.use("/api", requireDatabase);
app.use("/api/auth",       authRoutes);
app.use("/api/personal",   personalRoutes);
app.use("/api/skills",     skillsRoutes);
app.use("/api/experience", experienceRoutes);
app.use("/api/projects",   projectsRoutes);
app.use("/api/messages",   messagesRoutes);

// Root route
app.get("/", (req, res) => {
  res.json({ message: "Humais Portfolio API is running 🚀" });
});

// ── Stats endpoint (dashboard overview) ──────────────────────────────────────
app.get("/api/stats", async (req, res) => {
  try {
    const [projects, skills, experience, messages, unread] = await Promise.all([
      mongoose.model("Project").countDocuments(),
      mongoose.model("Skill").countDocuments(),
      mongoose.model("Experience").countDocuments(),
      mongoose.model("Message").countDocuments(),
      mongoose.model("Message").countDocuments({ read: false }),
    ]);
    res.json({ projects, skills, experience, messages, unread });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const server = app.listen(PORT, "0.0.0.0", () => {
  console.info(`Portfolio API listening on port ${server.address().port}`);
  void startDatabase();
});
