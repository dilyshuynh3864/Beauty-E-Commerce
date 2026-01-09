
// Dynamic Cart functionality
document.addEventListener('DOMContentLoaded', function() {
    // Select All button functionality
    const selectAllBtn = document.getElementById('selectAllBtn');
    if (selectAllBtn) {
        selectAllBtn.addEventListener('click', () => {
            const checkboxes = document.querySelectorAll('.cart-item .checkbox');
            const allChecked = Array.from(checkboxes).every(checkbox => checkbox.checked);
            
            checkboxes.forEach(checkbox => {
                checkbox.checked = !allChecked;
            });
            
            if (allChecked) {
                selectAllBtn.textContent = 'Select All';
            } else {
                selectAllBtn.textContent = 'Deselect All';
            }
            
            updateReceipt();
        });
    }

    // Delete All button functionality
    const deleteAllBtn = document.getElementById('deleteAllBtn');
    if (deleteAllBtn) {
        deleteAllBtn.addEventListener('click', async () => {
            const checkedItems = document.querySelectorAll('.cart-item .checkbox:checked');
            
            if (checkedItems.length === 0) {
                alert('No items selected for deletion.');
                return;
            }
            
            const confirmed = confirm(`Are you sure you want to delete ${checkedItems.length} selected item(s) from your cart?`);
            
            if (confirmed) {
                const productIds = Array.from(checkedItems).map(checkbox => {
                    return checkbox.closest('.cart-item').dataset.productId;
                });
                
                try {
                    const response = await fetch('/api/cart/selected', {
                        method: 'DELETE',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({ productIds })
                    });
                    
                    if (response.ok) {
                        // Remove items from DOM
                        checkedItems.forEach(checkbox => {
                            const cartItem = checkbox.closest('.cart-item');
                            const productId = cartItem.dataset.productId;
                            
                            // Remove from cart container
                            cartItem.remove();
                            
                            // Remove from receipt
                            const receiptRow = document.querySelector(`#receiptTableBody tr[data-product-id="${productId}"]`);
                            if (receiptRow) {
                                receiptRow.remove();
                            }
                        });
                        
                        updateReceipt();
                        
                        // Check if cart is empty
                        const remainingItems = document.querySelectorAll('.cart-item');
                        if (remainingItems.length === 0) {
                            document.querySelector('.cart-container').innerHTML = '<div class="empty-cart"><p>Your cart is empty</p></div>';
                            selectAllBtn.textContent = 'Select All';
                        }
                    }
                } catch (error) {
                    console.error('Error deleting items:', error);
                    alert('Error deleting items. Please try again.');
                }
            }
        });
    }

    // Function to update price display and receipt for quantity change
    function updateQuantityDisplay(inputElement) {
        const productId = inputElement.dataset.productId;
        const newQuantity = parseInt(inputElement.value) || 1;
        const unitPrice = parseFloat(inputElement.dataset.unitPrice);
        
        // Update the displayed price for this cart item
        const cartItem = inputElement.closest('.cart-item');
        const priceDisplay = cartItem.querySelector('.item-price-value');
        if (priceDisplay) {
            priceDisplay.textContent = `$${(unitPrice * newQuantity).toFixed(2)}`;
        }
        
        // Update receipt quantity and price immediately
        const receiptRow = document.querySelector(`#receiptTableBody tr[data-product-id="${productId}"]`);
        if (receiptRow) {
            const quantityCell = receiptRow.querySelector('.receipt-quantity');
            const priceCell = receiptRow.querySelector('.receipt-price');
            
            quantityCell.textContent = newQuantity;
            priceCell.textContent = `$${(unitPrice * newQuantity).toFixed(2)}`;
        }
        
        // Update receipt totals
        updateReceipt();
    }

    // Update receipt in real-time as user types
    document.addEventListener('input', function(e) {
        if (e.target.classList.contains('quantity-input')) {
            const newQuantity = parseInt(e.target.value) || 1;
            
            if (newQuantity >= 1) {
                updateQuantityDisplay(e.target);
            }
        }
    });

    // Quantity input change handlers (persists to server)
    document.addEventListener('change', async function(e) {
        if (e.target.classList.contains('quantity-input')) {
            const productId = e.target.dataset.productId;
            let newQuantity = parseInt(e.target.value) || 1;
            
            if (newQuantity < 1) {
                e.target.value = 1;
                newQuantity = 1;
                updateQuantityDisplay(e.target);
                return;
            }
            
            try {
                const response = await fetch('/api/cart/update', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ productId, quantity: newQuantity })
                });
                
                if (!response.ok) {
                    alert('Error updating quantity. Please try again.');
                }
            } catch (error) {
                console.error('Error updating quantity:', error);
                alert('Error updating quantity. Please try again.');
            }
        }
    });

    // Checkbox change handlers
    document.addEventListener('change', function(e) {
        if (e.target.classList.contains('checkbox')) {
            updateReceipt();
        }
    });

    // Delete individual item handlers
    document.addEventListener('click', async function(e) {
        if (e.target.classList.contains('delete-btn')) {
            const productId = e.target.dataset.productId;
            const cartItem = e.target.closest('.cart-item');
            const productName = cartItem.querySelector('.item-name').textContent;
            
            const confirmed = confirm(`Are you sure you want to remove "${productName}" from your cart?`);
            
            if (confirmed) {
                try {
                    const response = await fetch(`/api/cart/item/${productId}`, {
                        method: 'DELETE'
                    });
                    
                    if (response.ok) {
                        // Remove from DOM
                        cartItem.remove();
                        
                        // Remove from receipt
                        const receiptRow = document.querySelector(`#receiptTableBody tr[data-product-id="${productId}"]`);
                        if (receiptRow) {
                            receiptRow.remove();
                        }
                        
                        updateReceipt();
                        
                        // Check if cart is empty
                        const remainingItems = document.querySelectorAll('.cart-item');
                        if (remainingItems.length === 0) {
                            document.querySelector('.cart-container').innerHTML = '<div class="empty-cart"><p>Your cart is empty</p></div>';
                            selectAllBtn.textContent = 'Select All';
                        }
                    }
                } catch (error) {
                    console.error('Error deleting item:', error);
                    alert('Error deleting item. Please try again.');
                }
            }
        }
    });

    function updateReceipt() {
        const cartItems = document.querySelectorAll('.cart-item');
        let totalQuantity = 0;
        let totalPrice = 0;

        cartItems.forEach((item) => {
            const checkbox = item.querySelector('.checkbox');
            const productId = item.dataset.productId;
            const quantityInput = item.querySelector('.quantity-input');
            const quantity = parseInt(quantityInput.value) || 0;
            const unitPrice = parseFloat(quantityInput.dataset.unitPrice);
            const itemTotal = quantity * unitPrice;

            const receiptRow = document.querySelector(`#receiptTableBody tr[data-product-id="${productId}"]`);
            if (receiptRow) {
                if (checkbox.checked) {
                    receiptRow.style.display = '';
                    totalQuantity += quantity;
                    totalPrice += itemTotal;
                } else {
                    receiptRow.style.display = 'none';
                }
            }
        });

        // Update total row
        const totalQuantityElement = document.getElementById('totalQuantity');
        const totalPriceElement = document.getElementById('totalPrice');
        
        if (totalQuantityElement) {
            totalQuantityElement.textContent = totalQuantity;
        }
        
        if (totalPriceElement) {
            totalPriceElement.textContent = `$${totalPrice.toFixed(2)}`;
        }
    }

    // Confirm button functionality
    const confirmBtn = document.querySelector('.confirm-btn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', async () => {
            console.log('Confirm button clicked');
            const selectedItems = document.querySelectorAll('.cart-item .checkbox:checked');
            console.log('Selected items:', selectedItems.length);
            
            if (selectedItems.length === 0) {
                alert('Please select at least one item to proceed.');
                return;
            }
            
            // Navigate to purchase page
            console.log('Navigating to /purchase');
            window.location.href = '/purchase';
        });
    } else {
        console.error('Confirm button not found!');
    }

    // Initialize receipt on page load
    updateReceipt();
});