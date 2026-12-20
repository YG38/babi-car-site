import { useEffect, useState } from "react";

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

export default function App() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="page">
      <header className="header">
        <h1>Babi Cars</h1>
        <p>Quality used cars — message us on Telegram for details and offers.</p>
        <a className="cta" href={TELEGRAM_URL} target="_blank" rel="noreferrer">
          Open Telegram Channel
        </a>
      </header>

      <main className="grid">
        {loading && <p className="status">Loading cars…</p>}
        {error && <p className="status error">{error}</p>}
        {!loading && !error && cars.length === 0 && (
          <p className="status">No cars found right now. Check our Telegram channel!</p>
        )}
        {cars.map((car) => (
          <article className="card" key={car.id}>
            {car.videoUrl ? (
              <video className="card-media" src={car.videoUrl} controls preload="metadata" />
            ) : car.imageUrl ? (
              <a href={car.postUrl} target="_blank" rel="noreferrer">
                <img className="card-media" src={car.imageUrl} alt={car.title} loading="lazy" />
              </a>
            ) : null}
            {car.images && car.images.length > 1 && (
              <div className="thumbs">
                {car.images.slice(1).map((src, i) => (
                  <a key={i} href={src} target="_blank" rel="noreferrer">
                    <img src={src} alt={`${car.title} ${i + 2}`} loading="lazy" />
                  </a>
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
      </main>

      <footer className="footer">
        <a href={TELEGRAM_URL} target="_blank" rel="noreferrer">
          @babiscar on Telegram
        </a>
      </footer>
    </div>
  );
}
