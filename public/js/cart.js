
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

    // Quantity input change handlers
    document.addEventListener('change', async function(e) {
        if (e.target.classList.contains('quantity-input')) {
            const productId = e.target.dataset.productId;
            const newQuantity = parseInt(e.target.value) || 1;
            
            if (newQuantity < 1) {
                e.target.value = 1;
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
                
                if (response.ok) {
                    // Update receipt quantity and price
                    const receiptRow = document.querySelector(`#receiptTableBody tr[data-product-id="${productId}"]`);
                    if (receiptRow) {
                        const quantityCell = receiptRow.querySelector('.receipt-quantity');
                        const priceCell = receiptRow.querySelector('.receipt-price');
                        const unitPrice = parseFloat(e.target.closest('.cart-item').querySelector('.item-price-value').textContent.replace('$', ''));
                        
                        quantityCell.textContent = newQuantity;
                        priceCell.textContent = `$${(unitPrice * newQuantity).toFixed(2)}`;
                    }
                    
                    updateReceipt();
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
            const quantity = parseInt(item.querySelector('.quantity-input').value) || 0;
            const priceText = item.querySelector('.item-price-value').textContent;
            const unitPrice = parseFloat(priceText.replace('$', ''));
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
        confirmBtn.addEventListener('click', () => {
            const selectedItems = document.querySelectorAll('.cart-item .checkbox:checked');
            if (selectedItems.length === 0) {
                alert('Please select at least one item to proceed.');
                return;
            }
            window.location.href = '/purchase';
        });
    }

    // Initialize receipt on page load
    updateReceipt();
});