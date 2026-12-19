import axios from "axios";
import * as cheerio from "cheerio";
import { Car } from "./types";

const CHANNEL = process.env.TELEGRAM_CHANNEL || "babiscar";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

let cache: { cars: Car[]; fetchedAt: number } | null = null;

function extractPrice(text: string): string | undefined {
  const match = text.match(/(?:\$|₪|USD|NIS|ש"ח)\s?[\d,]+(?:\.\d+)?|[\d,]+(?:\.\d+)?\s?(?:\$|₪|USD|NIS|ש"ח)/i);
  return match ? match[0].trim() : undefined;
}

function extractTitle(text: string): string {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  // First non-empty line is usually the title
  return lines[0]?.slice(0, 120) || "Car for sale";
}

export async function fetchCars(): Promise<Car[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.cars;
  }

  const url = `https://t.me/s/${CHANNEL}`;
  const { data } = await axios.get<string>(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    },
    timeout: 15000,
  });

  const $ = cheerio.load(data);
  const cars: Car[] = [];

  $(".tgme_widget_message").each((_, el) => {
    const $el = $(el);
    const postId = $el.attr("data-post") || "";
    const text = $el.find(".tgme_widget_message_text").text().trim();
    const img = $el.find(".tgme_widget_message_photo_wrap img").first().attr("src");
    const date = $el.find("time").attr("datetime");

    // Skip service messages / empty posts
    if (!text && !img) return;

    cars.push({
      id: postId || String(cars.length),
      title: extractTitle(text),
      description: text.slice(0, 500),
      price: extractPrice(text),
      imageUrl: img || undefined,
      postUrl: `https://t.me/${CHANNEL}/${postId.split("/").pop() || ""}`,
      postedAt: date || undefined,
    });
  });

  // Newest posts first (Telegram preview renders oldest -> newest)
  cars.reverse();

  cache = { cars, fetchedAt: Date.now() };
  return cars;
}
