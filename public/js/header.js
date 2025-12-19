const menuToggle = document.getElementById("menuToggle");
const menuDropdown = document.getElementById("menuDropdown");

menuToggle.addEventListener("click", () => {
  menuDropdown.classList.toggle("active");
});

// Close menu when clicking outside
document.addEventListener("click", (e) => {
  if (!e.target.closest(".menu-icon") && !e.target.closest(".menu-dropdown")) {
    menuDropdown.classList.remove("active");
  }
});

// Close menu when clicking on a link
document.querySelectorAll(".menu-list a").forEach((link) => {
  link.addEventListener("click", () => {
    menuDropdown.classList.remove("active");
  });
});

// Cart icon click handler
const cartIcon = document.querySelector(".cart-icon");
cartIcon.addEventListener("click", () => {
  window.location.href = "/cart";
});

// Logo click handler
const logo = document.querySelector(".logo-image");
const brandTitle = document.querySelector(".brand-title");

logo.addEventListener("click", () => {
  window.location.href = "/";
});

brandTitle.addEventListener("click", () => {
  window.location.href = "/";
});
