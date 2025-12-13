
// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function () {

    // ===== PROFILE EDIT FUNCTIONALITY =====
    initializeProfileEdit();

    // ===== DOB DROPDOWNS =====
    populateDobDropdowns();

    // ===== PANEL SWITCHING =====
    setupPanelSwitching();

    // ===== NOTIFICATION TOGGLES =====
    setupNotificationToggles();

    // ===== DELETE ACCOUNT =====
    setupDeleteAccount();

    // ===== PURCHASE TABS =====
    setupPurchaseTabs();
});

// Profile Edit/Save functionality
function initializeProfileEdit() {
    const editBtn = document.getElementById('edit-profile-btn');
    const panel = document.getElementById('profile-panel');

    if (!editBtn || !panel) return;

    let editing = false;

    editBtn.addEventListener('click', function () {
        if (!editing) {
            // Enable all inputs/selects in profile panel
            panel.querySelectorAll('input, select').forEach(el => {
                el.removeAttribute('readonly');
                el.removeAttribute('disabled');
            });
            // Enable gender radio buttons
            panel.querySelectorAll('input[type="radio"]').forEach(el => {
                el.disabled = false;
            });
            editBtn.textContent = 'Save';
            editing = true;
        } else {
            // Save: set all fields back to readonly/disabled
            panel.querySelectorAll('input, select').forEach(el => {
                if (el.type === 'radio') {
                    el.disabled = true;
                } else {
                    el.setAttribute('readonly', '');
                    el.setAttribute('disabled', '');
                }
            });
            editBtn.textContent = 'Edit';
            editing = false;

            // Here you could add AJAX call to save data to server
            console.log('Profile data saved (demo)');
        }
    });
}

// Populate day and month dropdowns for Date of Birth
function populateDobDropdowns() {
    const daySelect = document.getElementById('dob-day');
    const monthSelect = document.getElementById('dob-month');

    // Populate day dropdown
    if (daySelect && daySelect.options.length < 31) {
        const currentDay = daySelect.value;
        daySelect.innerHTML = '';
        for (let i = 1; i <= 31; i++) {
            const opt = document.createElement('option');
            opt.value = i;
            opt.textContent = i;
            daySelect.appendChild(opt);
        }
        if (currentDay) daySelect.value = currentDay;
    }

    // Populate month dropdown
    if (monthSelect && monthSelect.options.length < 12) {
        const currentMonth = monthSelect.value;
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        monthSelect.innerHTML = '';
        months.forEach((m) => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            monthSelect.appendChild(opt);
        });
        if (currentMonth) monthSelect.value = currentMonth;
    }
}

// Panel switching functionality
function setupPanelSwitching() {
    // Make showPanel function globally accessible
    window.showPanel = function (name) {
        const panels = document.querySelectorAll('[id$="-panel"]');
        panels.forEach(function (p) {
            p.style.display = "none";
        });

        const target = document.getElementById(name + "-panel");
        if (!target) {
            console.warn("Panel not found:", name + "-panel");
            return;
        }
        target.style.display = "block";

        // Update nav-list active state
        const navButtons = document.querySelectorAll(".nav-list button");
        navButtons.forEach(function (btn) {
            btn.classList.remove("active");
            const onclick = btn.getAttribute("onclick") || "";
            if (onclick.indexOf("'" + name + "'") !== -1 || onclick.indexOf('"' + name + '"') !== -1) {
                btn.classList.add("active");
            }
        });
    };
}

// Notification toggle switches
function setupNotificationToggles() {
    document.querySelectorAll('.notif-switch').forEach(function (switchEl) {
        switchEl.addEventListener('change', function () {
            const type = this.id.replace('notif-', '');
            const typeName = type.charAt(0).toUpperCase() + type.slice(1);

            if (this.checked) {
                console.log(`"${typeName}" notifications enabled.`);
                alert(`"${typeName}" notifications enabled.`);
            } else {
                console.log(`"${typeName}" notifications disabled.`);
                alert(`"${typeName}" notifications disabled.`);
            }
        });
    });
}

// Delete account functionality
function setupDeleteAccount() {
    const deleteBtn = document.getElementById('delete-account-btn');
    if (!deleteBtn) return;

    deleteBtn.addEventListener('click', function () {
        if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
            alert('Your account has been deleted. (Demo only)');
            // Here you would add actual account deletion logic
            console.log('Account deletion requested');
        }
    });
}

// Purchase tab filtering
function setupPurchaseTabs() {
    document.querySelectorAll('.purchase-tab').forEach(function (tab) {
        tab.addEventListener('click', function () {
            // Remove active class from all tabs
            document.querySelectorAll('.purchase-tab').forEach(t => t.classList.remove('active'));

            // Add active class to clicked tab
            this.classList.add('active');

            // Filter order cards
            const filterStatus = this.getAttribute('data-tab');
            document.querySelectorAll('.order-card').forEach(card => {
                const cardStatus = card.getAttribute('data-status');
                if (filterStatus === 'all' || cardStatus === filterStatus) {
                    card.style.display = 'block';
                } else {
                    card.style.display = 'none';
                }
            });

            console.log(`Filtered orders by: ${filterStatus}`);
        });
    });
}
