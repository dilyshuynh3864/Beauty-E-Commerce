// Array management functions
function addArrayItem(fieldName) {
  const container = document.getElementById(`${fieldName}-container`);
  const itemDiv = document.createElement("div");
  itemDiv.className = "array-item";

  itemDiv.innerHTML = `
    <input type="text" placeholder="Enter ${fieldName}" />
    <button type="button" onclick="removeArrayItem(this)">Remove</button>
  `;

  container.appendChild(itemDiv);
}

function addArrayItemWithValue(fieldName, value) {
  const container = document.getElementById(`${fieldName}-container`);
  const itemDiv = document.createElement("div");
  itemDiv.className = "array-item";

  itemDiv.innerHTML = `
    <input type="text" value="${
      value || ""
    }" placeholder="Enter ${fieldName}" />
    <button type="button" onclick="removeArrayItem(this)">Remove</button>
  `;

  container.appendChild(itemDiv);
}

function removeArrayItem(button) {
  button.parentElement.remove();
}

function getArrayValues(fieldName) {
  const container = document.getElementById(`${fieldName}-container`);
  const inputs = container.querySelectorAll('input[type="text"]');
  const values = Array.from(inputs)
    .map((input) => input.value.trim())
    .filter((value) => value !== "");
  return values;
}

function getCheckedFlags() {
  const checkedBoxes = document.querySelectorAll('input[name="flags"]:checked');
  return Array.from(checkedBoxes).map((cb) => cb.value);
}

// Form submission
const form = document.getElementById("edit-product-form");
const errorMessage = document.getElementById("error-message");
const successMessage = document.getElementById("success-message");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Hide previous messages
  errorMessage.style.display = "none";
  successMessage.style.display = "none";

  // Collect form data
  const formData = {
    productId: document.getElementById("productId").value.trim(),
    name: document.getElementById("name").value.trim(),
    category: document.getElementById("category").value,
    subCategory: document.getElementById("subCategory").value,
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

  // Basic validation
  if (
    !formData.productId ||
    !formData.name ||
    !formData.category ||
    !formData.subCategory
  ) {
    errorMessage.textContent = "Please fill in all required fields";
    errorMessage.style.display = "block";
    return;
  }

  try {
    const response = await fetch(
      `/api/product/update?id=${formData.productId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      }
    );

    const result = await response.json();

    if (response.ok) {
      successMessage.textContent =
        result.message || "Product updated successfully!";
      successMessage.style.display = "block";

      // Redirect to product page after 1.5 seconds
      setTimeout(() => {
        window.location.href = `/review?id=${formData.productId}`;
      }, 1500);
    } else {
      errorMessage.textContent = result.message || "Failed to update product";
      errorMessage.style.display = "block";
    }
  } catch (error) {
    console.error("Error updating product:", error);
    errorMessage.textContent = "An error occurred while updating the product";
    errorMessage.style.display = "block";
  }
});
