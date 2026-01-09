// User Management Panel JavaScript
// Global variables
let currentUsers = [];

// Initialize user management panel
document.addEventListener('DOMContentLoaded', function () {
    console.log('👥 User Management panel initialized');
    loadUserData();
    initializeColumnFilters();
    
    // Initialize pagination on page load
    setTimeout(() => {
        updatePagination();
    }, 100);
});

// Initialize column filters
function initializeColumnFilters() {
    const filters = document.querySelectorAll('.column-filter');
    
    filters.forEach(filter => {
        filter.addEventListener('input', filterAndPaginate);
        filter.addEventListener('change', filterAndPaginate);
    });
    
    // Initialize pagination
    initializePagination();
}

// Pagination variables
let currentPage = 1;
const rowsPerPage = 10;

// Initialize pagination controls
function initializePagination() {
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');
    const paginationContainer = document.getElementById('clientPagination');
    
    console.log('Initializing pagination...', { prevBtn, nextBtn, paginationContainer });
    
    if (prevBtn && nextBtn && paginationContainer) {
        prevBtn.addEventListener('click', () => {
            console.log('Previous clicked, current page:', currentPage);
            if (currentPage > 1) {
                currentPage--;
                updatePagination();
            }
        });
        
        nextBtn.addEventListener('click', () => {
            const visibleRows = getVisibleRows();
            const totalPages = Math.ceil(visibleRows.length / rowsPerPage);
            console.log('Next clicked, current page:', currentPage, 'total pages:', totalPages, 'visible rows:', visibleRows.length);
            if (currentPage < totalPages) {
                currentPage++;
                updatePagination();
            }
        });
    } else {
        console.error('Pagination elements not found!');
    }
}

// Get all visible (not filtered out) rows
function getVisibleRows() {
    const table = document.querySelector('.admin-table tbody');
    const rows = Array.from(table.querySelectorAll('tr'));
    return rows.filter(row => !row.hasAttribute('data-filtered'));
}

