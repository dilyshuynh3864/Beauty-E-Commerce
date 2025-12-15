document.addEventListener('DOMContentLoaded', function () {
    // Form validation and submission
    const form = document.getElementById('registrationForm');
    const inputs = form.querySelectorAll('input, select');

    // Real-time validation
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateField(input));
        input.addEventListener('input', () => clearError(input));
    });

    // Password confirmation check
    const confirmPasswordField = document.getElementById('confirmPassword');
    if (confirmPasswordField) {
        confirmPasswordField.addEventListener('input', function () {
            const password = document.getElementById('password').value;
            const confirmPassword = this.value;

            if (confirmPassword && password !== confirmPassword) {
                showError('confirmPassword', 'Passwords do not match');
            } else {
                clearError(this);
            }
        });
    }

    // Form submission
    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();

            if (validateForm()) {
                // Show loading state
                const submitBtn = form.querySelector('.create-btn');
                const originalText = submitBtn.textContent;
                submitBtn.textContent = 'Creating Account...';
                submitBtn.disabled = true;

                // Collect form data
                const formData = {
                    username: document.getElementById('username').value.trim(),
                    fullname: document.getElementById('fullname').value.trim(),
                    email: document.getElementById('email').value.trim(),
                    phone: document.getElementById('phone').value.trim(),
                    password: document.getElementById('password').value,
                    gender: document.querySelector('input[name="gender"]:checked')?.value,
                    day: document.getElementById('day').value,
                    month: document.getElementById('month').value,
                    year: document.getElementById('year').value
                };

                // Also save to local storage
                try {
                    const result = authManager.register(
                        formData.username,
                        formData.email,
                        formData.password
                    );

                    if (result.success) {
                        console.log('✅ User also saved to local storage');
                    }
                } catch (error) {
                    console.log('⚠️ Local storage save failed (continuing with server):', error);
                }

                // Submit to server
                this.submit();
            }
        });
    }

    // Validation functions
    function validateForm() {
        let isValid = true;

        inputs.forEach(input => {
            if (!validateField(input)) {
                isValid = false;
            }
        });

        // Check if passwords match
        const password = document.getElementById('password');
        const confirmPassword = document.getElementById('confirmPassword');
        if (password && confirmPassword && password.value !== confirmPassword.value) {
            showError('confirmPassword', 'Passwords do not match');
            isValid = false;
        }

        return isValid;
    }

    function validateField(field) {
        const value = field.value.trim();
        const name = field.name;

        // Clear previous errors
        clearError(field);

        // Check if required field is empty
        if (field.hasAttribute('required') && !value) {
            showError(name, 'This field is required');
            return false;
        }

        // Specific validations
        switch (name) {
            case 'username':
                if (value && (value.length < 3 || value.length > 20)) {
                    showError(name, 'Username must be between 3-20 characters');
                    return false;
                }
                if (value && !/^[a-zA-Z0-9_]+$/.test(value)) {
                    showError(name, 'Username can only contain letters, numbers, and underscores');
                    return false;
                }
                break;

            case 'fullname':
                // Only validate if user has entered something (it's optional)
                if (value && value.length > 0) {
                    if (value.length < 2) {
                        showError(name, 'Full name must be at least 2 characters if provided');
                        return false;
                    }
                    if (!/^[a-zA-Z\s]+$/.test(value)) {
                        showError(name, 'Name can only contain letters and spaces');
                        return false;
                    }
                }
                break;

            case 'email':
                if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                    showError(name, 'Please enter a valid email address');
                    return false;
                }
                break;

            case 'phone':
                if (value && !/^[0-9]{10,15}$/.test(value)) {
                    showError(name, 'Phone number must be 10-15 digits');
                    return false;
                }
                break;

            case 'password':
                if (value && value.length < 8) {
                    showError(name, 'Password must be at least 8 characters long');
                    return false;
                }
                if (value && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(value)) {
                    showError(name, 'Password must contain uppercase, lowercase, number, and special character');
                    return false;
                }
                break;
        }

        return true;
    }

    function showError(fieldName, message) {
        const errorSpan = document.getElementById(fieldName + '-error');
        const field = document.getElementById(fieldName) || document.querySelector(`[name="${fieldName}"]`);

        if (errorSpan) {
            errorSpan.textContent = message;
            errorSpan.style.display = 'block';
        }

        if (field) {
            field.classList.add('error');
        }
    }

    function clearError(field) {
        const errorSpan = document.getElementById(field.name + '-error') ||
            document.getElementById(field.id + '-error');

        if (errorSpan) {
            errorSpan.style.display = 'none';
        }

        field.classList.remove('error');
    }

    // Real-time username checking
    const usernameInput = document.getElementById('username');
    let usernameTimeout;

    if (usernameInput) {
        usernameInput.addEventListener('input', function () {
            const username = this.value.trim();

            // Clear previous timeout
            if (usernameTimeout) {
                clearTimeout(usernameTimeout);
            }

            // Clear previous feedback
            clearError(this);
            clearSuccess('username');

            if (username.length >= 3) {
                // Add loading indicator
                showLoading('username', 'Checking availability...');

                // Debounce the API call
                usernameTimeout = setTimeout(() => {
                    checkUsernameAvailability(username);
                }, 500);
            } else if (username.length > 0 && username.length < 3) {
                showError('username', 'Username must be at least 3 characters');
            }
        });
    }

    // Function to check username availability
    function checkUsernameAvailability(username) {
        fetch(`/api/check-username?username=${encodeURIComponent(username)}`)
            .then(response => response.json())
            .then(data => {
                clearLoading('username');

                if (data.available) {
                    showSuccess('username', data.message);
                } else {
                    showError('username', data.message);
                }
            })
            .catch(error => {
                console.error('Error checking username:', error);
                clearLoading('username');
                showError('username', 'Unable to check username availability');
            });
    }

    // Helper functions for feedback
    function showLoading(fieldName, message) {
        const errorSpan = document.getElementById(fieldName + '-error');
        if (errorSpan) {
            errorSpan.innerHTML = `<span class="loading-text">⏳ ${message}</span>`;
            errorSpan.style.display = 'block';
            errorSpan.style.color = '#17a2b8'; // Blue color for loading
        }
    }

    function clearLoading(fieldName) {
        const errorSpan = document.getElementById(fieldName + '-error');
        if (errorSpan) {
            errorSpan.innerHTML = '';
            errorSpan.style.display = 'none';
        }
    }

    function showSuccess(fieldName, message) {
        const errorSpan = document.getElementById(fieldName + '-error');
        if (errorSpan) {
            errorSpan.innerHTML = `✅ ${message}`;
            errorSpan.style.display = 'block';
            errorSpan.style.color = '#28a745'; // Green color for success
        }
    }

    function showError(fieldName, message) {
        const errorSpan = document.getElementById(fieldName + '-error');
        const field = document.getElementById(fieldName) || document.querySelector(`[name="${fieldName}"]`);

        if (errorSpan) {
            errorSpan.textContent = message;
            errorSpan.style.display = 'block';
            errorSpan.style.color = '#e74c3c'; // Red color for errors
        }

        if (field) {
            field.classList.add('error');
        }
    }

    function clearError(field) {
        const errorSpan = document.getElementById(field.name + '-error') ||
            document.getElementById(field.id + '-error');

        if (errorSpan) {
            errorSpan.style.display = 'none';
            errorSpan.style.color = '#e74c3c'; // Reset to default error color
        }

        if (field) {
            field.classList.remove('error');
        }
    }

    function clearSuccess(fieldName) {
        const errorSpan = document.getElementById(fieldName + '-error');
        if (errorSpan && errorSpan.style.color === 'rgb(40, 167, 69)') { // green color
            errorSpan.style.display = 'none';
            errorSpan.style.color = '#e74c3c'; // reset to red
        }
    }

    // Update the validateField function - replace the email case with this:
    function validateField(field) {
        const value = field.value.trim();
        const name = field.name;

        // Clear previous errors
        clearError(field);

        // Check if required field is empty
        if (field.hasAttribute('required') && !value) {
            showError(name, 'This field is required');
            return false;
        }

        // Specific validations
        switch (name) {
            case 'username':
                if (value && (value.length < 3 || value.length > 20)) {
                    showError(name, 'Username must be between 3-20 characters');
                    return false;
                }
                if (value && !/^[a-zA-Z0-9_]+$/.test(value)) {
                    showError(name, 'Username can only contain letters, numbers, and underscores');
                    return false;
                }
                break;

            case 'fullname':
                if (value && !/^[a-zA-Z\s]+$/.test(value)) {
                    showError(name, 'Name can only contain letters and spaces');
                    return false;
                }
                break;

            case 'email':
                // First check if it's a valid email format
                if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                    showError(name, 'Please enter a valid email address');
                    return false;
                }

                // Then check if it's from allowed domains
                if (value && !isValidEmailDomain(value)) {
                    showError(name, 'Only Gmail, Outlook, and iCloud email addresses are allowed');
                    return false;
                }
                break;

            case 'phone':
                if (value && !/^[0-9]{10,15}$/.test(value)) {
                    showError(name, 'Phone number must be 10-15 digits');
                    return false;
                }
                break;

            case 'password':
                if (value && value.length < 8) {
                    showError(name, 'Password must be at least 8 characters long');
                    return false;
                }
                if (value && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/.test(value)) {
                    showError(name, 'Password must contain uppercase, lowercase, number, and special character');
                    return false;
                }
                break;
        }

        return true;
    }

    // Add this new function after the validateField function
    function isValidEmailDomain(email) {
        // Convert email to lowercase for case-insensitive comparison
        const lowercaseEmail = email.toLowerCase();

        // List of allowed domains
        const allowedDomains = [
            // Gmail domains
            '@gmail.com',
            '@googlemail.com',

            // Outlook/Microsoft domains
            '@outlook.com',
            '@hotmail.com',
            '@live.com',
            '@msn.com',

            // iCloud/Apple domains
            '@icloud.com',
            '@me.com',
            '@mac.com'
        ];

        // Check if email ends with any of the allowed domains
        return allowedDomains.some(domain => lowercaseEmail.endsWith(domain));
    }

    // Real-time email checking
    const emailInput = document.getElementById('email');
    let emailTimeout;

    if (emailInput) {
        emailInput.addEventListener('input', function () {
            const email = this.value.trim();

            // Clear previous timeout
            if (emailTimeout) {
                clearTimeout(emailTimeout);
            }

            // Clear previous feedback
            clearError(this);
            clearSuccess('email');

            if (email.length > 0) {
                // Debounce the validation
                emailTimeout = setTimeout(() => {
                    validateEmailDomain(email, this);
                }, 300);
            }
        });
    }

    // Function to validate email domain in real-time
    function validateEmailDomain(email, field) {
        // First check basic email format
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showError('email', 'Please enter a valid email address');
            return false;
        }

        // Then check domain
        if (!isValidEmailDomain(email)) {
            showError('email', 'Only Gmail, Outlook, and iCloud email addresses are allowed');
            showEmailDomainHelp();
            return false;
        }

        // If valid, show success
        showSuccess('email', 'Valid email domain!');
        return true;
    }

    // Function to show helpful domain suggestions
    function showEmailDomainHelp() {
        const errorSpan = document.getElementById('email-error');
        if (errorSpan) {
            const helpText = `
            <div class="email-help">
                <p><strong>Allowed email providers:</strong></p>
                <ul>
                    <li>📧 Gmail: @gmail.com</li>
                    <li>📧 Outlook: @outlook.com, @hotmail.com, @live.com</li>
                    <li>📧 iCloud: @icloud.com, @me.com</li>
                </ul>
            </div>
        `;
            errorSpan.innerHTML = errorSpan.innerHTML + helpText;
        }
    }
});