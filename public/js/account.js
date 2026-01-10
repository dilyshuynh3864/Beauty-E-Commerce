document.addEventListener("DOMContentLoaded", function () {
  console.log("🔧 Account page script loading...");

  // Initialize all functionality
  initializeProfileEditing();
  initializeDateOfBirthDropdowns();
  initializePasswordChange();
  initializeNotificationToggles();
  initializePurchaseTabs();
  initializeDeleteAccount();
  initializeAddCardForm();
  initializeAddAddressForm();

  // Check if there's a section parameter in URL
  const urlParams = new URLSearchParams(window.location.search);
  const section = urlParams.get("section");
  if (section) {
    showPanel(section);
  }

  console.log("✅ Account page script initialized");
});

// Profile editing functionality
function initializeProfileEditing() {
  const editBtn = document.getElementById("edit-profile-btn");
  const panel = document.getElementById("profile-panel");

  if (!editBtn || !panel) return;

  let editing = false;

  editBtn.addEventListener("click", function () {
    if (!editing) {
      enableEditMode(panel, editBtn);
      editing = true;
    } else {
      saveProfile(panel, editBtn);
      editing = false;
    }
  });
}

// Enable edit mode for profile
function enableEditMode(panel, editBtn) {
  // Enable all inputs/selects in profile panel
  panel.querySelectorAll("input, select, textarea").forEach((el) => {
    // Check if user is admin (from global variable or data attribute)
    const isAdmin =
      document.body.classList.contains("admin-user") ||
      document.querySelector(".admin-panel-btn") !== null;

    if (isAdmin) {
      // For admin, only allow editing name and email
      const label = el.previousElementSibling;
      if (
        label &&
        (label.textContent === "Full Name" || label.textContent === "Email")
      ) {
        el.removeAttribute("readonly");
        el.removeAttribute("disabled");
        el.parentNode.classList.add("editable");
      }
    } else {
      // For regular users, enable all fields
      el.removeAttribute("readonly");
      el.removeAttribute("disabled");
      el.parentNode.classList.add("editable");
    }
  });

  // Enable gender radio buttons for regular users
  if (!document.querySelector(".admin-panel-btn")) {
    panel.querySelectorAll('input[type="radio"]').forEach((el) => {
      el.disabled = false;
    });
  }

  editBtn.textContent = "Save";
  // Use an 'editing' state that keeps the button clickable
  editBtn.classList.add("editing");
}

// Save profile changes
function saveProfile(panel, editBtn) {
  // Collect only fields we actually persist
  const fullname = (
    document.getElementById("profile-fullname")?.value || ""
  ).trim();
  const phone = (document.getElementById("profile-phone")?.value || "").trim();
  const genderEl = panel.querySelector('input[name="gender"]:checked');
  const gender = genderEl ? genderEl.value : undefined;

  if (!fullname) {
    showMessage("Name is required", "error");
    return;
  }

  // Derive first and last name from full name (best-effort)
  const parts = fullname.split(/\s+/).filter(Boolean);
  const firstname = parts[0] || "";
  const lastname = parts.slice(1).join(" ") || parts[0] || "";

  const payload = { fullname, firstname, lastname, phone, gender };
  console.log("💾 Saving profile data via API:", payload);

  // Disable button while saving
  const originalText = editBtn.textContent;
  editBtn.textContent = "Saving...";
  editBtn.disabled = true;
  editBtn.classList.remove("editing");
  editBtn.classList.add("saving");

  fetch("/api/users/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
    .then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error || data.message || "Failed to update profile"
        );
      }
      // Lock fields again
      panel.querySelectorAll("input, select, textarea").forEach((el) => {
        if (el.type === "radio") {
          el.disabled = true;
        } else {
          el.setAttribute("readonly", "");
          el.setAttribute("disabled", "");
        }
        el.parentNode.classList.remove("editable");
      });

      editBtn.textContent = "Edit";
      editBtn.classList.remove("saving");
      editBtn.classList.remove("editing");
      showMessage("Profile updated successfully!", "success");
    })
    .catch((err) => {
      console.error("❌ Profile update failed:", err);
      showMessage(err.message || "Failed to update profile", "error");
    })
    .finally(() => {
      editBtn.disabled = false;
      editBtn.classList.remove("saving");
      if (editBtn.textContent === "Saving...") {
        editBtn.textContent = originalText === "Save" ? "Edit" : originalText;
      }
    });
}

