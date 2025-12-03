
// Purchase page functionality
document.addEventListener('DOMContentLoaded', function() {
    const popupOverlay = document.getElementById('popupOverlay');
    const popupBox = document.getElementById('popupBox');
    const popupTitle = document.getElementById('popupTitle');
    const popupContent = document.getElementById('popupContent');
    const savePopupBtn = document.querySelector('.save-popup');
    const addNewAddressBtn = document.querySelector(".add-new-address-btn");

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
                <label><input type="checkbox"> <img src="/images/mastercard.png" alt="MasterCard Logo" class="mc-icon"> *********123 (default) </label> <br>
                <label><input type="checkbox"> <img src="/images/images.png" alt="Visa Logo" class="mc-icon"> *********456 </label> <br>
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
                <label><input type="checkbox"> Free Shipping</label><br>
                <label><input type="checkbox"> 10% off for bill over $1000</label><br>
                <label><input type="checkbox"> 20% off for bill over $2500</label><br>
            `, false);
        });
    }

    // Pay now button handler
    const payNowBtn = document.querySelector('.pay-now-btn');
    if (payNowBtn) {
        payNowBtn.addEventListener('click', () => {
            alert('Payment processed successfully!');
            window.location.href = '/';
        });
    }
});