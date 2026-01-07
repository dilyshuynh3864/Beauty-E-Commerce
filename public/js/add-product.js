// Add Product Form Handler
document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("add-product-form");
  const errorMessage = document.getElementById("error-message");
  const successMessage = document.getElementById("success-message");

  // Initialize with one empty input for each array field
  addArrayItem("ingredients");
  addArrayItem("skinTypes");
  addArrayItem("imageUrls");
  // Note: flags are now handled via checkboxes, not array items

  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    // Clear previous messages
    errorMessage.style.display = "none";
    successMessage.style.display = "none";

    // Collect form data
    const formData = {
      productId: document.getElementById("productId").value.trim(),
      name: document.getElementById("name").value.trim(),
      category: document.getElementById("category").value,
      subCategory: document.getElementById("subCategory").value.trim(),
      description: document.getElementById("description").value.trim(),
      ingredients: getArrayValues("ingredients"),
      skinTypes: getArrayValues("skinTypes"),
      usage: document.getElementById("usage").value.trim(),
      imageUrls: getArrayValues("imageUrls"),
      price: parseFloat(document.getElementById("price").value),
      discountPrice: document.getElementById("discountPrice").value
        ? parseFloat(document.getElementById("discountPrice").value)
        : null,
      stockQuantity:
        parseInt(document.getElementById("stockQuantity").value) || 0,
      flags: getCheckedFlags(),
    };

    // Validate required fields
    if (
      !formData.productId ||
      !formData.name ||
      !formData.category ||
      !formData.price
    ) {
      errorMessage.textContent = "Please fill in all required fields.";
      errorMessage.style.display = "block";
      return;
    }

    try {
      const response = await fetch("/api/product/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok) {
        successMessage.textContent =
          "Product added successfully! Redirecting...";
        successMessage.style.display = "block";

        // Redirect to home page after 2 seconds
        setTimeout(() => {
          window.location.href = "/";
        }, 2000);
      } else {
        errorMessage.textContent = result.message || "Failed to add product.";
        errorMessage.style.display = "block";
      }
    } catch (error) {
      console.error("Error adding product:", error);
      errorMessage.textContent = "An error occurred while adding the product.";
      errorMessage.style.display = "block";
    }
  });
});

// Helper function to get checked flag values
function getCheckedFlags() {
  const flagCheckboxes = document.querySelectorAll(
    'input[name="flags"]:checked'
  );
  return Array.from(flagCheckboxes).map((checkbox) => checkbox.value);
}

// Helper function to add array input fields
function addArrayItem(fieldName) {
  const container = document.getElementById(`${fieldName}-container`);
  const itemDiv = document.createElement("div");
  itemDiv.className = "array-item";

  const input = document.createElement("input");
  input.type = "text";
  input.className = `${fieldName}-input`;
  input.placeholder = `Enter ${fieldName}`;

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.textContent = "Remove";
  removeBtn.onclick = function () {
    container.removeChild(itemDiv);
  };

  itemDiv.appendChild(input);
  itemDiv.appendChild(removeBtn);
  container.appendChild(itemDiv);
}

// Helper function to get all values from array inputs
function getArrayValues(fieldName) {
  const inputs = document.querySelectorAll(`.${fieldName}-input`);
  const values = [];

  inputs.forEach((input) => {
    const value = input.value.trim();
    if (value) {
      values.push(value);
    }
  });

  return values;
}
