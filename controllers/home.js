// =============================
// Home Page Controller Helpers
// =============================

// --- Filter Dropdown Logic ---
function collectFilterData(filterDropdown) {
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

function applyProductFilters(
  filters,
  allProducts,
  currentCategory,
  currentSubCategories
) {
  let filtered = allProducts;
  // Category filter (if any category is active)
  if (currentCategory && currentCategory !== "all") {
    filtered = filtered.filter(
      (p) => (p.category || "").toLowerCase() === currentCategory
    );
  }
  // Sub-category filter
  if (currentSubCategories && currentSubCategories.length > 0) {
    filtered = filtered.filter((p) =>
      currentSubCategories.some(
        (sc) =>
          (p.subCategory || "").toLowerCase().replace(/\s+/g, "") ===
          sc.toLowerCase().replace(/\s+/g, "")
      )
    );
  }
  // Collection filter (flags)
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
  // Price sort
  if (filters.priceSort) {
    if (filters.priceSort === "price_asc") {
      filtered = filtered.slice().sort((a, b) => a.price - b.price);
    } else if (filters.priceSort === "price_desc") {
      filtered = filtered.slice().sort((a, b) => b.price - a.price);
    }
  }
  return filtered;
}

// --- Sub-category definitions ---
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
  // ...existing code...
};
// ...existing code...
// (rest of the file unchanged)
