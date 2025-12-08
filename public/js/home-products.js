window.addEventListener("DOMContentLoaded", () => {
  const productsGridContainers = document.querySelectorAll(".products-grid");
  const showMoreBtn = document.getElementById("show-more-products");
  let offset = 0;
  const rowCount = 2;
  const colCount = 4;
<<<<<<< HEAD
  const initialBatch = rowCount * colCount; // 2 rows of 4 = 8
  const showMoreBatch = 3 * colCount; // 3 rows of 4 = 12
  let allProducts = [];
  let currentCategory = "all";

  async function fetchAllProducts() {
    const res = await fetch(`/api/products?offset=0&limit=1000`);
    if (!res.ok) {
      console.error("API request failed", res.status);
      return [];
    }
    const data = await res.json();
    return data.products || [];
  }

  function filterProductsByCategory(products, category) {
    if (category === "all") return products;
    return products.filter(
      (p) => p.category && p.category.toLowerCase() === category
    );
  }

  function clearProductsGrid() {
    productsGridContainers.forEach((grid) => (grid.innerHTML = ""));
  }

  function renderProducts(products) {
    clearProductsGrid();
=======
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
>>>>>>> 414ab71 (Implement paginated product fetching and "Show More" button functionality; enhance product display logic and styles.)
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

<<<<<<< HEAD
  function showProductsByCategory(category) {
    currentCategory = category;
    offset = 0;
    let filtered = filterProductsByCategory(allProducts, category);
    // On initial load (category === "all"), only show 2 rows (8 products)
    if (category === "all") {
      filtered = filtered.slice(0, initialBatch);
    }
    renderProducts(filtered);
    showMoreBtn.style.display =
      filtered.length < filterProductsByCategory(allProducts, category).length
        ? "block"
        : "none";
  }

  // Category buttons
  const categoryButtons = document.querySelectorAll(".category-card");
  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const text = btn.textContent.toLowerCase();
      let category = "all";
      if (text.includes("make-up")) category = "makeup";
      else if (text.includes("skin-care")) category = "skincare";
      else if (text.includes("body care")) category = "body-care";
      else if (text.includes("hair care")) category = "hair-care";
      showProductsByCategory(category);
    });
  });

  // Initial load
  fetchAllProducts().then((products) => {
    allProducts = products;
    showProductsByCategory("all");
  });

  // Show More button logic
  if (showMoreBtn) {
    showMoreBtn.addEventListener("click", () => {
      let filtered = filterProductsByCategory(allProducts, currentCategory);
      // If on initial load, offset is initialBatch, else offset is current displayed count
      let currentCount = document.querySelectorAll(".product-card").length;
      let nextCount = currentCount + showMoreBatch;
      let toShow = filtered.slice(0, nextCount);
      renderProducts(toShow);
      showMoreBtn.style.display =
        toShow.length < filtered.length ? "block" : "none";
    });
  }
=======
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
>>>>>>> 414ab71 (Implement paginated product fetching and "Show More" button functionality; enhance product display logic and styles.)
});
