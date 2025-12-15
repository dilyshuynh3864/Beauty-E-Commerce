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

    // ===== PASSWORD CHANGE =====
    setupPasswordChange();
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

// Password change functionality
function setupPasswordChange() {
    const verifyForm = document.getElementById('verify-password-form');
    const changeForm = document.getElementById('change-password-form');
    const cancelBtn = document.getElementById('cancel-password-btn');

    if (!verifyForm || !changeForm) return;

    let verifiedPassword = null;

    // Step 1: Verify current password
    verifyForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const currentPassword = document.getElementById('verify-current-password').value;
        const verifyMessageDiv = document.getElementById('verify-message');

        // Clear previous messages
        verifyMessageDiv.style.display = 'none';
        verifyMessageDiv.textContent = '';

        if (!currentPassword) {
            showVerifyMessage('Please enter your current password', 'error');
            return;
        }

        try {
            const response = await fetch('/api/verify-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ currentPassword })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Store verified password
                verifiedPassword = currentPassword;

                // Hide verification form
                verifyForm.style.display = 'none';

                // Show change password form
                changeForm.style.display = 'block';

                // Display current password (masked)
                document.getElementById('current-password-display').value = '••••••••';

                console.log('✅ Password verified, showing new password fields');
            } else {
                showVerifyMessage(data.message || 'Incorrect password', 'error');
                console.error('❌ Password verification failed:', data.message);
            }
        } catch (error) {
            showVerifyMessage('An error occurred. Please try again.', 'error');
            console.error('❌ Password verification error:', error);
        }
    });

    // Step 2: Change password
    changeForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;
        const messageDiv = document.getElementById('password-message');

        // Clear previous messages
        messageDiv.style.display = 'none';
        messageDiv.textContent = '';

        // Client-side validation
        if (!newPassword || !confirmPassword) {
            showPasswordMessage('All fields are required', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            showPasswordMessage('New password and confirmation do not match', 'error');
            return;
        }

        if (newPassword.length < 8) {
            showPasswordMessage('New password must be at least 8 characters long', 'error');
            return;
        }

        if (verifiedPassword === newPassword) {
            showPasswordMessage('New password must be different from current password', 'error');
            return;
        }

        try {
            const response = await fetch('/api/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    currentPassword: verifiedPassword,
                    newPassword,
                    confirmPassword
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                showPasswordMessage(data.message, 'success');

                // Reset forms after successful change
                setTimeout(() => {
                    resetPasswordForms();
                }, 2000);

                // Update last password change timestamp if available
                if (data.lastPasswordChange) {
                    const lastChangeElement = document.getElementById('last-password-change');
                    if (lastChangeElement) {
                        const date = new Date(data.lastPasswordChange);
                        lastChangeElement.textContent = `Last changed: ${date.toLocaleString()}`;
                        lastChangeElement.style.display = 'block';
                    }
                }

                console.log('✅ Password changed successfully');
            } else {
                showPasswordMessage(data.message || 'Failed to change password', 'error');
                console.error('❌ Password change failed:', data.message);
            }
        } catch (error) {
            showPasswordMessage('An error occurred. Please try again.', 'error');
            console.error('❌ Password change error:', error);
        }
    });

    // Cancel button - go back to verification form
    if (cancelBtn) {
        cancelBtn.addEventListener('click', function () {
            resetPasswordForms();
        });
    }

    // Helper function to reset both forms
    function resetPasswordForms() {
        verifyForm.reset();
        changeForm.reset();
        verifyForm.style.display = 'block';
        changeForm.style.display = 'none';
        verifiedPassword = null;

        // Clear all messages
        document.getElementById('verify-message').style.display = 'none';
        document.getElementById('password-message').style.display = 'none';
    }

    // Helper function to show verification messages
    function showVerifyMessage(message, type) {
        const messageDiv = document.getElementById('verify-message');
        messageDiv.textContent = message;
        messageDiv.style.display = 'block';

        if (type === 'success') {
            messageDiv.style.backgroundColor = '#d4edda';
            messageDiv.style.color = '#155724';
            messageDiv.style.border = '1px solid #c3e6cb';
        } else {
            messageDiv.style.backgroundColor = '#f8d7da';
            messageDiv.style.color = '#721c24';
            messageDiv.style.border = '1px solid #f5c6cb';
        }

        // Auto-hide after 5 seconds
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 5000);
    }

    // Helper function to show password change messages
    function showPasswordMessage(message, type) {
        const messageDiv = document.getElementById('password-message');
        messageDiv.textContent = message;
        messageDiv.style.display = 'block';

        if (type === 'success') {
            messageDiv.style.backgroundColor = '#d4edda';
            messageDiv.style.color = '#155724';
            messageDiv.style.border = '1px solid #c3e6cb';
        } else {
            messageDiv.style.backgroundColor = '#f8d7da';
            messageDiv.style.color = '#721c24';
            messageDiv.style.border = '1px solid #f5c6cb';
        }

        // Auto-hide after 5 seconds for errors
        if (type === 'error') {
            setTimeout(() => {
                messageDiv.style.display = 'none';
            }, 5000);
        }
    }
}