// Update pagination display
function updatePagination() {
    const visibleRows = getVisibleRows();
    const totalPages = Math.ceil(visibleRows.length / rowsPerPage);
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    
    console.log('Updating pagination:', { currentPage, totalPages, visibleRowsCount: visibleRows.length, startIndex, endIndex });
    
    // Show/hide all rows based on pagination
    const table = document.querySelector('.admin-table tbody');
    const allRows = Array.from(table.querySelectorAll('tr'));
    
    allRows.forEach((row, index) => {
        // Skip filtered rows
        if (row.hasAttribute('data-filtered')) {
            row.style.display = 'none';
            return;
        }
        
        // Find position in visible rows
        const visibleIndex = visibleRows.indexOf(row);
        if (visibleIndex >= startIndex && visibleIndex < endIndex) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
    
    // Update pagination controls
    const prevBtn = document.getElementById('prevPage');
    const nextBtn = document.getElementById('nextPage');
    const pageInfo = document.getElementById('pageInfo');
    
    if (prevBtn) prevBtn.disabled = currentPage === 1;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages || totalPages === 0;
    if (pageInfo) pageInfo.textContent = `Page ${currentPage} of ${totalPages || 1}`;
    
    console.log('Pagination buttons state:', { prevDisabled: prevBtn?.disabled, nextDisabled: nextBtn?.disabled });
}

// Filter and paginate
function filterAndPaginate() {
    filterTable();
    currentPage = 1; // Reset to first page after filter
    updatePagination();
}

// Filter table based on column inputs
function filterTable() {
    const filters = document.querySelectorAll('.column-filter');
    const table = document.querySelector('.admin-table tbody');
    const rows = Array.from(table.querySelectorAll('tr'));
    
    // Check for sorting options (priority order)
    const userIdSort = document.getElementById('userId-sort');
    const usernameSort = document.getElementById('username-sort');
    const joinedSort = document.getElementById('joined-sort');
    const lastLoginSort = document.getElementById('lastlogin-sort');
    
    // Determine which sort to apply
    let sortApplied = false;
    
    if (userIdSort && userIdSort.value) {
        sortByUserId(rows, userIdSort.value);
        sortApplied = true;
        // Reset other sorts
        if (usernameSort) usernameSort.value = '';
        if (joinedSort) joinedSort.value = '';
        if (lastLoginSort) lastLoginSort.value = '';
    } else if (usernameSort && usernameSort.value) {
        sortByUsername(rows, usernameSort.value);
        sortApplied = true;
        // Reset other sorts
        if (userIdSort) userIdSort.value = '';
        if (joinedSort) joinedSort.value = '';
        if (lastLoginSort) lastLoginSort.value = '';
    } else if (joinedSort && joinedSort.value) {
        sortByDate(rows, joinedSort.value, 5); // Column 5 is Joined
        sortApplied = true;
        // Reset other sorts
        if (userIdSort) userIdSort.value = '';
        if (usernameSort) usernameSort.value = '';
        if (lastLoginSort) lastLoginSort.value = '';
    } else if (lastLoginSort && lastLoginSort.value) {
        sortByDate(rows, lastLoginSort.value, 6); // Column 6 is Last Login
        sortApplied = true;
        // Reset other sorts
        if (userIdSort) userIdSort.value = '';
        if (usernameSort) usernameSort.value = '';
        if (joinedSort) joinedSort.value = '';
    }
    
    // Get filter values (excluding sort columns)
    const filterValues = Array.from(filters).map(filter => {
        return {
            column: parseInt(filter.getAttribute('data-column')),
            value: filter.value.toLowerCase().trim(),
            isSort: filter.id === 'userId-sort' || filter.id === 'username-sort' || 
                    filter.id === 'joined-sort' || filter.id === 'lastlogin-sort'
        };
    });
    
    // Filter each row (make visible based on filter criteria)
    rows.forEach(row => {
        let showRow = true;
        
        filterValues.forEach(filter => {
            if (filter.isSort || filter.value === '') return; // Skip sort dropdown and empty filters
            
            const cell = row.cells[filter.column];
            if (!cell) return;
            
            let cellText = cell.textContent.toLowerCase().trim();
            
            // For badge elements, get text from the badge
            const badge = cell.querySelector('.badge');
            if (badge) {
                cellText = badge.textContent.toLowerCase().trim();
            }
            
            // Check if cell text includes filter value
            if (!cellText.includes(filter.value)) {
                showRow = false;
            }
        });
        
        // Mark row for filtering (pagination will handle final display)
        if (showRow) {
            row.removeAttribute('data-filtered');
        } else {
            row.setAttribute('data-filtered', 'true');
            row.style.display = 'none';
        }
    });
}

// Sort table by User ID
function sortByUserId(rows, order) {
    const table = document.querySelector('.admin-table tbody');
    
    // Sort rows by numeric User ID
    rows.sort((a, b) => {
        const aId = a.cells[0].textContent.trim();
        const bId = b.cells[0].textContent.trim();
        
        // Extract numeric part (e.g., U2000 -> 2000)
        const aNum = parseInt(aId.replace(/[^0-9]/g, ''));
        const bNum = parseInt(bId.replace(/[^0-9]/g, ''));
        
        if (order === 'asc') {
            return aNum - bNum;
        } else {
            return bNum - aNum;
        }
    });
    
    // Re-append rows in sorted order
    rows.forEach(row => table.appendChild(row));
}

// Sort table by Username
function sortByUsername(rows, order) {
    const table = document.querySelector('.admin-table tbody');
    
    // Sort rows alphabetically by username
    rows.sort((a, b) => {
        const aUsername = a.cells[1].textContent.trim().toLowerCase();
        const bUsername = b.cells[1].textContent.trim().toLowerCase();
        
        if (order === 'asc') {
            return aUsername.localeCompare(bUsername);
        } else {
            return bUsername.localeCompare(aUsername);
        }
    });
    
    // Re-append rows in sorted order
    rows.forEach(row => table.appendChild(row));
}

// Sort table by Date (Joined or Last Login)
function sortByDate(rows, order, columnIndex) {
    const table = document.querySelector('.admin-table tbody');
    
    // Sort rows by date
    rows.sort((a, b) => {
        const aDateStr = a.cells[columnIndex].textContent.trim();
        const bDateStr = b.cells[columnIndex].textContent.trim();
        
        // Parse dates (format: M/D/YYYY)
        const aDate = new Date(aDateStr);
        const bDate = new Date(bDateStr);
        
        if (order === 'asc') {
            return aDate - bDate; 
        } else {
            return bDate - aDate; 
        }
    });
    
    // Re-append rows in sorted order
    rows.forEach(row => table.appendChild(row));
}

// Derive membership tier from activity
function getMembershipTier(loginCount) {
  if (typeof loginCount !== 'number') return 'Silver';
  if (loginCount >= 50) return 'Platinum';
  if (loginCount >= 10) return 'Gold';
  return 'Silver';
}

// Load user data from API
async function loadUserData() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const searchParams = {
            search: urlParams.get('search') || '',
            role: urlParams.get('role') || 'all',
            status: urlParams.get('status') || 'all',
            page: urlParams.get('page') || '1'
        };

        const response = await fetch(`/api/admin/users/search?${new URLSearchParams(searchParams)}`);
        const data = await response.json();

        if (data.success) {
            currentUsers = data.users;
            console.log(`📊 Loaded ${currentUsers.length} users for management`);
        }
    } catch (error) {
        console.error('❌ Error loading user data:', error);
        showNotification('Error loading user data', 'error');
    }
}

