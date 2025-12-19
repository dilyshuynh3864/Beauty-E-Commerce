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
        showProductsByCategory(
          currentCategory,
          Array.isArray(currentSubCategory) ? currentSubCategory : []
        );
      });
    }
  }
  // Sub-category definitions
  const subCategories = {
    "make-up": ["eyeliner", "lipstick", "foundation", "blush", "mascara"],
    "skin-care": [
      "sunscreen",
      "toner",
      "moisturizer",
      "serum",
      "cleanser",
      "mask",
    ],
    "body-care": ["body wash", "cream", "scrub", "body lotion"],
    "hair-care": ["shampoo", "conditioner", "hair mask", "oil"],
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

  // Function to update cart count in navigation
  function updateCartCount(count) {
    let cartCountElement = document.querySelector('.cart-count');
    if (count > 0) {
      if (!cartCountElement) {
        // Create cart count element if it doesn't exist
        const cartIcon = document.querySelector('.cart-icon');
        if (cartIcon) {
          cartCountElement = document.createElement('span');
          cartCountElement.className = 'cart-count';
          cartIcon.appendChild(cartCountElement);
        }
      }
      if (cartCountElement) {
        cartCountElement.textContent = count;
        cartCountElement.style.display = 'inline-block';
      }
    } else if (cartCountElement) {
      cartCountElement.style.display = 'none';
    }
  }
  const rowCount = 2;
  const colCount = 4;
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
            product.imageUrls && product.imageUrls[0]
              ? product.imageUrls[0]
              : "/images/placeholder.png"
          }" alt="${product.name}" class="product-image" />
        <h3>${product.name}</h3>
        <div class="product-rating">${"★".repeat(
          Math.round(product.averageRating || 0)
        )}${"☆".repeat(5 - Math.round(product.averageRating || 0))}</div>
        <span class="product-price">$${product.price}</span>
        <button class="add-to-cart-btn" data-product-id="${product.productId}">Add to Cart</button>
      `;
      
      // Add event listener to Add to Cart button
      const addToCartBtn = card.querySelector('.add-to-cart-btn');
      addToCartBtn.addEventListener('click', async function(e) {
        e.stopPropagation(); // Prevent card click event
        const productId = this.getAttribute('data-product-id');
        
        try {
          const response = await fetch('/api/cart/add', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ productId })
          });
          
          const data = await response.json();
          
          if (data.success) {
            // Update cart count in navigation
            updateCartCount(data.cartItemCount);
            
            // Show success message
            const originalText = this.textContent;
            this.textContent = '✓ Added!';
            this.style.backgroundColor = '#4CAF50';
            
            // Reset button after 2 seconds
            setTimeout(() => {
              this.textContent = originalText;
              this.style.backgroundColor = '';
            }, 2000);
          } else {
            // Show error message
            if (response.status === 401) {
              alert('Please login to add items to cart');
              window.location.href = '/login';
            } else {
              alert(data.error || 'Failed to add product to cart');
            }
          }
        } catch (error) {
          console.error('Error adding to cart:', error);
          alert('An error occurred. Please try again.');
        }
      });
      
      // Make the whole card clickable to go to /review
      card.style.cursor = "pointer";
      card.addEventListener("click", function (e) {
        // Prevent add-to-cart button from triggering navigation
        if (e.target.classList.contains("add-to-cart-btn")) return;
        if (product.productId) {
          window.location.href = `/review?id=${encodeURIComponent(
            product.productId
          )}`;
        } else {
          window.location.href = "/review";
        }
      });
      productsGrid.appendChild(card);
    });
  }

  function showProductsByCategory(category, subCategory = null) {
    currentCategory = category;
    offset = 0;
    let filtered = filterProductsByCategory(allProducts, category);
    if (Array.isArray(subCategory) && subCategory.length > 0) {
      currentSubCategory = subCategory;
      filtered = filtered.filter(
        (p) =>
          p.subCategory &&
          subCategory.some(
            (sc) =>
              p.subCategory.toLowerCase().replace(/\s+/g, "") ===
              sc.toLowerCase().replace(/\s+/g, "")
          )
      );
    } else {
      currentSubCategory = null;
    }
    // Only show initial batch if not filtering by subcategory
    let toShow = filtered;
    if (
      (!Array.isArray(subCategory) || subCategory.length === 0) &&
      category === "all"
    ) {
      toShow = filtered.slice(0, initialBatch);
    }
    renderProducts(toShow);
    // Show More button only if there are more products to display
    showMoreBtn.style.display =
      toShow.length < filtered.length ? "block" : "none";
  }

  // Category buttons
  const categoryButtons = document.querySelectorAll(".category-card");
  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const text = btn.textContent.toLowerCase();
      let category = "all";
      if (text.includes("make-up")) category = "make-up";
      else if (text.includes("skin-care")) category = "skin-care";
      else if (text.includes("body care")) category = "body-care";
      else if (text.includes("hair care")) category = "hair-care";
      // Show sub-category checkboxes if available
      if (subCategories[category]) {
        subCategoryContainer.innerHTML = "";
        subCategoryContainer.style.display = "block";
        const label = document.createElement("div");
        label.textContent = "Filter by Subcategory:";
        label.className = "sub-category-label";
        subCategoryContainer.appendChild(label);
        subCategories[category].forEach((subCat) => {
          const checkbox = document.createElement("input");
          checkbox.type = "checkbox";
          checkbox.value = subCat;
          checkbox.className = "sub-category-checkbox";
          checkbox.id = `subcat-${subCat.replace(/\s+/g, "-")}`;
          const checkboxLabel = document.createElement("label");
          checkboxLabel.htmlFor = checkbox.id;
          checkboxLabel.textContent = subCat
            .split(" ")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          checkbox.addEventListener("change", () => {
            const checked = Array.from(
              subCategoryContainer.querySelectorAll(
                "input.sub-category-checkbox:checked"
              )
            ).map((cb) => cb.value);
            showProductsByCategory(category, checked);
          });
          const wrapper = document.createElement("div");
          wrapper.style.display = "inline-block";
          wrapper.style.marginRight = "12px";
          wrapper.appendChild(checkbox);
          wrapper.appendChild(checkboxLabel);
          subCategoryContainer.appendChild(wrapper);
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
    showProductsByCategory("all", []);
  });

  // Show More button logic
  if (showMoreBtn) {
    showMoreBtn.addEventListener("click", () => {
      let filtered = filterProductsByCategory(allProducts, currentCategory);
      if (Array.isArray(currentSubCategory) && currentSubCategory.length > 0) {
        filtered = filtered.filter(
          (p) =>
            p.subCategory &&
            currentSubCategory.some(
              (sc) =>
                p.subCategory.toLowerCase().replace(/\s+/g, "") ===
                sc.toLowerCase().replace(/\s+/g, "")
            )
        );
      }
      let currentCount = document.querySelectorAll(".product-card").length;
      let nextCount = currentCount + showMoreBatch;
      let toShow = filtered.slice(0, nextCount);
      renderProducts(toShow);
      showMoreBtn.style.display =
        toShow.length < filtered.length ? "block" : "none";
    });
  }

  function showProductsByCategory(category) {
    currentCategory = category;
    offset = 0;
    let filtered = filterProductsByCategory(allProducts, category);
    if (Array.isArray(subCategory) && subCategory.length > 0) {
      currentSubCategory = subCategory;
      filtered = filtered.filter(
        (p) =>
          p.subCategory &&
          subCategory.some(
            (sc) =>
              p.subCategory.toLowerCase().replace(/\s+/g, "") ===
              sc.toLowerCase().replace(/\s+/g, "")
          )
      );
    } else {
      currentSubCategory = null;
    }
    // Only show initial batch if not filtering by subcategory
    let toShow = filtered;
    if (
      (!Array.isArray(subCategory) || subCategory.length === 0) &&
      category === "all"
    ) {
      toShow = filtered.slice(0, initialBatch);
    }
    renderProducts(toShow);
    // Show More button only if there are more products to display
    showMoreBtn.style.display =
      toShow.length < filtered.length ? "block" : "none";
  }

  // Category buttons
  const categoryButtons = document.querySelectorAll(".category-card");
  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const text = btn.textContent.toLowerCase();
      let category = "all";
      if (text.includes("make-up")) category = "make-up";
      else if (text.includes("skin-care")) category = "skin-care";
      else if (text.includes("body care")) category = "body-care";
      else if (text.includes("hair care")) category = "hair-care";
      // Show sub-category checkboxes if available
      if (subCategories[category]) {
        subCategoryContainer.innerHTML = "";
        subCategoryContainer.style.display = "block";
        const label = document.createElement("div");
        label.textContent = "Filter by Subcategory:";
        label.className = "sub-category-label";
        subCategoryContainer.appendChild(label);
        subCategories[category].forEach((subCat) => {
          const checkbox = document.createElement("input");
          checkbox.type = "checkbox";
          checkbox.value = subCat;
          checkbox.className = "sub-category-checkbox";
          checkbox.id = `subcat-${subCat.replace(/\s+/g, "-")}`;
          const checkboxLabel = document.createElement("label");
          checkboxLabel.htmlFor = checkbox.id;
          checkboxLabel.textContent = subCat
            .split(" ")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          checkbox.addEventListener("change", () => {
            const checked = Array.from(
              subCategoryContainer.querySelectorAll(
                "input.sub-category-checkbox:checked"
              )
            ).map((cb) => cb.value);
            showProductsByCategory(category, checked);
          });
          const wrapper = document.createElement("div");
          wrapper.style.display = "inline-block";
          wrapper.style.marginRight = "12px";
          wrapper.appendChild(checkbox);
          wrapper.appendChild(checkboxLabel);
          subCategoryContainer.appendChild(wrapper);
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
    showProductsByCategory("all", []);
  });

  // Show More button logic
  if (showMoreBtn) {
    showMoreBtn.addEventListener("click", () => {
      let filtered = filterProductsByCategory(allProducts, currentCategory);
      if (Array.isArray(currentSubCategory) && currentSubCategory.length > 0) {
        filtered = filtered.filter(
          (p) =>
            p.subCategory &&
            currentSubCategory.some(
              (sc) =>
                p.subCategory.toLowerCase().replace(/\s+/g, "") ===
                sc.toLowerCase().replace(/\s+/g, "")
            )
        );
      }
      let currentCount = document.querySelectorAll(".product-card").length;
      let nextCount = currentCount + showMoreBatch;
      let toShow = filtered.slice(0, nextCount);
      renderProducts(toShow);
      showMoreBtn.style.display =
        toShow.length < filtered.length ? "block" : "none";
    });
  }

  function showProductsByCategory(category) {
    currentCategory = category;
    offset = 0;
    let filtered = filterProductsByCategory(allProducts, category);
    if (Array.isArray(subCategory) && subCategory.length > 0) {
      currentSubCategory = subCategory;
      filtered = filtered.filter(
        (p) =>
          p.subCategory &&
          subCategory.some(
            (sc) =>
              p.subCategory.toLowerCase().replace(/\s+/g, "") ===
              sc.toLowerCase().replace(/\s+/g, "")
          )
      );
    } else {
      currentSubCategory = null;
    }
    // Only show initial batch if not filtering by subcategory
    let toShow = filtered;
    if (
      (!Array.isArray(subCategory) || subCategory.length === 0) &&
      category === "all"
    ) {
      toShow = filtered.slice(0, initialBatch);
    }
    renderProducts(toShow);
    // Show More button only if there are more products to display
    showMoreBtn.style.display =
      toShow.length < filtered.length ? "block" : "none";
  }

  // Category buttons
  const categoryButtons = document.querySelectorAll(".category-card");
  categoryButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const text = btn.textContent.toLowerCase();
      let category = "all";
      if (text.includes("make-up")) category = "make-up";
      else if (text.includes("skin-care")) category = "skin-care";
      else if (text.includes("body care")) category = "body-care";
      else if (text.includes("hair care")) category = "hair-care";
      // Show sub-category checkboxes if available
      if (subCategories[category]) {
        subCategoryContainer.innerHTML = "";
        subCategoryContainer.style.display = "block";
        const label = document.createElement("div");
        label.textContent = "Filter by Subcategory:";
        label.className = "sub-category-label";
        subCategoryContainer.appendChild(label);
        subCategories[category].forEach((subCat) => {
          const checkbox = document.createElement("input");
          checkbox.type = "checkbox";
          checkbox.value = subCat;
          checkbox.className = "sub-category-checkbox";
          checkbox.id = `subcat-${subCat.replace(/\s+/g, "-")}`;
          const checkboxLabel = document.createElement("label");
          checkboxLabel.htmlFor = checkbox.id;
          checkboxLabel.textContent = subCat
            .split(" ")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          checkbox.addEventListener("change", () => {
            const checked = Array.from(
              subCategoryContainer.querySelectorAll(
                "input.sub-category-checkbox:checked"
              )
            ).map((cb) => cb.value);
            showProductsByCategory(category, checked);
          });
          const wrapper = document.createElement("div");
          wrapper.style.display = "inline-block";
          wrapper.style.marginRight = "12px";
          wrapper.appendChild(checkbox);
          wrapper.appendChild(checkboxLabel);
          subCategoryContainer.appendChild(wrapper);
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
    showProductsByCategory("all", []);
  });

  // Show More button logic
  if (showMoreBtn) {
    showMoreBtn.addEventListener("click", () => {
      let filtered = filterProductsByCategory(allProducts, currentCategory);
      if (Array.isArray(currentSubCategory) && currentSubCategory.length > 0) {
        filtered = filtered.filter(
          (p) =>
            p.subCategory &&
            currentSubCategory.some(
              (sc) =>
                p.subCategory.toLowerCase().replace(/\s+/g, "") ===
                sc.toLowerCase().replace(/\s+/g, "")
            )
        );
      }
      let currentCount = document.querySelectorAll(".product-card").length;
      let nextCount = currentCount + showMoreBatch;
      let toShow = filtered.slice(0, nextCount);
      renderProducts(toShow);
      showMoreBtn.style.display =
        toShow.length < filtered.length ? "block" : "none";
    });
  }
});