// Initialize date of birth dropdowns
function initializeDateOfBirthDropdowns() {
  const daySelect = document.getElementById("dob-day");
  const monthSelect = document.getElementById("dob-month");

  // Skip if admin or elements don't exist
  if (
    !daySelect ||
    !monthSelect ||
    document.querySelector(".admin-panel-btn")
  ) {
    return;
  }

  // Populate day dropdown
  if (daySelect.options.length < 31) {
    const currentDay = daySelect.value;
    daySelect.innerHTML = "";

    for (let i = 1; i <= 31; i++) {
      const opt = document.createElement("option");
      opt.value = i;
      opt.textContent = i;
      daySelect.appendChild(opt);
    }

    daySelect.value = currentDay;
  }

  // Populate month dropdown
  if (monthSelect.options.length < 12) {
    const currentMonth = monthSelect.value;
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    monthSelect.innerHTML = "";

    months.forEach((month) => {
      const opt = document.createElement("option");
      opt.value = month;
      opt.textContent = month;
      monthSelect.appendChild(opt);
    });

    monthSelect.value = currentMonth;
  }
}

// Enhanced password change function with validation
window.changePassword = async function () {
  const currentPassword = document.getElementById("current-password").value.trim();
  const newPassword = document.getElementById("new-password").value.trim();
  const confirmPassword = document.getElementById("confirm-password").value.trim();

  // Clear any existing general feedback
  clearGeneralPasswordFeedback();
  clearPasswordErrors();

  // Validate current password first
  if (!currentPasswordValidated) {
    if (!currentPassword) {
      showGeneralPasswordFeedback('Please enter your current password', 'error');
      document.getElementById('current-password').focus();
      return;
    } else {
      showGeneralPasswordFeedback('Please verify your current password first', 'error');
      document.getElementById('current-password').focus();
      return;
    }
  }

  // Validate new password
  const newPasswordValidation = validateNewPassword(newPassword);
  if (!newPasswordValidation.isValid) {
    showPasswordError('password-error', newPasswordValidation.message);
    document.getElementById('new-password').focus();
    return;
  }

  // Validate password confirmation
  const confirmPasswordValidation = validateConfirmPassword(newPassword, confirmPassword);
  if (!confirmPasswordValidation.isValid) {
    showPasswordError('confirmPassword-error', confirmPasswordValidation.message);
    document.getElementById('confirm-password').focus();
    return;
  }

  // Show loading state
  const updateBtn = document.querySelector('.password-buttons .add-btn');
  const originalText = updateBtn.textContent;
  updateBtn.textContent = 'Updating...';
  updateBtn.disabled = true;

  try {
    const response = await fetch('/api/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentPassword,
        newPassword,
        confirmPassword
      })
    });

    const data = await response.json();

    if (data.success) {
      showGeneralPasswordFeedback('✅ Password changed successfully!', 'success');

      // Clear form
      document.getElementById('current-password').value = '';
      document.getElementById('new-password').value = '';
      document.getElementById('confirm-password').value = '';

      // Reset validation state
      currentPasswordValidated = false;
      clearCurrentPasswordFeedback();
      clearPasswordErrors();

      // Auto-hide success message after 5 seconds
      setTimeout(() => {
        clearGeneralPasswordFeedback();
      }, 5000);
    } else {
      showGeneralPasswordFeedback(`❌ ${data.message}`, 'error');
    }
  } catch (error) {
    console.error('Password change error:', error);
    showGeneralPasswordFeedback('❌ An error occurred while changing your password. Please try again.', 'error');
  } finally {
    // Reset button state
    updateBtn.textContent = originalText;
    updateBtn.disabled = false;
  }
};

// Validate new password
function validateNewPassword(password) {
  if (!password) {
    return { isValid: false, message: 'Please enter a new password' };
  }

  if (password.length < 8) {
    return { isValid: false, message: 'Password must be at least 8 characters long' };
  }

  // Password strength validation
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
  if (!passwordRegex.test(password)) {
    return {
      isValid: false,
      message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    };
  }

  return { isValid: true };
}

// Validate confirm password
function validateConfirmPassword(newPassword, confirmPassword) {
  if (!confirmPassword) {
    return { isValid: false, message: 'Please confirm your new password' };
  }

  if (newPassword !== confirmPassword) {
    return { isValid: false, message: 'Passwords do not match' };
  }

  return { isValid: true };
}