// View user details in modal
async function viewUserDetails(userId) {
    try {
        console.log(`👁️ Viewing details for user: ${userId}`);

        const response = await fetch(`/api/admin/users/${userId}`);
        const data = await response.json();

        if (data.success) {
            const user = data.user;

            const membership = getMembershipTier(user.loginCount);
            const modalContent = `
        <h2>👤 User Details</h2>
        <div class="user-detail-grid">
          <div class="user-detail-section">
            <h3>Basic Information</h3>
            <p><strong>User ID:</strong> <code>${user.userId}</code></p>
            <p><strong>Username:</strong> ${user.username}</p>
            <p><strong>Email:</strong> ${user.email}</p>
            <p><strong>Membership:</strong> <span class="role-badge role-${membership.toLowerCase()}">${membership}</span></p>
            <p><strong>Status:</strong> <span class="status-${user.status}">${user.status.charAt(0).toUpperCase() + user.status.slice(1)}</span></p>
          </div>
          
          <div class="user-detail-section">
            <h3>Account Activity</h3>
            <p><strong>Account Created:</strong> ${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}</p>
            <p><strong>Last Login:</strong> ${user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}</p>
            <p><strong>Login Count:</strong> ${user.loginCount}</p>
            <p><strong>Total Posts:</strong> ${user.postCount}</p>
          </div>
          
          ${user.recentPosts && user.recentPosts.length > 0 ? `
          <div class="user-detail-section">
            <h3>Recent Posts</h3>
            <ul class="recent-posts-list">
              ${user.recentPosts.map(post => `
                <li>
                  <a href="/discussion-page/${post.post_id}" target="_blank">
                    ${post.title}
                  </a>
                  <small>(${new Date(post.created_date).toLocaleDateString()})</small>
                </li>
              `).join('')}
            </ul>
          </div>
          ` : ''}
          
          ${user.permissions && user.permissions.length > 0 ? `
          <div class="user-detail-section">
            <h3>Permissions</h3>
            <div class="permissions-list">
              ${user.permissions.map(permission => `
                <span class="permission-badge">${permission}</span>
              `).join('')}
            </div>
          </div>
          ` : ''}
        </div>
        
        <div class="modal-actions">
          <button class="action-btn ban-btn" onclick="updateUserStatus('${user.userId}', '${user.status === 'active' ? 'banned' : 'active'}')">
            ${user.status === 'active' ? '🚫 Ban User' : '✅ Unban User'}
          </button>
          <button class="action-btn delete-btn" onclick="deleteUser('${user.userId}', '${user.username}')">
            🗑️ Delete User
          </button>
          <button class="action-btn" onclick="closeUserModal()">Close</button>
        </div>
        
        <style>
          .user-detail-grid {
            display: grid;
            grid-template-columns: 1fr;
            gap: 1.5rem;
            margin: 1rem 0;
          }
          
          .user-detail-section {
            background: #f8f9fa;
            padding: 1rem;
            border-radius: 8px;
          }
          
          .user-detail-section h3 {
            margin: 0 0 1rem 0;
            color: #d49a9a;
            border-bottom: 1px solid #e0e0e0;
            padding-bottom: 0.5rem;
          }
          
          .recent-posts-list {
            list-style: none;
            padding: 0;
          }
          
          .recent-posts-list li {
            margin: 0.5rem 0;
            padding: 0.5rem;
            background: white;
            border-radius: 4px;
          }
          
          .recent-posts-list a {
            color: #2563eb;
            text-decoration: none;
            font-weight: 500;
          }
          
          .recent-posts-list small {
            color: #666;
            display: block;
            margin-top: 0.25rem;
          }
          
          .permissions-list {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
          }
          
          .permission-badge {
            background: #2563eb;
            color: white;
            padding: 0.25rem 0.5rem;
            border-radius: 12px;
            font-size: 0.75rem;
          }
          
          .modal-actions {
            margin-top: 2rem;
            text-align: right;
            border-top: 1px solid #e0e0e0;
            padding-top: 1rem;
          }
          
          .modal-actions .action-btn {
            margin-left: 0.5rem;
          }
        </style>
      `;

            document.getElementById('userModalContent').innerHTML = modalContent;
            document.getElementById('userModal').style.display = 'block';
        } else {
            showNotification('Failed to load user details', 'error');
        }
    } catch (error) {
        console.error('❌ Error fetching user details:', error);
        showNotification('Error fetching user details', 'error');
    }
}

