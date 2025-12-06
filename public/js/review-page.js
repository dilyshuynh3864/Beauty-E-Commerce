import { fetchData } from "./fetchData.js";

window.addEventListener("DOMContentLoaded", async () => {
  // Fetch all data
  const [reviews, users, products] = await Promise.all([
    fetchData("/public/data/reviews.json"),
    fetchData("/public/data/users.json"),
    fetchData("/public/data/products.json"),
  ]);
  if (!reviews || !users || !products) return;

  // For demo, pick the first product reviewed
  const productId = reviews[0]?.productId;
  const product = products.find((p) => p.productId === productId);
  if (!product) return;

  // Render product info
  document.querySelector(".product-title").textContent = product.name;
  document.querySelector(".product-price").textContent = `$ ${product.price}`;
  document.querySelector(".product-description").textContent =
    product.description;
  const img = document.querySelector(".product-image-container img");
  if (product.imageUrls && product.imageUrls.length > 0) {
    img.src = product.imageUrls[0];
  }

  // Filter reviews for this product
  const productReviews = reviews.filter((r) => r.productId === productId);

  // Calculate average rating
  const avgRating = productReviews.length
    ? (
        productReviews.reduce((sum, r) => sum + r.rating, 0) /
        productReviews.length
      ).toFixed(1)
    : "-";
  document.querySelector(
    ".rating-display"
  ).textContent = `Rating: ${"⭐".repeat(Math.round(avgRating))}${"☆".repeat(
    5 - Math.round(avgRating)
  )} (${avgRating}/5)`;

  // Remove static comments
  const section = document.querySelector(".reviews-comments-section");
  section.querySelectorAll(".comment-card").forEach((card) => card.remove());

  // Render reviews
  productReviews.forEach((review) => {
    const user = users.find((u) => u.userId === review.userId);
    const card = document.createElement("div");
    card.className = "comment-card";
    card.innerHTML = `
      <span class="comment-user">@${user ? user.username : "unknown"}</span>
      <span class="comment-text">${review.reviewText}</span>
      <span class="comment-date">${review.timestamp.split(" ")[0]}</span>
      <div class="comment-rating">${"⭐".repeat(review.rating)}${"☆".repeat(
      5 - review.rating
    )}</div>
    `;
    section.insertBefore(card, section.querySelector(".view-all-reviews-btn"));
  });
});