// Show password-specific error
function showPasswordError(errorId, message) {
  const errorElement = document.getElementById(errorId);
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.style.display = 'block';

    // Add error styling to form group
    const formGroup = errorElement.closest('.form-group, .form-row');
    if (formGroup) {
      formGroup.classList.add('has-error');
      formGroup.classList.remove('has-success');
    }
  }
}

// Clear all password errors
function clearPasswordErrors() {
  const errorElements = document.querySelectorAll('#password-error, #confirmPassword-error');
  errorElements.forEach(element => {
    element.textContent = '';
    element.style.display = 'none';

    // Remove error styling from form group
    const formGroup = element.closest('.form-group, .form-row');
    if (formGroup) {
      formGroup.classList.remove('has-error', 'has-success');
    }
  });
}

// Real-time validation for new password field
function initializeNewPasswordValidation() {
  const newPasswordInput = document.getElementById('new-password');
  const confirmPasswordInput = document.getElementById('confirm-password');

  if (newPasswordInput) {
    newPasswordInput.addEventListener('input', function () {
      const password = this.value.trim();
      const errorElement = document.getElementById('password-error');
      const formGroup = this.closest('.form-group');

      // Clear previous error
      if (errorElement) {
        errorElement.textContent = '';
        errorElement.style.display = 'none';
      }

      if (formGroup) {
        formGroup.classList.remove('has-error', 'has-success');
      }

      // Clear general feedback when typing
      clearGeneralPasswordFeedback();

      // Validate if there's input
      if (password.length > 0) {
        const validation = validateNewPassword(password);
        if (!validation.isValid) {
          showPasswordError('password-error', validation.message);
        } else {
          // Show success state
          if (formGroup) {
            formGroup.classList.add('has-success');
          }
        }

        // Re-validate confirm password if it has content
        const confirmPassword = confirmPasswordInput?.value.trim();
        if (confirmPassword) {
          const confirmValidation = validateConfirmPassword(password, confirmPassword);
          const confirmFormGroup = confirmPasswordInput.closest('.form-group, .form-row');

          if (!confirmValidation.isValid) {
            showPasswordError('confirmPassword-error', confirmValidation.message);
          } else {
            // Clear confirm password error and show success
            const confirmErrorElement = document.getElementById('confirmPassword-error');
            if (confirmErrorElement) {
              confirmErrorElement.textContent = '';
              confirmErrorElement.style.display = 'none';
            }
            if (confirmFormGroup) {
              confirmFormGroup.classList.remove('has-error');
              confirmFormGroup.classList.add('has-success');
            }
          }
        }
      }
    });
  }

  // Real-time validation for confirm password field
  if (confirmPasswordInput) {
    confirmPasswordInput.addEventListener('input', function () {
      const confirmPassword = this.value.trim();
      const newPassword = newPasswordInput?.value.trim() || '';
      const errorElement = document.getElementById('confirmPassword-error');
      const formGroup = this.closest('.form-group, .form-row');

      // Clear previous error
      if (errorElement) {
        errorElement.textContent = '';
        errorElement.style.display = 'none';
      }

      if (formGroup) {
        formGroup.classList.remove('has-error', 'has-success');
      }

      // Clear general feedback when typing
      clearGeneralPasswordFeedback();

      // Validate if there's input
      if (confirmPassword.length > 0) {
        const validation = validateConfirmPassword(newPassword, confirmPassword);
        if (!validation.isValid) {
          showPasswordError('confirmPassword-error', validation.message);
        } else {
          // Show success state
          if (formGroup) {
            formGroup.classList.add('has-success');
          }
        }
      }
    });
  }
}

// Update the password initialization
function initializePasswordChange() {
  console.log("🔑 Password change functionality ready");
  initializeNewPasswordValidation();
}

// Initialize notification toggles
function initializeNotificationToggles() {
  document.querySelectorAll(".notif-switch").forEach(function (switchEl) {
    switchEl.addEventListener("change", function () {
      const type = this.id.replace("notif-", "");
      const typeName = type.charAt(0).toUpperCase() + type.slice(1);

      if (this.checked) {
        showMessage(`"${typeName}" notifications enabled.`, "success");
      } else {
        showMessage(`"${typeName}" notifications disabled.`, "info");
      }

      // Here you would make an API call to save the notification preference
      console.log(
        `🔔 Notification ${type}: ${this.checked ? "enabled" : "disabled"}`
      );
    });
  });
}

