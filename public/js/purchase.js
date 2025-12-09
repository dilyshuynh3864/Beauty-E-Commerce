
// Purchase page functionality
document.addEventListener('DOMContentLoaded', function() {
    const popupOverlay = document.getElementById('popupOverlay');
    const popupBox = document.getElementById('popupBox');
    const popupTitle = document.getElementById('popupTitle');
    const popupContent = document.getElementById('popupContent');
    const savePopupBtn = document.querySelector('.save-popup');
    const addNewAddressBtn = document.querySelector(".add-new-address-btn");

    // Global state tracking for consistent calculations
    let baseTotalAmount = null;
    let currentShippingCost = 5.99; // Default shipping
    let currentVoucherDiscount = 0;

    // Initialize base total on page load
    const initializeBaseTotal = () => {
        const totalDisplay = document.getElementById('total-amount-display');
        if (totalDisplay && baseTotalAmount === null) {
            const currentTotal = parseFloat(totalDisplay.textContent.replace('$', '')) || 0;
            // Base total = current total - default shipping cost
            baseTotalAmount = currentTotal - currentShippingCost;
        }
    };

    // Function to recalculate and update total
    function updateTotal() {
        const totalDisplay = document.getElementById('total-amount-display');
        if (totalDisplay && baseTotalAmount !== null) {
            const newTotal = baseTotalAmount + currentShippingCost - currentVoucherDiscount;
            totalDisplay.textContent = '$' + Math.max(0, newTotal).toFixed(2);
        }
    }

    initializeBaseTotal();

    function openPopup(title, contentHTML, showAddNewButton) {
        popupTitle.textContent = title;
        popupContent.innerHTML = contentHTML;

        // Toggle nút "Add New Address" / "Add New Card"
        if (showAddNewButton) {
            addNewAddressBtn.style.display = "inline-block";
        } else {
            addNewAddressBtn.style.display = "none";
        }

        popupOverlay.style.display = 'block';
        popupBox.style.display = 'block';
    }

    function savePopup() {
        popupOverlay.style.display = 'none';
        popupBox.style.display = 'none';
    }

    if (savePopupBtn) {
        savePopupBtn.addEventListener('click', savePopup);
    }
    
    if (popupOverlay) {
        popupOverlay.addEventListener('click', savePopup);
    }

    document.querySelectorAll('.payment-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            openPopup("My card", `
                <label><input type="checkbox"> <img src="/images/mastercard.png" alt="MasterCard Logo" class="mc-icon"> *********123 (default)</label> <br>
                <label><input type="checkbox"> <img src="/images/images.png" alt="Visa Logo" class="mc-icon"> *********456</label> <br>
            `, true);
            if (addNewAddressBtn) {
                addNewAddressBtn.textContent = "+ Add New Card";
            }
        });
    });

    const addAddressBtn = document.querySelector('.add-address-btn');
    if (addAddressBtn) {
        addAddressBtn.addEventListener('click', () => {
            openPopup("My address", `
                <label><input type="checkbox"> 702 Nguyen Van Linh Street, Tan Thuan Ward, HCM City</label> <br>
            `, true);
            if (addNewAddressBtn) {
                addNewAddressBtn.textContent = "+ Add New Address";
            }
        });
    }

    const applyVoucherBtn = document.querySelector('.apply-voucher-btn');
    if (applyVoucherBtn) {
        applyVoucherBtn.addEventListener('click', () => {
            openPopup("Available Vouchers", `
                <div class="voucher-selection">
                    <label class="voucher-option">
                        <input type="radio" name="voucher" value="FREESHIP" data-type="shipping" data-discount="5.99">
                        <span class="voucher-info">
                            <strong>FREESHIP</strong> - Free Standard Shipping<br>
                        </span>
                    </label><br>
                    <label class="voucher-option">
                        <input type="radio" name="voucher" value="SAVE10" data-type="percent" data-discount="10">
                        <span class="voucher-info">
                            <strong>SAVE10</strong> - 10% off orders over $50<br>
                        </span>
                    </label><br>
                    <label class="voucher-option">
                        <input type="radio" name="voucher" value="SAVE20" data-type="percent" data-discount="20">
                        <span class="voucher-info">
                            <strong>SAVE20</strong> - 20% off orders over $100<br>
                        </span>
                    </label><br>
                    <label class="voucher-option">
                        <input type="radio" name="voucher" value="FIXED25" data-type="fixed" data-discount="25">
                        <span class="voucher-info">
                            <strong>FIXED25</strong> - $25 off orders over $150<br>
                            <small>Fixed discount amount</small>
                        </span>
                    </label>
                </div>
            `, false);
            
            // Add event listener for voucher selection
            setTimeout(() => {
                const saveBtn = document.querySelector('.save-popup');
                if (saveBtn) {
                    saveBtn.onclick = () => {
                        const selectedVoucher = document.querySelector('input[name="voucher"]:checked');
                        if (selectedVoucher) {
                            applyVoucher(selectedVoucher);
                        }
                        savePopup();
                    };
                }
            }, 100);
        });
    }

    // Function to apply selected voucher
    function applyVoucher(voucherInput) {
        const voucherCode = voucherInput.value;
        const voucherType = voucherInput.dataset.type;
        const discountValue = parseFloat(voucherInput.dataset.discount);
        
        // Get base total (without any discounts) for calculation
        const baseTotal = baseTotalAmount + currentShippingCost;
        const voucherDisplay = document.querySelector('.confirmation-row:nth-last-child(2) .value'); // Vouchers row
        
        let discountAmount = 0;
        let voucherText = 'No vouchers applied';
        
        if (voucherType === 'shipping') {
            // Free shipping voucher - discount the shipping cost
            discountAmount = currentShippingCost;
            voucherText = `${voucherCode} applied - Free Shipping (-$${discountAmount.toFixed(2)})`;
        } else if (voucherType === 'percent') {
            // Percentage discount
            const minOrder = voucherCode === 'SAVE10' ? 50 : 100;
            
            if (baseTotal >= minOrder) {
                discountAmount = (baseTotal * discountValue) / 100;
                voucherText = `${voucherCode} applied - ${discountValue}% off (-$${discountAmount.toFixed(2)})`;
            } else {
                alert(`Minimum order amount for ${voucherCode} is $${minOrder}`);
                return;
            }
        } else if (voucherType === 'fixed') {
            // Fixed amount discount
            if (baseTotal >= 150) {
                discountAmount = discountValue;
                voucherText = `${voucherCode} applied - $${discountValue} off`;
            } else {
                alert(`Minimum order amount for ${voucherCode} is $150`);
                return;
            }
        }
        
        // Update global voucher discount state
        currentVoucherDiscount = discountAmount;
        
        // Update voucher display
        if (voucherDisplay) {
            voucherDisplay.textContent = voucherText;
        }
        
        // Recalculate total using the central function
        updateTotal();
        
        console.log('Voucher applied:', voucherCode, 'Discount:', discountAmount, 'New total:', (baseTotalAmount + currentShippingCost - currentVoucherDiscount));
    }

    // Pay now button handler
    const payNowBtn = document.querySelector('.pay-now-btn');
    if (payNowBtn) {
        payNowBtn.addEventListener('click', () => {
            alert('Payment processed successfully!');
            window.location.href = '/';
        });
    }

    // Update confirmation section when shipping method changes
    const shippingSelect = document.querySelector('#shipping-method-select');
    if (shippingSelect) {
        shippingSelect.addEventListener('change', function() {
            const selectedOption = this.options[this.selectedIndex];
            const shippingText = selectedOption.textContent.trim();
            const shippingPrice = parseFloat(selectedOption.getAttribute('data-price')) || 0;
            
            // Update global shipping cost
            currentShippingCost = shippingPrice;
            
            // Update confirmation section display
            const shippingDisplay = document.getElementById('shipping-method-display');
            if (shippingDisplay) {
                shippingDisplay.textContent = shippingText;
            }
            
            // Recalculate total using the central function
            updateTotal();
            
            console.log('Shipping method updated:', shippingText, 'Price:', shippingPrice, 'Base total:', baseTotalAmount);
        });
    }
    
    // Helper function to get current shipping cost from display
    function getCurrentShippingCost() {
        const shippingDisplay = document.getElementById('shipping-method-display');
        if (shippingDisplay) {
            const text = shippingDisplay.textContent;
            const match = text.match(/\$(\d+\.?\d*)/);
            return match ? parseFloat(match[1]) : 5.99; // Default to standard shipping
        }
        return 5.99;
    }
});