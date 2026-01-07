document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('registrationForm');
    const inputs = form.querySelectorAll('input, select');

    // Real-time validation for all inputs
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

    // Real-time username availability checking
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

    // Real-time email domain validation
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

    // Form submission with AJAX
    if (form) {
        form.addEventListener('submit', function (e) {
            e.preventDefault();

            if (validateForm()) {
                submitFormAjax();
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
                    showEmailDomainHelp(name);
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
            showEmailDomainHelp('email');
            return false;
        }

        // If valid, show success
        showSuccess('email', 'Valid email domain!');
        return true;
    }

    // Function to check if email domain is allowed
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

    // Function to show helpful domain suggestions
    function showEmailDomainHelp(fieldName) {
        const errorSpan = document.getElementById(fieldName + '-error');
        if (errorSpan) {
            const helpText = `
            <div class="email-help" style="margin-top: 8px; padding: 10px; background: #fff3cd; border-radius: 4px; border: 1px solid #ffeaa7;">
                <p style="margin: 0 0 8px 0; font-weight: 600; color: #856404;">Allowed email providers:</p>
                <div style="font-size: 12px; color: #6c757d;">
                    <div>📧 Gmail: @gmail.com</div>
                    <div>📧 Outlook: @outlook.com, @hotmail.com, @live.com</div>
                    <div>📧 iCloud: @icloud.com, @me.com</div>
                </div>
            </div>
        `;
            errorSpan.innerHTML = errorSpan.innerHTML + helpText;
        }
    }

    // AJAX form submission
    async function submitFormAjax() {
        const submitButton = form.querySelector('button[type="submit"]');
        const originalText = submitButton.textContent;

        // Show loading state
        submitButton.textContent = 'Creating Account...';
        submitButton.disabled = true;

        // Clear previous messages
        const existingMessage = document.querySelector('.message');
        if (existingMessage) {
            existingMessage.remove();
        }

        try {
            const formData = new FormData(form);

            const response = await fetch('/create-account', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(Object.fromEntries(formData))
            });

            const data = await response.json();

            if (data.success) {
                // Show success message
                const messageDiv = document.createElement('div');
                messageDiv.className = 'message';
                messageDiv.innerHTML = `
                    <div style="color: #10b981; background: #ecfdf5; padding: 15px; border-radius: 8px; margin: 15px 0; text-align: center; border: 1px solid #10b981;">
                        <p style="margin: 0; font-weight: 600;">✅ ${data.message}</p>
                        <p style="margin: 5px 0 0 0; font-size: 14px;">Redirecting to home page...</p>
                    </div>
                `;
                form.parentNode.insertBefore(messageDiv, form);

                // Redirect to home page after short delay
                setTimeout(() => {
                    window.location.href = data.redirect || '/';
                }, 1500);

            } else {
                // Show error message
                const messageDiv = document.createElement('div');
                messageDiv.className = 'message';
                messageDiv.innerHTML = `
                    <div style="color: #dc2626; background: #fef2f2; padding: 15px; border-radius: 8px; margin: 15px 0; border: 1px solid #dc2626;">
                        <p style="margin: 0;">❌ ${data.error}</p>
                    </div>
                `;
                form.parentNode.insertBefore(messageDiv, form);

                // Reset button state
                submitButton.textContent = originalText;
                submitButton.disabled = false;

                // Focus on relevant field if specified
                if (data.field) {
                    const field = form.querySelector(`input[name="${data.field}"]`);
                    if (field) {
                        field.focus();
                        field.select();
                    }
                }
            }

        } catch (error) {
            console.error('Registration error:', error);

            // Show generic error
            const messageDiv = document.createElement('div');
            messageDiv.className = 'message';
            messageDiv.innerHTML = `
                <div style="color: #dc2626; background: #fef2f2; padding: 15px; border-radius: 8px; margin: 15px 0; border: 1px solid #dc2626;">
                    <p style="margin: 0;">❌ Network error. Please check your connection and try again.</p>
                </div>
            `;
            form.parentNode.insertBefore(messageDiv, form);

            // Reset button state
            submitButton.textContent = originalText;
            submitButton.disabled = false;
        }
    }

    // Helper functions for displaying feedback under input fields
    function showLoading(fieldName, message) {
        const errorSpan = document.getElementById(fieldName + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        if (errorSpan) {
            errorSpan.innerHTML = `<span class="loading-text" style="color: #17a2b8; font-size: 12px; display: block; margin-top: 4px;">⏳ ${message}</span>`;
            errorSpan.style.display = 'block';

            // Hide password requirements if this is the password field
            if (fieldName === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '0';
                passwordRequirements.style.visibility = 'hidden';
            }
        }
    }

    function clearLoading(fieldName) {
        const errorSpan = document.getElementById(fieldName + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        if (errorSpan) {
            errorSpan.innerHTML = '';
            errorSpan.style.display = 'none';

            // Show password requirements again if this is the password field and no other errors
            if (fieldName === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '1';
                passwordRequirements.style.visibility = 'visible';
            }
        }
    }

    function showSuccess(fieldName, message) {
        const errorSpan = document.getElementById(fieldName + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        if (errorSpan) {
            errorSpan.innerHTML = `<span style="color: #28a745; font-size: 12px; display: block; margin-top: 4px;">✅ ${message}</span>`;
            errorSpan.style.display = 'block';

            // Hide password requirements if this is the password field
            if (fieldName === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '0';
                passwordRequirements.style.visibility = 'hidden';
            }
        }
    }

    function showError(fieldName, message) {
        const errorSpan = document.getElementById(fieldName + '-error');
        const field = document.getElementById(fieldName) || document.querySelector(`[name="${fieldName}"]`);
        const passwordRequirements = document.querySelector('.password-requirements');

        if (errorSpan) {
            errorSpan.innerHTML = `<span style="color: #e74c3c; font-size: 12px; display: block; margin-top: 4px;">${message}</span>`;
            errorSpan.style.display = 'block';

            // Hide password requirements if this is the password field
            if (fieldName === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '0';
                passwordRequirements.style.visibility = 'hidden';
            }
        }

        if (field) {
            field.classList.add('error');
        }
    }

    function clearError(field) {
        const errorSpan = document.getElementById(field.name + '-error') ||
            document.getElementById(field.id + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        if (errorSpan) {
            errorSpan.style.display = 'none';
            errorSpan.innerHTML = '';

            // Show password requirements again if this is the password field and no errors
            if (field.name === 'password' && passwordRequirements) {
                passwordRequirements.style.opacity = '1';
                passwordRequirements.style.visibility = 'visible';
            }
        }

        if (field) {
            field.classList.remove('error');
        }
    }

    function clearSuccess(fieldName) {
        const errorSpan = document.getElementById(fieldName + '-error');
        const passwordRequirements = document.querySelector('.password-requirements');

        if (errorSpan) {
            // Only clear if it's currently showing a success message (green color)
            const currentContent = errorSpan.innerHTML;
            if (currentContent.includes('#28a745') || currentContent.includes('✅')) {
                errorSpan.style.display = 'none';
                errorSpan.innerHTML = '';

                // Show password requirements again if this is the password field
                if (fieldName === 'password' && passwordRequirements) {
                    passwordRequirements.style.opacity = '1';
                    passwordRequirements.style.visibility = 'visible';
                }
            }
        }
    }

    // Password confirmation validation
    const passwordInput = document.querySelector('input[name="password"]');
    if (confirmPasswordField && passwordInput) {
        confirmPasswordField.addEventListener('input', function () {
            if (this.value && passwordInput.value) {
                if (this.value === passwordInput.value) {
                    this.style.borderColor = '#10b981';
                    clearError(this);
                    showSuccess('confirmPassword', 'Passwords match!');
                } else {
                    this.style.borderColor = '#dc2626';
                    showError('confirmPassword', 'Passwords do not match');
                }
            } else {
                this.style.borderColor = '#e9ecef';
                clearError(this);
            }
        });

        // Also clear password field errors when user starts typing
        passwordInput.addEventListener('input', function () {
            // Clear any existing error for password field to show requirements again
            const hasError = document.getElementById('password-error').innerHTML.trim() !== '';
            if (!hasError) {
                clearError(this);
            }
        });
    }
});

console.log('✅ Create Account JavaScript loaded successfully');