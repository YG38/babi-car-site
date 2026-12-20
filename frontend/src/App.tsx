import { useEffect, useMemo, useRef, useState, type TouchEvent } from "react";

interface Car {
  id: string;
  title: string;
  description: string;
  price?: string;
  imageUrl?: string;
  images?: string[];
  videoUrl?: string;
  postUrl: string;
  postedAt?: string;
}

const API_URL = import.meta.env.VITE_API_URL || "";
const TELEGRAM_URL = "https://t.me/babiscar";

function allImages(car: Car): string[] {
  return car.images ?? (car.imageUrl ? [car.imageUrl] : []);
}

export default function App() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [lightbox, setLightbox] = useState<{ images: string[]; index: number; title: string } | null>(null);
  const touchX = useRef<number | null>(null);

  const lightboxStep = (dir: 1 | -1) =>
    setLightbox((lb) =>
      lb ? { ...lb, index: (lb.index + dir + lb.images.length) % lb.images.length } : lb
    );

  const onTouchStart = (e: TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (touchX.current === null || !lightbox || lightbox.images.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 40) lightboxStep(dx < 0 ? 1 : -1);
  };

  useEffect(() => {
    fetch(`${API_URL}/api/cars`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load cars");
        return res.json();
      })
      .then((data) => setCars(data.cars || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cars;
    return cars.filter((c) => `${c.title} ${c.description}`.toLowerCase().includes(q));
  }, [cars, query]);

  const openLightbox = (car: Car, index = 0) => {
    const images = allImages(car);
    if (images.length) setLightbox({ images, index, title: car.title });
  };

  return (
    <div className="page">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />

      <header className="nav">
        <div className="logo">
          <span className="logo-mark">B</span>
          <span>Babi Cars</span>
        </div>
        <a className="nav-cta" href={TELEGRAM_URL} target="_blank" rel="noreferrer">
          Telegram
        </a>
      </header>

      <section className="hero">
        <p className="hero-badge">● Live from our Telegram channel</p>
        <h1>
          Find your <span className="gradient-text">perfect ride</span>
        </h1>
        <p className="hero-sub">
          Handpicked cars, straight from Babi. Browse the inventory below or message us on
          Telegram for prices and details.
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary" href={TELEGRAM_URL} target="_blank" rel="noreferrer">
            Chat on Telegram
          </a>
          <a className="btn btn-ghost" href="#inventory">
            Browse cars
          </a>
        </div>
        {!loading && !error && (
          <div className="hero-stats">
            <div className="stat">
              <strong>{cars.length}</strong>
              <span>cars listed</span>
            </div>
            <div className="stat-divider" />
            <div className="stat">
              <strong>{cars.reduce((n, c) => n + allImages(c).length, 0)}</strong>
              <span>photos</span>
            </div>
            <div className="stat-divider" />
            <div className="stat">
              <strong>{cars.filter((c) => c.videoUrl).length}</strong>
              <span>videos</span>
            </div>
          </div>
        )}
      </section>

      <section className="inventory" id="inventory">
        <div className="inventory-head">
          <h2>Inventory</h2>
          {!loading && !error && (
            <input
              className="search"
              type="search"
              placeholder="Search make, model, year…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
        </div>

        <div className="grid">
          {loading &&
            Array.from({ length: 6 }).map((_, i) => <div key={i} className="card skeleton" />)}
          {error && <p className="status error">{error} — check back soon or visit our Telegram.</p>}
          {!loading && !error && filtered.length === 0 && (
            <p className="status">
              {query ? "No cars match your search." : "No cars right now — check our Telegram channel!"}
            </p>
          )}
          {filtered.map((car, i) => (
            <article
              className="card"
              key={car.id}
              style={{ animationDelay: `${Math.min(i * 60, 600)}ms` }}
            >
              {car.videoUrl ? (
                <video className="card-media" src={car.videoUrl} controls preload="metadata" />
              ) : car.imageUrl ? (
                <button
                  className="card-media-btn"
                  onClick={() => openLightbox(car, 0)}
                  aria-label={`View photos of ${car.title}`}
                >
                  <img className="card-media" src={car.imageUrl} alt={car.title} loading="lazy" />
                  {allImages(car).length > 1 && (
                    <span className="media-count">{allImages(car).length} photos</span>
                  )}
                </button>
              ) : null}
              {allImages(car).length > 1 && (
                <div className="thumbs">
                  {allImages(car)
                    .slice(1, 5)
                    .map((src, i) => (
                      <button key={i} onClick={() => openLightbox(car, i + 1)} aria-label="View photo">
                        <img src={src} alt="" loading="lazy" />
                      </button>
                    ))}
                </div>
              )}
              <div className="card-body">
                <h2>{car.title}</h2>
                {car.price && <span className="price">{car.price}</span>}
                <p className="desc">{car.description}</p>
                <a className="card-link" href={car.postUrl} target="_blank" rel="noreferrer">
                  View on Telegram →
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {lightbox && (
        <div
          className="lightbox"
          onClick={() => setLightbox(null)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button className="lightbox-close" onClick={() => setLightbox(null)} aria-label="Close">
            ✕
          </button>
          {lightbox.images.length > 1 && (
            <button
              className="lightbox-nav prev"
              onClick={(e) => {
                e.stopPropagation();
                lightboxStep(-1);
              }}
            >
              ‹
            </button>
          )}
          <img
            className="lightbox-img"
            src={lightbox.images[lightbox.index]}
            alt={lightbox.title}
            onClick={(e) => e.stopPropagation()}
          />
          {lightbox.images.length > 1 && (
            <button
              className="lightbox-nav next"
              onClick={(e) => {
                e.stopPropagation();
                lightboxStep(1);
              }}
            >
              ›
            </button>
          )}
          <div className="lightbox-bar">
            <span>{lightbox.title}</span>
            <span>
              {lightbox.index + 1} / {lightbox.images.length}
            </span>
          </div>
        </div>
      )}

      <footer className="footer">
        <a href={TELEGRAM_URL} target="_blank" rel="noreferrer">
          @babiscar on Telegram
        </a>
      </footer>
    </div>
  );
}
