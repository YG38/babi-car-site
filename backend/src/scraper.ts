import axios from "axios";
import * as cheerio from "cheerio";
import { Car } from "./types";

const CHANNEL = process.env.TELEGRAM_CHANNEL || "babiscar";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

let cache: { cars: Car[]; fetchedAt: number } | null = null;

const CURRENCY = String.raw`(?:\$|₪|USD|NIS|ETB|Birr|BR|ብር)`;
const AMOUNT = String.raw`([\d,]+(?:\.\d+)?)`;
const PRICE_PATTERNS: { re: RegExp; keyword: boolean }[] = [
  { re: new RegExp(`${CURRENCY}\\s*${AMOUNT}`, "i"), keyword: false },
  { re: new RegExp(`${AMOUNT}\\s*${CURRENCY}`, "i"), keyword: false },
  {
    re: new RegExp(`(?:price|cash|total)\\s*[:\\-–]?\\s*${AMOUNT}\\s*(${CURRENCY})?`, "i"),
    keyword: true,
  },
];

function extractPrice(text: string): string | undefined {
  for (const { re, keyword } of PRICE_PATTERNS) {
    const match = text.match(re);
    if (!match) continue;
    // Skip phone-number-like values (9+ digits with no separators)
    if (match[1].replace(/\D/g, "").length >= 9) continue;
    if (!keyword) return match[0].trim();
    // Keyword match without explicit currency — this channel prices in Birr
    const currency = match[2] ? ` ${match[2].trim()}` : " Birr";
    return `${match[1].trim()}${currency}`;
  }
  return undefined;
}

function extractTitle(text: string): string {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  // First non-empty line is usually the title
  return lines[0]?.slice(0, 120) || "Car for sale";
}

const MAX_PAGES = 20; // ~20 posts per page → up to ~400 listings

function parsePage(html: string): { cars: Car[]; oldestId: number | null } {
  const $ = cheerio.load(html);
  const cars: Car[] = [];
  let oldestId: number | null = null;

  $(".tgme_widget_message").each((_, el) => {
    const $el = $(el);
    const postId = $el.attr("data-post") || "";
    const numId = parseInt(postId.split("/").pop() || "", 10);
    if (!isNaN(numId) && (oldestId === null || numId < oldestId)) oldestId = numId;
    const text = $el.find(".tgme_widget_message_text").text().trim();
    // Telegram preview renders photos as CSS background-image on the wrap, not <img>
    const images = $el
      .find(".tgme_widget_message_photo_wrap")
      .map((_, wrap) => {
        const style = $(wrap).attr("style") || "";
        const bg = style.match(/url\(['"]?([^'")]+)/);
        if (bg) return bg[1];
        return $(wrap).find("img").first().attr("src");
      })
      .get()
      .filter((src): src is string => Boolean(src));
    const videoWrap = $el.find(".tgme_widget_message_video").first();
    const videoEl = videoWrap.find("video").first();
    const videoUrl =
      videoEl.find("source").first().attr("src") ||
      videoEl.attr("src") ||
      $el.find(".tgme_widget_message_video_file").first().attr("href") ||
      undefined;
    if (images.length === 0 && videoWrap.length) {
      const poster = videoEl.attr("poster");
      const style = videoWrap.attr("style") || "";
      const bg = style.match(/url\(['"]?([^'")]+)/);
      const thumb = poster || (bg && bg[1]);
      if (thumb) images.push(thumb);
    }
    const uniqueImages = [...new Set(images)];
    const date = $el.find("time").attr("datetime");

    // Skip service messages / empty posts
    if (!text && uniqueImages.length === 0 && !videoUrl) return;

    cars.push({
      id: postId || String(cars.length),
      title: extractTitle(text),
      description: text.slice(0, 500),
      price: extractPrice(text),
      imageUrl: uniqueImages[0],
      images: uniqueImages.length > 1 ? uniqueImages : undefined,
      videoUrl,
      postUrl: `https://t.me/${CHANNEL}/${postId.split("/").pop() || ""}`,
      postedAt: date || undefined,
    });
  });

  return { cars, oldestId };
}

async function fetchPage(before?: number): Promise<string> {
  const url = `https://t.me/s/${CHANNEL}${before ? `?before=${before}` : ""}`;
  const { data } = await axios.get<string>(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    },
    timeout: 15000,
  });
  return data;
}

export async function fetchCars(): Promise<Car[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.cars;
  }

  const cars: Car[] = [];
  const seen = new Set<string>();
  let before: number | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    if (page > 0) await new Promise((r) => setTimeout(r, 300));
    const { cars: pageCars, oldestId } = parsePage(await fetchPage(before));
    let added = 0;
    for (const car of pageCars) {
      if (!seen.has(car.id)) {
        seen.add(car.id);
        cars.push(car);
        added++;
      }
    }
    // Stop when a page yields nothing new or there's no older cursor
    if (added === 0 || oldestId === null) break;
    before = oldestId;
  }

  // Newest posts first (Telegram preview renders oldest -> newest)
  cars.reverse();

  cache = { cars, fetchedAt: Date.now() };
  return cars;
}
