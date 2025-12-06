// Example usage for fetching reviews
import { fetchData } from "./fetchData.js";

const REVIEWS_PATH = "/public/data/reviews.json";

export async function getReviews() {
  return await fetchData(REVIEWS_PATH);
}
