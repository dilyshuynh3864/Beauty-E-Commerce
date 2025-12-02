document.addEventListener("DOMContentLoaded", function () {
  // =========================
  // MENU TOGGLE FUNCTIONALITY
  // =========================
  const menuToggle = document.getElementById("menuToggle");
  const menuDropdown = document.getElementById("menuDropdown");

  if (menuToggle && menuDropdown) {
    // Toggle menu dropdown on click
    menuToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      menuDropdown.classList.toggle("active");
    });

    // Close menu when clicking outside
    document.addEventListener("click", function (e) {
      if (
        !e.target.closest(".menu-icon") &&
        !e.target.closest(".menu-dropdown")
      ) {
        menuDropdown.classList.remove("active");
      }
    });

    // Close menu when clicking on menu links
    document.querySelectorAll(".menu-list a").forEach((link) => {
      link.addEventListener("click", function () {
        menuDropdown.classList.remove("active");
      });
    });
  }

  // =========================
  // FILTER FUNCTIONALITY
  // =========================
  const filterToggle = document.getElementById("filterToggle");
  const filterDropdown = document.getElementById("filterDropdown");
  const applyFilterBtn = document.getElementById("applyFilter");
  const clearFilterBtn = document.getElementById("clearFilter");

  if (filterToggle && filterDropdown) {
    // Toggle filter dropdown
    filterToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      filterDropdown.classList.toggle("active");
      filterToggle.classList.toggle("active");
    });

    // Close dropdown when clicking outside
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".filter-section")) {
        filterDropdown.classList.remove("active");
        filterToggle.classList.remove("active");
      }
    });
  }

  // Apply filter functionality
  if (applyFilterBtn) {
    applyFilterBtn.addEventListener("click", function () {
      const selectedFilter = document.querySelector(
        'input[name="dateFilter"]:checked'
      );
      if (selectedFilter) {
        applyDateFilter(selectedFilter.value);
        showFilterFeedback("Filter applied successfully!");
      }
      if (filterDropdown && filterToggle) {
        filterDropdown.classList.remove("active");
        filterToggle.classList.remove("active");
      }
    });
  }

  // Clear filter functionality
  if (clearFilterBtn) {
    clearFilterBtn.addEventListener("click", function () {
      const recentFilter = document.querySelector(
        'input[name="dateFilter"][value="recent"]'
      );
      if (recentFilter) {
        recentFilter.checked = true;
        applyDateFilter("recent");
        showFilterFeedback("Filters cleared!");
      }
      if (filterDropdown && filterToggle) {
        filterDropdown.classList.remove("active");
        filterToggle.classList.remove("active");
      }
    });
  }

  // =========================
  // VOTE BUTTON FUNCTIONALITY
  // =========================
  function initializeVoteButtons() {
    const voteButtons = document.querySelectorAll(".vote-btn");

    voteButtons.forEach((button) => {
      // Remove any existing event listeners
      button.removeEventListener("click", handleVoteClick);

      // Add new event listener
      button.addEventListener("click", handleVoteClick);
    });
  }

  function handleVoteClick(e) {
    e.stopPropagation(); // Prevent post click when voting

    const button = e.currentTarget;
    const isVoted = button.classList.contains("voted");

    // Toggle the voted state
    button.classList.toggle("voted");

    // Apply visual changes
    if (!isVoted) {
      // Vote
      button.style.backgroundColor = "var(--dark-pink)";
      button.style.color = "white";
      button.style.transform = "scale(1.1)";
      button.style.borderColor = "var(--dark-pink)";

      // Add a small animation
      button.style.transition = "all 0.3s ease";
      setTimeout(() => {
        button.style.transform = "scale(1)";
      }, 200);
    } else {
      // Unvote
      button.style.backgroundColor = "";
      button.style.color = "";
      button.style.transform = "scale(1)";
      button.style.borderColor = "";
    }
  }

  // =========================
  // CLICKABLE POSTS FUNCTIONALITY
  // =========================
  function makePostsClickable() {
    const discussionPosts = document.querySelectorAll(".discussion-post");

    discussionPosts.forEach((post) => {
      // Add cursor pointer style
      post.style.cursor = "pointer";
      post.style.transition = "all 0.3s ease";

      // Remove existing event listeners
      post.removeEventListener("mouseenter", handlePostMouseEnter);
      post.removeEventListener("mouseleave", handlePostMouseLeave);
      post.removeEventListener("click", handlePostClick);
      post.removeEventListener("mousedown", handlePostMouseDown);
      post.removeEventListener("mouseup", handlePostMouseUp);

      // Add hover effects
      post.addEventListener("mouseenter", handlePostMouseEnter);
      post.addEventListener("mouseleave", handlePostMouseLeave);

      // Add click event to navigate to discussion page
      post.addEventListener("click", handlePostClick);

      // Add press feedback
      post.addEventListener("mousedown", handlePostMouseDown);
      post.addEventListener("mouseup", handlePostMouseUp);
    });
  }

  function handlePostMouseEnter(e) {
    const post = e.currentTarget;
    post.style.transform = "translateY(-2px)";
    post.style.boxShadow = "0 8px 25px rgba(0, 0, 0, 0.15)";
    post.style.borderColor = "var(--dark-pink)";
  }

  function handlePostMouseLeave(e) {
    const post = e.currentTarget;
    post.style.transform = "translateY(0)";
    post.style.boxShadow = "0 2px 10px rgba(0, 0, 0, 0.05)";
    post.style.borderColor = "var(--hd-color)";
  }

  function handlePostClick(e) {
    // Prevent navigation if clicking on buttons or interactive elements
    if (
      e.target.matches(".action-btn, .vote-btn, .comment-btn, button, a, input")
    ) {
      return;
    }

    // Prevent navigation if clicking inside action containers
    if (
      e.target.closest(".discussion-actions, .post-actions, .filter-section")
    ) {
      return;
    }

    // Add click animation
    const post = e.currentTarget;
    post.style.transform = "translateY(0) scale(0.98)";

    // Navigate to discussion page with a slight delay for animation
    setTimeout(() => {
      window.location.href = "discussion-page.html";
    }, 100);
  }

  function handlePostMouseDown(e) {
    if (
      !e.target.matches(
        ".action-btn, .vote-btn, .comment-btn, button, a, input"
      )
    ) {
      const post = e.currentTarget;
      post.style.transform = "translateY(0) scale(0.98)";
    }
  }

  function handlePostMouseUp(e) {
    if (
      !e.target.matches(
        ".action-btn, .vote-btn, .comment-btn, button, a, input"
      )
    ) {
      const post = e.currentTarget;
      post.style.transform = "translateY(-2px) scale(1)";
    }
  }

  // =========================
  // INTERACTIVE BUTTON HANDLERS
  // =========================
  function initializeInteractiveButtons() {
    // Prevent reply buttons from triggering post click
    const replyButtons = document.querySelectorAll(".comment-btn");
    replyButtons.forEach((button) => {
      button.addEventListener("click", function (e) {
        e.stopPropagation();
        // The onclick in HTML will handle navigation
      });
    });

    // Prevent action buttons from triggering post click
    const actionButtons = document.querySelectorAll(".action-btn");
    actionButtons.forEach((button) => {
      button.addEventListener("click", function (e) {
        e.stopPropagation();

        // Add visual feedback for action buttons
        const originalBg = button.style.backgroundColor;
        const originalTransform = button.style.transform;

        button.style.transform = "scale(0.95)";
        button.style.backgroundColor = "var(--hd-color)";

        setTimeout(() => {
          button.style.transform = originalTransform;
          button.style.backgroundColor = originalBg;
        }, 150);
      });
    });
  }

  // =========================
  // FILTER FUNCTIONS
  // =========================
  function applyDateFilter(filterType) {
    const posts = Array.from(document.querySelectorAll(".discussion-post"));
    const container = document.querySelector(".discussion-post-section");

    if (!container || posts.length === 0) return;

    // Add loading animation
    container.style.opacity = "0.7";
    container.style.transition = "opacity 0.3s ease";

    // Sort posts based on filter type
    posts.sort((a, b) => {
      const dateA = getPostDate(a);
      const dateB = getPostDate(b);

      if (filterType === "recent") {
        return dateB - dateA; // Newest first
      } else {
        return dateA - dateB; // Oldest first
      }
    });

    // Re-append sorted posts with animation
    setTimeout(() => {
      posts.forEach((post, index) => {
        setTimeout(() => {
          container.appendChild(post);
        }, index * 50); // Staggered animation
      });

      // Restore container opacity
      container.style.opacity = "1";

      // Re-initialize functionality for sorted posts
      makePostsClickable();
      initializeVoteButtons();
      initializeInteractiveButtons();
    }, 200);
  }

  function getPostDate(post) {
    const timeText = post.querySelector(".username")?.textContent || "";

    if (timeText.includes("hr. ago")) {
      const hours = parseInt(timeText.match(/(\d+) hr\. ago/)?.[1] || "0");
      return new Date(Date.now() - hours * 60 * 60 * 1000);
    } else if (timeText.includes("/")) {
      const dateMatch = timeText.match(/(\d{2}\/\d{2}\/\d{4})/);
      return dateMatch ? new Date(dateMatch[1]) : new Date();
    }
    return new Date();
  }

  function showFilterFeedback(message) {
    // Create or update feedback element
    let feedback = document.getElementById("filter-feedback");
    if (!feedback) {
      feedback = document.createElement("div");
      feedback.id = "filter-feedback";
      feedback.style.cssText = `
          position: fixed;
          top: 20px;
          right: 20px;
          background: var(--dark-pink);
          color: white;
          padding: 12px 20px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          z-index: 10000;
          opacity: 0;
          transform: translateX(100%);
          transition: all 0.3s ease;
        `;
      document.body.appendChild(feedback);
    }

    feedback.textContent = message;

    // Show feedback
    setTimeout(() => {
      feedback.style.opacity = "1";
      feedback.style.transform = "translateX(0)";
    }, 10);

    // Hide feedback after 3 seconds
    setTimeout(() => {
      feedback.style.opacity = "0";
      feedback.style.transform = "translateX(100%)";
    }, 3000);
  }

  // =========================
  // SEARCH FUNCTIONALITY (if search box exists)
  // =========================
  const searchInput = document.querySelector(".search-box input");
  if (searchInput) {
    let searchTimeout;

    searchInput.addEventListener("input", function (e) {
      clearTimeout(searchTimeout);
      const searchTerm = e.target.value.toLowerCase().trim();

      searchTimeout = setTimeout(() => {
        searchPosts(searchTerm);
      }, 300); // Debounce search
    });
  }

  function searchPosts(searchTerm) {
    const posts = document.querySelectorAll(".discussion-post");

    posts.forEach((post) => {
      const title =
        post.querySelector(".post-title")?.textContent.toLowerCase() || "";
      const content =
        post.querySelector(".post-text")?.textContent.toLowerCase() || "";
      const username =
        post.querySelector(".username")?.textContent.toLowerCase() || "";

      const isMatch =
        title.includes(searchTerm) ||
        content.includes(searchTerm) ||
        username.includes(searchTerm);

      if (searchTerm === "" || isMatch) {
        post.style.display = "flex";
        post.style.opacity = "1";
        post.style.transform = "scale(1)";
      } else {
        post.style.opacity = "0.3";
        post.style.transform = "scale(0.98)";
      }
    });
  }

  // =========================
  // LOGO CLICK FUNCTIONALITY
  // =========================
  const logoImage = document.querySelector(".logo-image");
  if (logoImage) {
    logoImage.addEventListener("click", function () {
      window.location.href = "home-page.html";
    });
  }

  // =========================
  // BREADCRUMB FUNCTIONALITY
  // =========================
  function initializeBreadcrumbs() {
    const breadcrumbItems = document.querySelectorAll(
      ".breadcrumb-item:not(.active)"
    );

    breadcrumbItems.forEach((item) => {
      item.addEventListener("click", function (e) {
        // Add click animation
        this.style.transform = "scale(0.95)";
        setTimeout(() => {
          this.style.transform = "scale(1)";
        }, 100);

        // Optional: Track breadcrumb navigation
        console.log("Breadcrumb navigation:", this.textContent.trim());
      });
    });
  }

  // =========================
  // ACCESSIBILITY ENHANCEMENTS
  // =========================
  function enhanceAccessibility() {
    // Add keyboard navigation for posts
    const posts = document.querySelectorAll(".discussion-post");
    posts.forEach((post, index) => {
      post.setAttribute("tabindex", "0");
      post.setAttribute("role", "button");
      post.setAttribute(
        "aria-label",
        `Discussion post ${index + 1}. Click to view details.`
      );

      post.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.click();
        }
      });
    });

    // Add ARIA labels to interactive elements
    const voteButtons = document.querySelectorAll(".vote-btn");
    voteButtons.forEach((button) => {
      button.setAttribute("aria-label", "Vote for this post");
    });

    const replyButtons = document.querySelectorAll(".comment-btn");
    replyButtons.forEach((button) => {
      button.setAttribute("aria-label", "Reply to this post");
    });
  }

  // =========================
  // INITIALIZATION
  // =========================
  function initializeAll() {
    makePostsClickable();
    initializeVoteButtons();
    initializeInteractiveButtons();
    initializeBreadcrumbs();
    enhanceAccessibility();

    console.log("Discussion forum functionality initialized successfully");
  }

  // =========================
  // PERFORMANCE OPTIMIZATION
  // =========================
  function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  // Debounced resize handler for mobile optimization
  const handleResize = debounce(function () {
    // Re-initialize on resize for responsive behavior
    if (window.innerWidth <= 768) {
      // Mobile-specific adjustments
      const posts = document.querySelectorAll(".discussion-post");
      posts.forEach((post) => {
        post.style.transition = "all 0.2s ease"; // Faster transitions on mobile
      });
    }
  }, 250);

  window.addEventListener("resize", handleResize);

  // =========================
  // ERROR HANDLING
  // =========================
  window.addEventListener("error", function (e) {
    console.error("Discussion forum error:", e.error);
  });

  // Initialize everything
  try {
    initializeAll();
  } catch (error) {
    console.error("Failed to initialize discussion forum:", error);
  }

  // =========================
  // CLEANUP ON PAGE UNLOAD
  // =========================
  window.addEventListener("beforeunload", function () {
    // Clean up any ongoing animations or timeouts
    const feedback = document.getElementById("filter-feedback");
    if (feedback) {
      feedback.remove();
    }
  });
});
