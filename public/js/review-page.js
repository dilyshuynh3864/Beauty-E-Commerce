import { getReviews } from "./review.js";

window.addEventListener("DOMContentLoaded", async () => {
  const reviews = await getReviews();
  if (!reviews) return;
  const section = document.querySelector(".reviews-comments-section");
  if (!section) return;

  // Remove static comments
  section.querySelectorAll(".comment-card").forEach((card) => card.remove());

  // Render reviews from JSON
  reviews.forEach((review) => {
    const card = document.createElement("div");
    card.className = "comment-card";
    card.innerHTML = `
            <span class="comment-user">@${review.user}</span>
            <span class="comment-text">${review.text}</span>
            <span class="comment-date">${review.date}</span>
            <div class="comment-rating">${"⭐".repeat(
              review.rating
            )}${"☆".repeat(5 - review.rating)}</div>
        `;
    section.insertBefore(card, section.querySelector(".view-all-reviews-btn"));
  });
});
