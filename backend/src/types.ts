export interface Car {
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
