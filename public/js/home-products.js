window.addEventListener("DOMContentLoaded", () => {
  // Listen for filter changes
  const filterDropdown = document.getElementById("filterDropdown");
  if (filterDropdown) {
    const applyFilterBtn = document.getElementById("applyFilter");
    const clearFilterBtn = document.getElementById("clearFilter");
    if (applyFilterBtn) {
      applyFilterBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const filters = collectFilterData();
        applyProductFilters(filters);
      });
    }
    if (clearFilterBtn) {
      clearFilterBtn.addEventListener("click", (e) => {
        e.preventDefault();
        showProductsByCategory(currentCategory);
      });
    }
  }
  // Sub-category definitions
  const subCategories = {
    makeup: ["eyeliner", "lipstick", "foundation", "blush", "mascara"],
    skincare: [
      "sunscreen",
      "toner",
      "moisturizer",
      "serum",
      "cleanser",
      "mask",
    ],
    "body-care": ["cream", "scrub", "wash", "lotion"],
    "hair-care": ["shampoo", "conditioner", "mask", "oil"],
  };
  const subCategoryContainer = document.getElementById(
    "sub-category-container"
  );
  let currentSubCategory = null;

  function collectFilterData() {
    const filters = {};
    // Radio buttons
    const radios = filterDropdown
      ? filterDropdown.querySelectorAll('input[type="radio"]:checked')
      : [];
    radios.forEach((input) => {
      filters[input.name] = input.value;
    });
    return filters;
  }

  function applyProductFilters(filters) {
    let filtered = filterProductsByCategory(allProducts, currentCategory);
    // Collections filter
    if (filters.collection) {
      if (filters.collection === "bestsellers") {
        filtered = filtered.filter(
          (p) => Array.isArray(p.flags) && p.flags.includes("best-seller")
        );
      } else if (filters.collection === "new") {
        filtered = filtered.filter(
          (p) => Array.isArray(p.flags) && p.flags.includes("new-arrival")
        );
      } else if (filters.collection === "limited") {
        filtered = filtered.filter(
          (p) => Array.isArray(p.flags) && p.flags.includes("limited-edition")
        );
      }
    }
    // Price sort filter
    if (filters.priceSort) {
      if (filters.priceSort === "price_asc") {
        filtered = filtered.slice().sort((a, b) => a.price - b.price);
      } else if (filters.priceSort === "price_desc") {
        filtered = filtered.slice().sort((a, b) => b.price - a.price);
      }
    }
    renderProducts(filtered);
    showMoreBtn.style.display =
      filtered.length > initialBatch ? "block" : "none";
    // Show product count after filter
    const productsCountDisplay = document.getElementById("products-count");
    if (productsCountDisplay) {
      productsCountDisplay.textContent = `Showing ${filtered.length} product${
        filtered.length !== 1 ? "s" : ""
      }`;
    }
  }
  const productsGrid = document.querySelector(".products-grid");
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
    if (productsGrid) productsGrid.innerHTML = "";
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
      const msg = document.createElement("div");
      msg.textContent = "No products found.";
      msg.style.color = "red";
      productsGrid.appendChild(msg);
      return;
    }
    products.forEach((product) => {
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
      productsGrid.appendChild(card);
    });
  }

<<<<<<< HEAD
  function showProductsByCategory(category) {
    currentCategory = category;
    offset = 0;
    const filters = collectFilterData();
    // Only show initial batch until filter is applied
    let filtered = filterProductsByCategory(allProducts, category);
    // If sub-category is selected, filter further
    if (arguments.length > 1 && arguments[1]) {
      currentSubCategory = arguments[1];
      filtered = filtered.filter(
        (p) =>
          p.subCategory && p.subCategory.toLowerCase() === currentSubCategory
      );
    } else {
      currentSubCategory = null;
    }
    if (category === "all") {
      filtered = filtered.slice(0, initialBatch);
    }
    renderProducts(filtered);
    showMoreBtn.style.display =
      filterProductsByCategory(allProducts, category).length > initialBatch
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
      // Show sub-category buttons if available
      if (subCategories[category]) {
        subCategoryContainer.innerHTML = "";
        subCategoryContainer.style.display = "flex";
        subCategories[category].forEach((subCat) => {
          const btn = document.createElement("button");
          btn.className = "sub-category-btn";
          btn.textContent = subCat.charAt(0).toUpperCase() + subCat.slice(1);
          btn.addEventListener("click", () => {
            currentSubCategory = subCat;
            showProductsByCategory(category, subCat);
          });
          subCategoryContainer.appendChild(btn);
        });
      } else {
        subCategoryContainer.innerHTML = "";
        subCategoryContainer.style.display = "none";
      }
      currentSubCategory = null;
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
