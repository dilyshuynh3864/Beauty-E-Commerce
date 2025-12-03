
// Cart functionality
document.addEventListener('DOMContentLoaded', function() {
    // Select All button functionality
    const selectAllBtn = document.getElementById('selectAllBtn');
    if (selectAllBtn) {
        selectAllBtn.addEventListener('click', () => {
            const checkboxes = document.querySelectorAll('.checkbox');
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
    deleteAllBtn.addEventListener('click', () => {
        const checkedItems = document.querySelectorAll('.cart-item .checkbox:checked');
            
        // Show confirmation dialog
        const confirmed = confirm(`Are you sure you want to delete ${checkedItems.length} selected item(s) from your cart?`);
            
        if (confirmed) {
            // Get the indices of checked items before deletion
            const checkedIndices = [];
            checkedItems.forEach(checkbox => {
                const cartItem = checkbox.closest('.cart-item');
                const index = Array.from(document.querySelectorAll('.cart-item')).indexOf(cartItem);
                checkedIndices.push(index);
            });
                
            checkedIndices.sort((a, b) => b - a);
                
            checkedIndices.forEach(index => {
                deleteItem(index);
            });
                
            const remainingItems = document.querySelectorAll('.cart-item');
            if (remainingItems.length === 0) {
                selectAllBtn.textContent = 'Select All';
            }
        }
    });

    const quantityInputs = document.querySelectorAll('.quantity-input');
    const checkboxes = document.querySelectorAll('.checkbox');
    const receiptTable = document.querySelector('.receipt-table tbody');

    quantityInputs.forEach((input, index) => {
        input.addEventListener('change', () => {
            updateReceipt();
        });
    });

    checkboxes.forEach((checkbox, index) => {
        checkbox.addEventListener('change', () => {
            updateReceipt();
        });
    });

    function updateReceipt() {
        const cartItems = document.querySelectorAll('.cart-item');
        const receiptRows = document.querySelectorAll('.receipt-table tbody tr:not(.receipt-total-row)');
        let totalQuantity = 0;
        let totalPrice = 0;

        cartItems.forEach((item, index) => {
            const checkbox = item.querySelector('.checkbox');
            const quantity = parseInt(item.querySelector('.quantity-input').value) || 0;
            const priceText = item.querySelector('.item-price-value').textContent;
            const price = parseInt(priceText.match(/\$(\d+)/)[1]);
            const itemTotal = quantity * price;

            const receiptRow = receiptRows[index];
            if (receiptRow) {
                if (checkbox.checked) {
                    receiptRow.style.display = '';
                    receiptRow.cells[1].textContent = quantity;
                    receiptRow.cells[2].textContent = '$' + itemTotal;
                    
                    totalQuantity += quantity;
                    totalPrice += itemTotal;
                } else {
                    receiptRow.style.display = 'none';
                }
            }
        });

        const totalRow = receiptTable ? receiptTable.rows[receiptTable.rows.length - 1] : null;
        if (totalRow) {
            totalRow.cells[1].textContent = totalQuantity;
            totalRow.cells[2].textContent = '$' + totalPrice;
        }
    }

    // Delete item from cart and receipt
    const cartItemsContainer = document.querySelector('.cart-items');
    if (cartItemsContainer) {
        cartItemsContainer.addEventListener('click', function(e) {
            if (e.target.classList.contains('delete-btn')) {
                const cartItem = e.target.closest('.cart-item');
                const index = Array.from(document.querySelectorAll('.cart-item')).indexOf(cartItem);

                deleteItem(index);
            }
        });
    }

    function deleteItem(index) {
        const cartItems = document.querySelectorAll('.cart-item');
        const receiptRows = document.querySelectorAll('.receipt-table tbody tr:not(.receipt-total-row)');

        if (cartItems[index]) {
            cartItems[index].remove();
        }

        if (receiptRows[index]) {
            receiptRows[index].remove();
        }

        updateReceipt();
    }

    // Confirm button functionality
    const confirmBtn = document.querySelector('.confirm-btn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', () => {
            window.location.href = '/purchase';
        });
    }

    // Initialize receipt on page load
    updateReceipt();
});