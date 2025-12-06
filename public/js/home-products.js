import { fetchData } from "./fetchData.js";

window.addEventListener("DOMContentLoaded", async () => {
  const products = await fetchData("/data/products.json");
  if (!products) return;

  // Find the products grid containers
  const productsGrids = document.querySelectorAll(".products-grid");
  if (!productsGrids.length) return;

  // Clear all static product cards
  productsGrids.forEach((grid) => (grid.innerHTML = ""));

  // Render products (show 8 for now, split into 2 rows)
  const maxProducts = 8;
  const productsToShow = products.slice(0, maxProducts);
  const rowCount = 2;
  const colCount = 4;

  for (let row = 0; row < rowCount; row++) {
    const grid = productsGrids[row];
    if (!grid) continue;
    for (let col = 0; col < colCount; col++) {
      const idx = row * colCount + col;
      const product = productsToShow[idx];
      if (!product) continue;
      const card = document.createElement("div");
      card.className = "product-card";
      card.innerHTML = `
        <img src="${
          product.imageUrls && product.imageUrls[0]
            ? product.imageUrls[0]
            : "/images/placeholder.png"
        }" alt="${product.name}" class="product-image" />
        <h3>${product.name}</h3>
        <div class="product-rating">${"★".repeat(
          Math.round(product.averageRating || 0)
        )}${"☆".repeat(5 - Math.round(product.averageRating || 0))}</div>
        <span class="product-price">$${product.price}</span>
        <button class="add-to-cart-btn">Add to Cart</button>
      `;
      grid.appendChild(card);
    }
  }
});
