// Purchase page functionality
document.addEventListener('DOMContentLoaded', function () {
    console.log('🚀 Purchase.js loaded - DOMContentLoaded fired');
    
    const popupOverlay = document.getElementById('popupOverlay');
    const popupBox = document.getElementById('popupBox');
    const popupTitle = document.getElementById('popupTitle');
    const popupContent = document.getElementById('popupContent');
    const savePopupBtn = document.querySelector('.save-popup');
    const addNewAddressBtn = document.querySelector('.add-new-address-btn');
    const totalAmountDisplay = document.getElementById('total-amount-display');
    const addressModal = document.getElementById('addressModal');
    const addressList = document.getElementById('addressList');
    const addNewAddressForm = document.getElementById('addNewAddressForm');
    const selectedAddressSpan = document.getElementById('selectedAddress');
    
    console.log('🔍 Elements found:', {
        popupOverlay: !!popupOverlay,
        popupBox: !!popupBox,
        popupTitle: !!popupTitle,
        popupContent: !!popupContent,
        savePopupBtn: !!savePopupBtn,
        addNewAddressBtn: !!addNewAddressBtn,
        totalAmountDisplay: !!totalAmountDisplay,
        addressModal: !!addressModal,
        addressList: !!addressList,
        addNewAddressForm: !!addNewAddressForm,
        selectedAddressSpan: !!selectedAddressSpan
    });

    let baseTotalAmount = parseFloat(window.baseTotal || 0); 
    let currentShippingCost = parseFloat(window.defaultShippingCost || 5.99); 
    let currentVoucherDiscount = 0;

    // TRONG purchase.js (Định nghĩa lại openPopup)
function openPopup(title, html, showAddNew, addNewCallback = null, saveCallback = null, buttonText = 'Choose') {
    console.log('🔔 openPopup called with:', { title, hasHtml: !!html, showAddNew, popupBoxExists: !!popupBox });
    
    if (!popupBox) {
        console.error('❌ popupBox element not found!');
        return;
    }
    
    popupTitle.textContent = title || 'Payment';
    popupContent.innerHTML = html || '';
    popupBox.style.display = 'block';
    popupOverlay.style.display = 'block';
    
    // Set button text
    if (savePopupBtn) {
        savePopupBtn.textContent = buttonText;
    }
    
    // Uncheck all radio buttons in the popup content after HTML is inserted
    setTimeout(() => {
        const popupRadios = popupContent.querySelectorAll('input[type="radio"]');
        popupRadios.forEach(radio => {
            radio.checked = false;
        });
    }, 0);
    
    console.log('✅ Popup displayed:', popupBox.style.display, popupOverlay.style.display);
    
    if (savePopupBtn) {
        savePopupBtn.removeEventListener('click', closePopup);
        // Use custom callback if provided, otherwise use applySelectedCard for card selection
        if (saveCallback) {
            savePopupBtn.onclick = saveCallback;
        } else {
            savePopupBtn.onclick = applySelectedCard;
        }
    }

    if (addNewAddressBtn) {
        if (showAddNew) {
            addNewAddressBtn.style.display = 'inline-block';
            addNewAddressBtn.onclick = addNewCallback || (() => console.log('Add New clicked without specific function.'));
        } else {
            addNewAddressBtn.style.display = 'none';
        }
    }
}

    function closePopup() {
        if (!popupBox) return;
        popupBox.style.display = 'none';
        popupOverlay.style.display = 'none';
    }

    if (popupOverlay) popupOverlay.addEventListener('click', closePopup);

    // Store selected card data temporarily
    let selectedCardData = null;

    // Event delegation for radio button selection in popup
    if (popupContent) {
        popupContent.addEventListener('change', function(e) {
            if (e.target.classList.contains('card-radio')) {
                // Store the selected card data without filling the form yet
                selectedCardData = {
                    cardHolder: e.target.dataset.cardHolder,
                    cardNumber: e.target.dataset.cardNumber,
                    expiry: e.target.dataset.expiry,
                    cvv: e.target.dataset.cvv,
                    type: e.target.dataset.type
                };
                console.log('💳 Card selected:', selectedCardData);
            }
        });
    }

    // Function to apply selected card to the form
    function applySelectedCard() {
        if (!selectedCardData) {
            console.log('⚠️ No card selected');
            alert('Please select a card');
            return;
        }

        // Fill in the main form fields
        const cardNameInput = document.getElementById('card-name');
        const cardNumberInput = document.getElementById('card-number');
        const expiryDateInput = document.getElementById('expiry-date');
        const cvvInput = document.getElementById('cvv');

        if (cardNameInput) cardNameInput.value = selectedCardData.cardHolder || '';
        if (cardNumberInput) cardNumberInput.value = selectedCardData.cardNumber || '';
        if (expiryDateInput) expiryDateInput.value = selectedCardData.expiry || '';
        if (cvvInput) cvvInput.value = selectedCardData.cvv || '';

        // Update the payment method in confirmation section
        const confirmationPayment = document.querySelector('.confirmation-row:nth-child(6) .value');
        if (confirmationPayment) {
            const cardType = selectedCardData.type || 'Credit Card';
            const lastFour = String(selectedCardData.cardNumber || '0000').slice(-4);
            const cardTypeFormatted = (cardType || '').toLowerCase().replace(/\s+/g, '');
            confirmationPayment.innerHTML = `<img src="/images/${cardTypeFormatted}.png" alt="${cardType}" class="mc-icon"> ****${lastFour}`;
        }

        console.log('✅ Card information filled:', selectedCardData);
        
        // Clear the temporary storage
        selectedCardData = null;
        
        // Close the popup immediately
        closePopup();
    }

    function buildSavedCardsHTML(cards) {
        let cardHTML = '<div class="saved-cards">';
        cards.forEach((card, index) => {
            const isDefault = index === 0;
            const imgType = (card.type || '').toLowerCase().replace(/\s+/g, '');
            
            const safeCardNumber = String(card.cardNumber || '0000');
            const lastFour = safeCardNumber.slice(-4);
            
            cardHTML += `
                <label class="card-option">
                    <input type="radio" 
                           name="selectedCard" 
                           value="${card.cardNumber}" 
                           data-card-holder="${card.cardHolder || ''}" 
                           data-card-number="${card.cardNumber || ''}" 
                           data-expiry="${card.expiry || ''}" 
                           data-cvv="${card.cvv || ''}"
                           data-type="${card.type || 'Card'}" 
                           class="card-radio">
                    <img src="/images/${imgType}.png" alt="${card.type}" class="mc-icon" onerror="this.style.display='none'">
                    <span class="card-details">
                        <strong>****${lastFour}</strong>
                        <br>
                        <span style="text-align: left; display: block; font-size: 0.95em;">${card.cardHolder || ''}</span>
                        <span class="card-expiry">(Exp: ${card.expiry || 'MM/YY'})</span>
                    </span>
                </label><br>
            `;
        });
        cardHTML += '</div>';
        return cardHTML;
    }

    function newCardFormHTML() {
        return `
            <div class="new-card-form">
                <div class="form-group">
                    <label for="popup-card-holder">Card Holder Name</label>
                    <input type="text" id="popup-card-holder" placeholder="John Doe" required>
                </div>
                <div class="form-group">
                    <label for="popup-card-number">Card Number</label>
                    <input type="text" id="popup-card-number" placeholder="1234 5678 9012 3456" required>
                </div>
                <div class="form-group">
                    <label for="popup-expiry">Expiration Date</label>
                    <input type="text" id="popup-expiry" placeholder="MM/YY" required>
                </div>
                <div class="form-group">
                    <label for="popup-cvv">CVV</label>
                    <input type="text" id="popup-cvv" placeholder="123" required>
                </div>
            </div>
        `;
    }

    // Function to save new card
    function saveNewCard(cardType) {
        const cardHolder = document.getElementById('popup-card-holder')?.value.trim();
        const cardNumber = document.getElementById('popup-card-number')?.value.trim();
        const expiry = document.getElementById('popup-expiry')?.value.trim();
        const cvv = document.getElementById('popup-cvv')?.value.trim();
        const expiryInput = document.getElementById('popup-expiry');

        if (!cardHolder || !cardNumber || !expiry || !cvv) {
            alert('Please fill in all card information');
            return;
        }

        // Validate expiry date format and value
        if (expiry.length !== 5 || !expiry.includes('/')) {
            alert('Please enter expiry date in MM/YY format');
            return;
        }

        const parts = expiry.split('/');
        const month = parseInt(parts[0]);
        const year = parseInt('20' + parts[1]);

        if (month < 1 || month > 12) {
            alert('Invalid month! Month must be between 01 and 12.');
            return;
        }

        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth() + 1;

        if (year < currentYear || (year === currentYear && month < currentMonth)) {
            alert(`Card expiry date (${parts[0]}/${parts[1]}) has already passed. Please enter a valid future date.`);
            return;
        }

        // Create new card object
        const newCard = {
            cardHolder: cardHolder,
            cardNumber: cardNumber,
            expiry: expiry,
            cvv: cvv,
            type: cardType || 'Card'
        };

        // Add to window.userCards array
        if (!Array.isArray(window.userCards)) {
            window.userCards = [];
        }
        window.userCards.push(newCard);

        console.log('✅ New card saved:', newCard);
        alert(`${cardType || 'Card'} added successfully!`);

        // Fill the main form with the new card data
        const cardNameInput = document.getElementById('card-name');
        const cardNumberInput = document.getElementById('card-number');
        const expiryDateInput = document.getElementById('expiry-date');
        const cvvInput = document.getElementById('cvv');

        if (cardNameInput) cardNameInput.value = cardHolder;
        if (cardNumberInput) cardNumberInput.value = cardNumber;
        if (expiryDateInput) expiryDateInput.value = expiry;
        if (cvvInput) cvvInput.value = cvv;

        closePopup();
    }

    const paymentButtons = document.querySelectorAll('.payment-btn');
    console.log('Found payment buttons:', paymentButtons.length);
    
    paymentButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault(); // Prevent default button behavior
            
            const img = btn.querySelector('img');
            const altText = (img && img.alt ? img.alt : '').toLowerCase();

            const isAuthenticated = !!window.isAuthenticated;
            const userCards = Array.isArray(window.userCards) ? window.userCards : [];
            
            

            if (!isAuthenticated) {
                console.log('Opening new card form for guest');
                const saveCardCallback = () => saveNewCard(titleName.charAt(0).toUpperCase() + titleName.slice(1));
                openPopup('Enter Card Information', newCardFormHTML(), false, null, saveCardCallback, 'Save');
                return;
            }

            const byType = (t) => userCards.filter(c => (c.type || '').toLowerCase().includes(t)); 
            let matchingCards = [];

            if (altText.includes('visa')) {
                matchingCards = byType('visa');
            } else if (altText.includes('mastercard') || altText.includes('master')) {
                matchingCards = byType('mastercard');
            } else if (altText.includes('amex') || altText.includes('american')) {
                matchingCards = userCards.filter(c => {
                    const ct = (c.type || '').toLowerCase();
                    return ct.includes('amex') || ct.includes('american express');
                });
            } else if (altText.includes('discover')) {
                matchingCards = byType('discover');
            }

            const titleName = altText ? altText.replace(/logo|alt/gi, '').trim().replace(/\s+/g, ' ') : 'Card';
            console.log('🔵 Title name:', titleName);
            console.log('🔵 Matching cards found:', matchingCards.length);

            const addNewCardAction = () => {
                console.log('🔵 Add new card action called');
                const cardTypeName = titleName.charAt(0).toUpperCase() + titleName.slice(1);
                const saveCardCallback = () => saveNewCard(cardTypeName);
                openPopup(`Add New ${cardTypeName} Card`, newCardFormHTML(), false, null, saveCardCallback, 'Save');
            };
            
            if (matchingCards.length > 0) {
                openPopup(
                    `My ${titleName.charAt(0).toUpperCase() + titleName.slice(1)} Cards`, 
                    buildSavedCardsHTML(matchingCards), 
                    true, 
                    addNewCardAction 
                );
                
                if (addNewAddressBtn) {
                    addNewAddressBtn.textContent = '+ Add New Card';
                }
            } else {
                const cardTypeName = titleName.charAt(0).toUpperCase() + titleName.slice(1);
                const saveCardCallback = () => saveNewCard(cardTypeName);
                openPopup(`Add New ${cardTypeName} Card`, newCardFormHTML(), false, null, saveCardCallback, 'Save');
            }
        });
    });

    const addAddressBtn = document.querySelector('.add-address-btn');
    if (addAddressBtn) {
        addAddressBtn.addEventListener('click', () => {
            const addressFormHTML = `
                <div class="address-form">
                    <div class="form-group">
                        <label for="address-street">Street Address</label>
                        <input type="text" id="address-street" placeholder="Enter street address" required>
                    </div>
                    <div class="form-group">
                        <label for="address-city">City</label>
                        <input type="text" id="address-city" placeholder="Enter city" required>
                    </div>
                    <div class="form-group">
                        <label for="address-state">State/Province</label>
                        <input type="text" id="address-state" placeholder="Enter state or province" required>
                    </div>
                    <div class="form-group">
                        <label for="address-zip">Postal Code</label>
                        <input type="text" id="address-zip" placeholder="Enter postal code" required>
                    </div>
                    <div class="form-group">
                        <label for="address-country">Country</label>
                        <input type="text" id="address-country" placeholder="Enter country" required>
                    </div>
                </div>
            `;
            
            const saveAddressCallback = () => {
                const street = document.getElementById('address-street').value.trim();
                const city = document.getElementById('address-city').value.trim();
                const state = document.getElementById('address-state').value.trim();
                const zip = document.getElementById('address-zip').value.trim();
                const country = document.getElementById('address-country').value.trim();

                if (!street || !city || !state || !zip || !country) {
                    alert('Please fill in all address fields');
                    return;
                }

                const newAddress = `${street}, ${city}, ${state}, ${zip}, ${country}`;
                
                // Update the shipping address in the address list (Default address)
                const defaultAddressText = document.querySelector('.address-text');
                if (defaultAddressText) {
                    defaultAddressText.textContent = newAddress;
                }
                
                // Update the confirmation section
                const confirmationAddress = document.querySelector('.confirmation-row:nth-child(4) .value');
                if (confirmationAddress) {
                    confirmationAddress.textContent = newAddress;
                }
                
                // Close the popup immediately after updating
                closePopup();
            };
            
            openPopup("Add New Address", addressFormHTML, false, null, saveAddressCallback, 'Choose');
        });
    }

    const applyVoucherBtn = document.querySelector('.apply-voucher-btn');
    if (applyVoucherBtn) {
        applyVoucherBtn.addEventListener('click', () => {
            
            const voucherHTML = `
                <div class="voucher-selection">
                    <label class="voucher-option">
                        <input type="radio" name="voucher" value="FREESHIP" data-type="shipping" data-discount="5.99" class="voucher-radio">
                        <span class="voucher-info">
                            <strong>FREESHIP</strong> - Free Standard Shipping<br>
                        </span>
                    </label><br>
                    <label class="voucher-option">
                        <input type="radio" name="voucher" value="SAVE10" data-type="percent" data-discount="10" class="voucher-radio">
                        <span class="voucher-info">
                            <strong>SAVE10</strong> - 10% off orders over $50<br>
                        </span>
                    </label><br>
                    <label class="voucher-option">
                        <input type="radio" name="voucher" value="SAVE20" data-type="percent" data-discount="20" class="voucher-radio">
                        <span class="voucher-info">
                            <strong>SAVE20</strong> - 20% off orders over $100<br>
                        </span>
                    </label><br>
                    <label class="voucher-option">
                        <input type="radio" name="voucher" value="FIXED25" data-type="fixed" data-discount="25" class="voucher-radio">
                        <span class="voucher-info">
                            <strong>FIXED25</strong> - $25 off orders over $150<br>
                            <small>Fixed discount amount</small>
                        </span>
                    </label>
                </div>
            `;
            
            const saveVoucherAction = () => {
                const selectedVoucher = document.querySelector('input[name="voucher"]:checked');
                if (selectedVoucher) {
                    applyVoucher(selectedVoucher);
                }
                closePopup(); 
            };

            openPopup(
                "Available Vouchers", 
                voucherHTML, 
                false, 
                null, 
                saveVoucherAction 
            );
        });
    }

    // Function to apply selected voucher
    function applyVoucher(voucherInput) {
        const voucherCode = voucherInput.value;
        const voucherType = voucherInput.dataset.type;
        const discountValue = parseFloat(voucherInput.dataset.discount);

        // Get base total (without any discounts) for calculation
        const baseTotal = baseTotalAmount + currentShippingCost;
        const voucherDisplay = document.getElementById('voucher-display');

        let discountAmount = 0;
        let voucherText = 'No vouchers applied';

        if (voucherType === 'shipping') {
            // Free shipping voucher - only applies to standard shipping ($5.99)
            if (currentShippingCost === 5.99) {
                discountAmount = currentShippingCost;
                voucherText = `${voucherCode} applied - Free Shipping (-$${discountAmount.toFixed(2)})`;
            } else {
                alert('FREESHIP voucher only applies to Standard Shipping ($5.99)');
                return;
            }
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

        // Update voucher display in confirmation section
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
        payNowBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            
            // Show processing message
            payNowBtn.disabled = true;
            payNowBtn.textContent = 'Processing...';
            
            try {
                // Get the product IDs being purchased
                const purchaseItems = window.purchaseItems || [];
                console.log('🛍️ Purchase items:', purchaseItems);
                
                const productIds = purchaseItems.map(item => {
                    const id = item.productId || item.product_id || item._id;
                    console.log('📦 Item:', item.name || item.title, 'ID:', id);
                    return id;
                }).filter(Boolean);
                
                console.log('🆔 Product IDs to remove:', productIds);
                console.log('🛒 Is Buy Now?', window.isBuyNow);
                
                // Only clear cart if NOT a "Buy Now" purchase (Buy Now items aren't in cart)
                if (!window.isBuyNow && productIds.length > 0) {
                    const response = await fetch('/cart/clear', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ productIds })
                    });
                    
                    if (!response.ok) {
                        throw new Error('Failed to clear cart');
                    }
                    
                    const data = await response.json();
                    console.log('✅ Cart items removed successfully');
                    
                    // Update cart count badge
                    const cartCountElement = document.querySelector('.cart-count');
                    if (data.remainingCount !== undefined) {
                        if (data.remainingCount > 0) {
                            if (cartCountElement) {
                                cartCountElement.textContent = data.remainingCount;
                                cartCountElement.style.display = 'inline-block';
                            }
                        } else {
                            if (cartCountElement) {
                                cartCountElement.style.display = 'none';
                            }
                        }
                    }
                }
                
                alert('Payment processed successfully!');
                window.location.href = '/';
            } catch (error) {
                console.error('Error processing payment:', error);
                alert('Payment processed but there was an issue clearing your cart. Please check your orders.');
                window.location.href = '/';
            } finally {
                payNowBtn.disabled = false;
                payNowBtn.textContent = 'Pay Now';
            }
        });
    }

    // Update confirmation section when shipping method changes
    const shippingSelect = document.querySelector('#shipping-method-select');
    if (shippingSelect) {
        shippingSelect.addEventListener('change', function () {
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

    function updateTotal() {
        const taxRate = 0.10; 
        let subTotalWithShip = baseTotalAmount + currentShippingCost;
        
       
        let finalAmountBeforeTax = subTotalWithShip - currentVoucherDiscount;
        if (finalAmountBeforeTax < 0) {
            finalAmountBeforeTax = 0; 
        }

        const currentTax = finalAmountBeforeTax * taxRate;
        
        const finalTotal = finalAmountBeforeTax + currentTax;

        if (totalAmountDisplay) {
            totalAmountDisplay.textContent = `$${finalTotal.toFixed(2)}`;
        }
        
        const taxDisplay = document.getElementById('tax-display'); 
        if (taxDisplay) {
            taxDisplay.textContent = `$${currentTax.toFixed(2)}`;
        }
    }

    // Format card number input
    function formatCardNumber(input) {
        // Remove all non-digit characters
        let value = input.value.replace(/\D/g, '');
        
        // Limit to 16 digits
        value = value.substring(0, 16);
        
        // Add space every 4 digits
        let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
        
        input.value = formattedValue;
    }

    // Add event listeners for card number formatting
    const mainCardNumberInput = document.getElementById('card-number');
    if (mainCardNumberInput) {
        mainCardNumberInput.addEventListener('input', function() {
            formatCardNumber(this);
        });
    }

    // Use event delegation for popup card number input (since it's dynamically created)
    document.addEventListener('input', function(e) {
        if (e.target.id === 'popup-card-number') {
            formatCardNumber(e.target);
        }
    });

    // Format expiry date (MM/YY) with validation
    function formatExpiryDate(input) {
        let value = input.value.replace(/\D/g, '');
        
        if (value.length >= 2) {
            // Validate month (01-12)
            let month = parseInt(value.substring(0, 2));
            if (month > 12) {
                alert('Invalid month! Month must be between 01 and 12.');
                month = 12;
                value = '12' + value.substring(2);
            } else if (month === 0 && value.length >= 2) {
                alert('Invalid month! Month cannot be 00.');
                month = 1;
                value = '01' + value.substring(2);
            }
            
            value = value.substring(0, 2) + '/' + value.substring(2, 4);
        }
        
        input.value = value;
        
        // Validate if complete (MM/YY format)
        if (value.length === 5) {
            const parts = value.split('/');
            const month = parseInt(parts[0]);
            const year = parseInt('20' + parts[1]); // Assume 20xx
            
            const currentDate = new Date();
            const currentYear = currentDate.getFullYear();
            const currentMonth = currentDate.getMonth() + 1; // 0-indexed
            
            // Check if the expiry date is in the past
            if (year < currentYear || (year === currentYear && month < currentMonth)) {
                alert(`Card expiry date (${parts[0]}/${parts[1]}) has already passed. Please enter a valid future date.`);
                input.setCustomValidity('Card expiry date cannot be in the past');
                input.style.borderColor = 'red';
            } else {
                input.setCustomValidity('');
                input.style.borderColor = '';
            }
        }
    }

    // Add event listeners for expiry date formatting
    const mainExpiryInput = document.getElementById('expiry-date');
    if (mainExpiryInput) {
        mainExpiryInput.addEventListener('input', function() {
            // Clear previous validation state when user types
            this.setCustomValidity('');
            this.style.borderColor = '';
            formatExpiryDate(this);
        });
    }

    document.addEventListener('input', function(e) {
        if (e.target.id === 'popup-expiry') {
            // Clear previous validation state when user types
            e.target.setCustomValidity('');
            e.target.style.borderColor = '';
            formatExpiryDate(e.target);
        }
    });

    // Format CVV (3-4 digits only)
    function formatCVV(input) {
        let value = input.value.replace(/\D/g, '');
        input.value = value.substring(0, 4);
    }

    const mainCVVInput = document.getElementById('cvv');
    if (mainCVVInput) {
        mainCVVInput.addEventListener('input', function() {
            formatCVV(this);
        });
    }

    document.addEventListener('input', function(e) {
        if (e.target.id === 'popup-cvv') {
            formatCVV(e.target);
        }
    });
    
    updateTotal(); 

    function showAddressForm() {
        addressModal.style.display = 'block';
        addressList.style.display = 'none';
        addNewAddressForm.style.display = 'block';
    }

    function saveAndSelectAddress() {
        const street = document.getElementById('newStreet').value.trim();
        const city = document.getElementById('newCity').value.trim();
        const state = document.getElementById('newState').value.trim();
        const postal = document.getElementById('newPostal').value.trim();
        const country = document.getElementById('newCountry').value.trim();

        if (!street || !city || !state || !postal || !country) {
            alert('Please fill in all address fields');
            return;
        }

        const newAddress = `${street}, ${city}, ${state}, ${postal}, ${country}`;
        selectedAddressSpan.textContent = newAddress;
        addressModal.style.display = 'none';
        
        // Clear form
        document.getElementById('newStreet').value = '';
        document.getElementById('newCity').value = '';
        document.getElementById('newState').value = '';
        document.getElementById('newPostal').value = '';
        document.getElementById('newCountry').value = '';
    }

    addNewAddressBtn.addEventListener('click', showAddressForm);

    document.getElementById('addressChooseBtn').addEventListener('click', saveAndSelectAddress);
});