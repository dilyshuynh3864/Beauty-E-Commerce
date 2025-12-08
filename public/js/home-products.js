window.addEventListener("DOMContentLoaded", () => {
  const productsGridContainers = document.querySelectorAll(".products-grid");
  const showMoreBtn = document.getElementById("show-more-products");
  let offset = 0;
  const rowCount = 2;
  const colCount = 4;
  const productsPerBatch = rowCount * colCount * 1.5; // 3 rows of 4 = 12

  async function fetchProducts(offset, limit) {
    const res = await fetch(`/api/products?offset=${offset}&limit=${limit}`);
    if (!res.ok) {
      console.error("API request failed", res.status);
      return { products: [], hasMore: false };
    }
    const data = await res.json();
    console.log("Fetched products:", data);
    return data;
  }

  function renderProducts(products) {
    if (!products || products.length === 0) {
      const grid = productsGridContainers[0];
      const msg = document.createElement("div");
      msg.textContent = "No products found.";
      msg.style.color = "red";
      grid.appendChild(msg);
      return;
    }
    let gridIndex = 0;
    let productIndex = 0;
    while (productIndex < products.length) {
      const grid =
        productsGridContainers[gridIndex % productsGridContainers.length];
      for (
        let col = 0;
        col < colCount && productIndex < products.length;
        col++
      ) {
        const product = products[productIndex++];
        const card = document.createElement("div");
        card.className = "product-card";
        card.innerHTML = `
          <img src="${
            product.images && product.images[0]
              ? product.images[0]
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
      gridIndex++;
    }
  }

  async function loadMoreProducts() {
    showMoreBtn.disabled = true;
    const { products, hasMore } = await fetchProducts(offset, productsPerBatch);
    renderProducts(products);
    offset += products.length;
    showMoreBtn.disabled = false;
    if (!hasMore) {
      showMoreBtn.style.display = "none";
    }
  }

  // Initial load
  loadMoreProducts();

  showMoreBtn.addEventListener("click", loadMoreProducts);
});
