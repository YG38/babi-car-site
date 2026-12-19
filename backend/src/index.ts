import express from "express";
import cors from "cors";
import { fetchCars } from "./scraper";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/cars", async (_req, res) => {
  try {
    const cars = await fetchCars();
    res.json({ cars });
  } catch (err) {
    console.error("Failed to fetch cars:", err);
    res.status(502).json({ error: "Failed to fetch cars from Telegram channel" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
});