// Initialize purchase tabs
function initializePurchaseTabs() {
  document.querySelectorAll(".purchase-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      // Remove active class from all tabs
      document.querySelectorAll(".purchase-tab").forEach(function (t) {
        t.classList.remove("active");
      });

      // Add active class to clicked tab
      this.classList.add("active");

      // Get tab type
      const tabType = this.dataset.tab;
      console.log(`📦 Switched to ${tabType} purchases`);

      // Here you would load purchase data based on tab type
      loadPurchases(tabType);
    });
  });
}

// Load purchases based on tab
function loadPurchases(type) {
  const purchaseList = document.querySelector(".purchase-list");
  if (!purchaseList) return;

  // Show loading state
  purchaseList.innerHTML =
    '<div style="text-align: center; padding: 20px;">Loading purchases...</div>';

  // Simulate API call
  setTimeout(() => {
    purchaseList.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #666;">
                <p>No ${type === "all" ? "" : type + " "}purchases found</p>
                <p style="font-size: 14px; margin-top: 8px;">Start shopping to see your orders here!</p>
            </div>
        `;
  }, 500);
}

// Initialize delete account functionality
function initializeDeleteAccount() {
  const deleteBtn = document.getElementById("delete-account-btn");
  if (!deleteBtn) return;

  deleteBtn.onclick = function () {
    if (
      confirm(
        "Are you sure you want to delete your account? This action cannot be undone."
      )
    ) {
      // Show confirmation dialog
      const confirmation = prompt('Type "DELETE" to confirm account deletion:');

      if (confirmation === "DELETE") {
        showMessage(
          "Account deletion initiated. You will be logged out shortly.",
          "warning"
        );

        // Here you would make an API call to delete the account
        console.log("🗑️ Account deletion requested");

        // Simulate account deletion
        setTimeout(() => {
          alert(
            "Your account has been deleted. You will now be redirected to the home page."
          );
          window.location.href = "/";
        }, 2000);
      } else if (confirmation !== null) {
        showMessage(
          'Account deletion cancelled. Please type "DELETE" exactly to confirm.',
          "error"
        );
      }
    }
  };
}

// Panel switching function (called by navigation buttons) - GLOBAL SCOPE
window.showPanel = function (name) {
  const panels = document.querySelectorAll('[id$="-panel"]');
  panels.forEach(function (panel) {
    panel.style.display = "none";
  });

  const targetPanel = document.getElementById(name + "-panel");
  if (!targetPanel) {
    console.warn("Panel not found:", name + "-panel");
    return;
  }

  targetPanel.style.display = "block";

  // Update navigation active state
  const navButtons = document.querySelectorAll(".nav-list button");
  navButtons.forEach(function (btn) {
    btn.classList.remove("active");
    const onclick = btn.getAttribute("onclick") || "";
    if (onclick.includes(`'${name}'`) || onclick.includes(`"${name}"`)) {
      btn.classList.add("active");
    }
  });

  console.log(`📋 Switched to ${name} panel`);
};

// Logout function (called by logout button) - GLOBAL SCOPE
window.handleLogout = function () {
  if (confirm("Are you sure you want to log out?")) {
    // Show loading state
    showMessage("Logging out...", "info");

    // Make logout request
    fetch("/logout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => {
        if (response.ok) {
          window.location.href = "/login";
        } else {
          throw new Error("Logout failed");
        }
      })
      .catch((error) => {
        console.error("Logout error:", error);
        // Fallback: redirect anyway
        window.location.href = "/login";
      });
  }
};

// Utility function to show messages
function showMessage(message, type = "info") {
  // Remove existing messages
  const existingMessages = document.querySelectorAll(".account-message");
  existingMessages.forEach((msg) => msg.remove());

  // Create message element
  const messageEl = document.createElement("div");
  messageEl.className = `account-message ${type}-message`;

  const icons = {
    success: "✅",
    error: "❌",
    warning: "⚠️",
    info: "ℹ️",
  };

  const colors = {
    success: { bg: "#d1fae5", border: "#10b981", text: "#065f46" },
    error: { bg: "#fee2e2", border: "#ef4444", text: "#991b1b" },
    warning: { bg: "#fef3c7", border: "#f59e0b", text: "#92400e" },
    info: { bg: "#e0f2fe", border: "#0ea5e9", text: "#075985" },
  };

  const style = colors[type] || colors.info;

  messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${style.bg};
        border: 1px solid ${style.border};
        color: ${style.text};
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        z-index: 1000;
        max-width: 300px;
        font-weight: 500;
        animation: slideInRight 0.3s ease;
    `;

  messageEl.innerHTML = `
        <div style="display: flex; align-items: center; gap: 8px;">
            <span>${icons[type] || icons.info}</span>
            <span>${message}</span>
            <button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; font-size: 18px; cursor: pointer; margin-left: 8px; opacity: 0.6;">×</button>
        </div>
    `;

  // Add CSS animation
  if (!document.querySelector("#account-message-styles")) {
    const style = document.createElement("style");
    style.id = "account-message-styles";
    style.textContent = `
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
    document.head.appendChild(style);
  }

  document.body.appendChild(messageEl);

  // Auto-remove after 5 seconds
  setTimeout(() => {
    if (messageEl && messageEl.parentNode) {
      messageEl.remove();
    }
  }, 5000);
}

// Handle page visibility for cleanup
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "hidden") {
    // Clear any temporary data when page is hidden
    console.log("🧹 Page hidden, cleaning up...");
  }
});

// Enhanced error handling
window.addEventListener("error", function (e) {
  console.error("🚨 JavaScript error in account page:", e);
});

// Add Card Form functionality
function initializeAddCardForm() {
  const addCardBtn = document.getElementById("addCardBtn");
  const addCardForm = document.getElementById("addCardForm");
  const cancelCardBtn = document.getElementById("cancelCardBtn");
  const newCardForm = document.getElementById("newCardForm");
  const cardNumberInput = document.getElementById("cardNumber");
  const expiryDateInput = document.getElementById("expiryDate");
  const cvvInput = document.getElementById("cvv");

  if (!addCardBtn || !addCardForm) return;

  // Show form when Add Card button is clicked
  addCardBtn.addEventListener("click", () => {
    addCardForm.style.display = "block";
    addCardBtn.style.display = "none";
  });

  // Hide form when Cancel button is clicked
  if (cancelCardBtn) {
    cancelCardBtn.addEventListener("click", () => {
      addCardForm.style.display = "none";
      addCardBtn.style.display = "block";
      newCardForm.reset();
    });
  }

  // Format card number input (add spaces every 4 digits)
  if (cardNumberInput) {
    cardNumberInput.addEventListener("input", (e) => {
      let value = e.target.value.replace(/\s/g, "").replace(/[^0-9]/g, "");
      let formattedValue = value.match(/.{1,4}/g)?.join(" ") || value;
      e.target.value = formattedValue;
    });
  }

  // Format expiry date input (MM/YY)
  if (expiryDateInput) {
    expiryDateInput.addEventListener("input", (e) => {
      let value = e.target.value.replace(/[^0-9]/g, "");
      if (value.length >= 2) {
        value = value.slice(0, 2) + "/" + value.slice(2, 4);
      }
      e.target.value = value;
    });
  }

  // Format CVV input (numbers only)
  if (cvvInput) {
    cvvInput.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, "");
    });
  }

  // Handle form submission
  if (newCardForm) {
    newCardForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const formData = new FormData(newCardForm);
      const cardData = {
        type: formData.get("cardType"),
        cardNumber: formData.get("cardNumber").replace(/\s/g, ""),
        cardHolder: formData.get("cardHolder"),
        expiryDate: formData.get("expiryDate"),
        cvv: formData.get("cvv"),
      };

      try {
        const response = await fetch("/account/add-card", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(cardData),
        });

        const result = await response.json();

        if (result.success) {
          alert("Card added successfully!");
          window.location.href = "/account?section=bank"; // Reload to show the new card
        } else {
          alert(result.message || "Failed to add card");
        }
      } catch (error) {
        console.error("Error adding card:", error);
        alert("An error occurred while adding the card");
      }
    });
  }

  // Initialize edit card form
  initializeEditCardForm();
}

// Initialize edit card modal and form
function initializeEditCardForm() {
  const editCardForm = document.getElementById("editCardForm");
  const editCardNumberInput = document.getElementById("editCardNumber");
  const editExpiryDateInput = document.getElementById("editExpiryDate");
  const editCvvInput = document.getElementById("editCvv");

  if (!editCardForm) return;

  // Format card number input (add spaces every 4 digits)
  if (editCardNumberInput) {
    editCardNumberInput.addEventListener("input", (e) => {
      let value = e.target.value.replace(/\s/g, "").replace(/[^0-9]/g, "");
      let formattedValue = value.match(/.{1,4}/g)?.join(" ") || value;
      e.target.value = formattedValue;
    });
  }

  // Format expiry date input (MM/YY)
  if (editExpiryDateInput) {
    editExpiryDateInput.addEventListener("input", (e) => {
      let value = e.target.value.replace(/[^0-9]/g, "");
      if (value.length >= 2) {
        value = value.slice(0, 2) + "/" + value.slice(2, 4);
      }
      e.target.value = value;
    });
  }

  // Format CVV input (numbers only)
  if (editCvvInput) {
    editCvvInput.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, "");
    });
  }

  // Handle form submission
  editCardForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(editCardForm);
    const cardData = {
      cardIndex: parseInt(formData.get("cardIndex")),
      type: formData.get("cardType"),
      cardNumber: formData.get("cardNumber").replace(/\s/g, ""),
      cardHolder: formData.get("cardHolder"),
      expiryDate: formData.get("expiryDate"),
      cvv: formData.get("cvv"),
    };

    try {
      const response = await fetch("/account/edit-card", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(cardData),
      });

      const result = await response.json();

      if (result.success) {
        alert("Card updated successfully!");
        window.location.href = "/account?section=bank";
      } else {
        alert(result.message || "Failed to update card");
      }
    } catch (error) {
      console.error("Error updating card:", error);
      alert("An error occurred while updating the card");
    }
  });
}

// Open edit card modal with pre-filled data
window.editCard = function (cardIndex) {
  // Find the card div element
  const cardDiv = document.querySelector(`[data-card-index="${cardIndex}"]`);
  if (!cardDiv) {
    alert("Card not found");
    return;
  }

  // Get card data from data attributes
  const cardType = cardDiv.getAttribute("data-card-type");
  const cardNumber = cardDiv.getAttribute("data-card-number");
  const cardHolder = cardDiv.getAttribute("data-card-holder");
  const cardExpiry = cardDiv.getAttribute("data-card-expiry");

  // Pre-fill the edit form
  document.getElementById("editCardIndex").value = cardIndex;
  document.getElementById("editCardType").value = cardType;
  document.getElementById("editCardNumber").value =
    cardNumber.match(/.{1,4}/g)?.join(" ") || cardNumber;
  document.getElementById("editCardHolder").value = cardHolder;
  document.getElementById("editExpiryDate").value = cardExpiry;
  document.getElementById("editCvv").value = ""; // CVV not stored

  // Show modal
  document.getElementById("editCardModal").style.display = "block";
};

// Close edit modal
window.closeEditModal = function () {
  document.getElementById("editCardModal").style.display = "none";
  document.getElementById("editCardForm").reset();
};

// Delete card from edit modal
window.deleteCardFromModal = async function () {
  const cardIndex = parseInt(document.getElementById("editCardIndex").value);
  closeEditModal();
  await deleteCard(cardIndex);
};

// Delete card
async function deleteCard(cardIndex) {
  const confirmed = confirm(
    "Are you sure you want to delete this card? This action cannot be undone."
  );
  if (!confirmed) return;

  try {
    const response = await fetch("/account/delete-card", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ cardIndex }),
    });

    const result = await response.json();

    if (result.success) {
      alert("Card deleted successfully!");
      window.location.href = "/account?section=bank";
    } else {
      alert(result.message || "Failed to delete card");
    }
  } catch (error) {
    console.error("Error deleting card:", error);
    alert("An error occurred while deleting the card");
  }
}

// Initialize address form
function initializeAddAddressForm() {
  const addAddressBtn = document.getElementById("addAddressBtn");
  const addAddressForm = document.getElementById("addAddressForm");
  const cancelAddressBtn = document.getElementById("cancelAddressBtn");
  const newAddressForm = document.getElementById("newAddressForm");
  const zipCodeInput = document.getElementById("zipCode");

  if (!addAddressBtn || !addAddressForm) return;

  // Show form when "+ Add address" button is clicked
  addAddressBtn.addEventListener("click", () => {
    addAddressForm.style.display = "block";
    addAddressBtn.style.display = "none";
  });

  // Hide form when Cancel button is clicked
  if (cancelAddressBtn) {
    cancelAddressBtn.addEventListener("click", () => {
      addAddressForm.style.display = "none";
      addAddressBtn.style.display = "block";
      newAddressForm.reset();
    });
  }

  // Handle form submission
  if (newAddressForm) {
    newAddressForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const formData = new FormData(newAddressForm);
      const addressData = {
        addressLine1: formData.get("addressLine1"),
        addressLine2: formData.get("addressLine2"),
        city: formData.get("city"),
        country: formData.get("country"),
      };

      try {
        const response = await fetch("/account/add-address", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(addressData),
        });

        const result = await response.json();

        if (result.success) {
          alert("Address added successfully!");
          window.location.href = "/account?section=address";
        } else {
          alert(result.message || "Failed to add address");
        }
      } catch (error) {
        console.error("Error adding address:", error);
        alert("An error occurred while adding the address");
      }
    });
  }

  // Initialize edit address form
  initializeEditAddressForm();
}

// Initialize edit address modal and form
function initializeEditAddressForm() {
  const editAddressForm = document.getElementById("editAddressForm");

  if (!editAddressForm) return;

  // Handle form submission
  editAddressForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData(editAddressForm);
    const addressData = {
      addressIndex: parseInt(formData.get("addressIndex")),
      addressLine1: formData.get("addressLine1"),
      addressLine2: formData.get("addressLine2"),
      city: formData.get("city"),
      country: formData.get("country"),
    };

    try {
      const response = await fetch("/account/edit-address", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(addressData),
      });

      const result = await response.json();

      if (result.success) {
        alert("Address updated successfully!");
        window.location.href = "/account?section=address";
      } else {
        alert(result.message || "Failed to update address");
      }
    } catch (error) {
      console.error("Error updating address:", error);
      alert("An error occurred while updating the address");
    }
  });
}

// Parse address string into components
function parseAddress(addressString) {
  // Expected format: "Street, Optional Line 2, City, Country"
  const parts = addressString.split(", ");

  const result = {
    addressLine1: "",
    addressLine2: "",
    city: "",
    country: "",
  };

  if (parts.length >= 3) {
    result.addressLine1 = parts[0] || "";
    result.country = parts[parts.length - 1];
    result.city = parts[parts.length - 2];

    // Check if there are extra parts (address line 2)
    if (parts.length > 3) {
      result.addressLine2 = parts.slice(1, parts.length - 2).join(", ");
    }
  } else if (parts.length === 2) {
    result.addressLine1 = parts[0];
    result.city = parts[1];
  } else {
    // Simple format, just put it in address line 1
    result.addressLine1 = addressString;
  }

  return result;
}

// Open edit address modal with pre-filled data
window.editAddress = function (addressIndex) {
  // Find the address div element
  const addressDiv = document.querySelector(
    `[data-address-index="${addressIndex}"]`
  );
  if (!addressDiv) {
    alert("Address not found");
    return;
  }

  // Get address data from data attribute
  const addressString = addressDiv.getAttribute("data-address");

  // Parse the address string
  const parsedAddress = parseAddress(addressString);

  // Pre-fill the edit form
  document.getElementById("editAddressIndex").value = addressIndex;
  document.getElementById("editAddressLine1").value =
    parsedAddress.addressLine1;
  document.getElementById("editAddressLine2").value =
    parsedAddress.addressLine2;
  document.getElementById("editCity").value = parsedAddress.city;
  document.getElementById("editCountry").value = parsedAddress.country;

  // Show modal
  document.getElementById("editAddressModal").style.display = "block";
};

// Close edit address modal
window.closeEditAddressModal = function () {
  document.getElementById("editAddressModal").style.display = "none";
  document.getElementById("editAddressForm").reset();
};

// Delete address from edit modal
window.deleteAddressFromModal = async function () {
  const addressIndex = parseInt(
    document.getElementById("editAddressIndex").value
  );
  closeEditAddressModal();
  await deleteAddress(addressIndex);
};

// Delete address
window.deleteAddress = async function (addressIndex) {
  const confirmed = confirm(
    "Are you sure you want to delete this address? This action cannot be undone."
  );
  if (!confirmed) return;

  try {
    const response = await fetch("/account/delete-address", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ addressIndex }),
    });

    const result = await response.json();

    if (result.success) {
      alert("Address deleted successfully!");
      window.location.href = "/account?section=address";
    } else {
      alert(result.message || "Failed to delete address");
    }
  } catch (error) {
    console.error("Error deleting address:", error);
    alert("An error occurred while deleting the address");
  }
};

// Current password validation functionality
let currentPasswordValidated = false;
let currentPasswordTimeout = null;

// Function to validate current password in real-time
async function validateCurrentPassword() {
  const currentPasswordInput = document.getElementById('current-password');
  const currentPassword = currentPasswordInput.value.trim();

  // Clear existing feedback
  clearCurrentPasswordFeedback();

  if (!currentPassword) {
    currentPasswordValidated = false;
    return;
  }

  if (currentPassword.length < 6) {
    showCurrentPasswordFeedback('Password must be at least 6 characters', 'error');
    currentPasswordValidated = false;
    return;
  }

  // Show loading state
  showCurrentPasswordFeedback('Verifying password...', 'loading');

  try {
    const response = await fetch('/api/verify-current-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentPassword: currentPassword
      })
    });

    const data = await response.json();

    if (data.success) {
      showCurrentPasswordFeedback('✅ Password verified successfully', 'success');
      currentPasswordValidated = true;
    } else {
      showCurrentPasswordFeedback('❌ Current password is incorrect', 'error', true);
      currentPasswordValidated = false;
    }
  } catch (error) {
    console.error('Password validation error:', error);
    showCurrentPasswordFeedback('❌ Error verifying password', 'error');
    currentPasswordValidated = false;
  }
}

// Function to show password feedback
function showCurrentPasswordFeedback(message, type, showForgotPassword = false) {
  clearCurrentPasswordFeedback();

  const currentPasswordInput = document.getElementById('current-password');
  const feedbackContainer = document.createElement('div');
  feedbackContainer.id = 'current-password-feedback';
  feedbackContainer.className = `password-feedback ${type}`;

  if (showForgotPassword) {
    feedbackContainer.innerHTML = `
            <div class="feedback-message">${message}</div>
            <div class="forgot-password-prompt">
                <span>Forgot your password? </span>
                <a href="/forgot-password" class="forgot-password-link">Reset it here</a>
            </div>
        `;
  } else {
    feedbackContainer.innerHTML = `<div class="feedback-message">${message}</div>`;
  }

  // Insert after the current password input
  currentPasswordInput.parentNode.insertBefore(feedbackContainer, currentPasswordInput.nextSibling);
}

// Function to clear password feedback
function clearCurrentPasswordFeedback() {
  const existingFeedback = document.getElementById('current-password-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
}

// Function to show general password feedback
function showGeneralPasswordFeedback(message, type) {
  clearGeneralPasswordFeedback();

  const passwordPanel = document.getElementById('password-panel');
  const feedbackContainer = document.createElement('div');
  feedbackContainer.id = 'general-password-feedback';
  feedbackContainer.className = `password-feedback ${type} general-feedback`;
  feedbackContainer.innerHTML = `<div class="feedback-message">${message}</div>`;

  // Insert at the top of the password panel
  const h2Element = passwordPanel.querySelector('h2');
  passwordPanel.insertBefore(feedbackContainer, h2Element.nextSibling);
}

// Function to clear general password feedback
function clearGeneralPasswordFeedback() {
  const existingFeedback = document.getElementById('general-password-feedback');
  if (existingFeedback) {
    existingFeedback.remove();
  }
}

// Event listeners for password validation
document.addEventListener('DOMContentLoaded', function () {
  const currentPasswordInput = document.getElementById('current-password');

  if (currentPasswordInput) {
    // Validate on input with debouncing
    currentPasswordInput.addEventListener('input', function () {
      // Clear previous timeout
      if (currentPasswordTimeout) {
        clearTimeout(currentPasswordTimeout);
      }

      // Reset validation state when user types
      currentPasswordValidated = false;

      // Set new timeout for validation
      currentPasswordTimeout = setTimeout(() => {
        validateCurrentPassword();
      }, 1000); // Wait 1 second after user stops typing
    });

    // Validate on blur (when user clicks away)
    currentPasswordInput.addEventListener('blur', function () {
      if (currentPasswordTimeout) {
        clearTimeout(currentPasswordTimeout);
      }
      validateCurrentPassword();
    });

    // Clear feedback when field is focused and empty
    currentPasswordInput.addEventListener('focus', function () {
      if (!this.value.trim()) {
        clearCurrentPasswordFeedback();
        currentPasswordValidated = false;
      }
    });
  }

  // Initialize new password validation
  initializeNewPasswordValidation();

  // Clear validation state when new password fields change
  const newPasswordInput = document.getElementById('new-password');
  const confirmPasswordInput = document.getElementById('confirm-password');

  if (newPasswordInput) {
    newPasswordInput.addEventListener('focus', function () {
      clearGeneralPasswordFeedback();
    });
  }

  if (confirmPasswordInput) {
    confirmPasswordInput.addEventListener('focus', function () {
      clearGeneralPasswordFeedback();
    });
  }
});

console.log("📄 Account page utilities loaded");