// Close user modal
function closeUserModal() {
    document.getElementById('userModal').style.display = 'none';
}

// Update user status (ban, unban, suspend)
async function updateUserStatus(userId, newStatus) {
    try {
        const reason = prompt(`Please provide a reason for ${newStatus}ing this user:`);
        if (reason === null) return; // User cancelled

        console.log(`🔄 Updating user ${userId} status to: ${newStatus}`);

        const response = await fetch(`/api/admin/users/${userId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                status: newStatus,
                reason: reason || 'No reason provided'
            })
        });

        const data = await response.json();

        if (data.success) {
            showNotification(`User status updated to ${newStatus}`, 'success');

            // Update the UI
            const userRow = document.querySelector(`tr[data-user-id="${userId}"]`);
            if (userRow) {
                const statusCell = userRow.querySelector('td:nth-child(5)');
                statusCell.innerHTML = `<span class="status-${newStatus}">${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}</span>`;

                // Update actions
                updateUserActions(userRow, userId, newStatus);
            }

            // Close modal if open
            closeUserModal();

            // Refresh page after a short delay
            setTimeout(() => {
                window.location.reload();
            }, 1500);
        } else {
            showNotification(data.error || 'Failed to update user status', 'error');
        }
    } catch (error) {
        console.error('❌ Error updating user status:', error);
        showNotification('Error updating user status', 'error');
    }
}

// Delete user permanently
async function deleteUser(userId, username) {
    try {
        const confirmText = `Are you sure you want to PERMANENTLY DELETE user "${username}" (${userId})?\n\nThis action cannot be undone and will also delete all their posts and comments.\n\nType "DELETE" to confirm:`;
        const confirmation = prompt(confirmText);

        if (confirmation !== 'DELETE') {
            showNotification('User deletion cancelled', 'info');
            return;
        }

        console.log(`🗑️ Deleting user: ${userId} (${username})`);

        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                confirm: 'DELETE'
            })
        });

        const data = await response.json();

        if (data.success) {
            showNotification(`User ${username} has been permanently deleted`, 'success');

            // Remove from UI
            const userRow = document.querySelector(`tr[data-user-id="${userId}"]`);
            if (userRow) {
                userRow.remove();
            }

            // Close modal if open
            closeUserModal();

            // Refresh page after a short delay
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } else {
            showNotification(data.error || 'Failed to delete user', 'error');
        }
    } catch (error) {
        console.error('❌ Error deleting user:', error);
        showNotification('Error deleting user', 'error');
    }
}

// Update user action buttons based on status
function updateUserActions(userRow, userId, status) {
    const actionsCell = userRow.querySelector('.actions-cell');
    let actionButtons = `
    <button class="action-btn view-btn" onclick="viewUserDetails('${userId}')" title="View Details">
      👁️ View
    </button>
  `;

    if (status === 'active') {
        actionButtons += `
      <button class="action-btn ban-btn" onclick="updateUserStatus('${userId}', 'banned')" title="Ban User">
        🚫 Ban
      </button>
    `;
    } else if (status === 'banned') {
        actionButtons += `
      <button class="action-btn activate-btn" onclick="updateUserStatus('${userId}', 'active')" title="Unban User">
        ✅ Unban
      </button>
    `;
    }

    actionButtons += `
    <button class="action-btn delete-btn" onclick="deleteUser('${userId}', 'user')" title="Delete User">
      🗑️ Delete
    </button>
  `;

    actionsCell.innerHTML = actionButtons;
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
    <span>${message}</span>
    <button onclick="this.parentElement.remove()">&times;</button>
  `;

    // Add to page
    document.body.appendChild(notification);

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Close modal when clicking outside
window.onclick = function (event) {
    const modal = document.getElementById('userModal');
    if (event.target === modal) {
        closeUserModal();
    }
}

console.log('👥 User Management JavaScript loaded successfully');
