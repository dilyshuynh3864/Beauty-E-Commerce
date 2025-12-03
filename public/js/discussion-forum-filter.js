const filterToggle = document.getElementById('filterToggle');
const filterDropdown = document.getElementById('filterDropdown');
const applyFilterBtn = document.getElementById('applyFilter');
const clearFilterBtn = document.getElementById('clearFilter');

if (filterToggle && filterDropdown) {
  // Toggle filter dropdown
  filterToggle.addEventListener('click', function (e) {
    e.stopPropagation();
    filterDropdown.classList.toggle('active');
    filterToggle.classList.toggle('active');
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.filter-section')) {
      filterDropdown.classList.remove('active');
      filterToggle.classList.remove('active');
    }
  });
}

// Apply filter functionality
if (applyFilterBtn) {
  applyFilterBtn.addEventListener('click', function () {
    const selectedFilter = document.querySelector('input[name="dateFilter"]:checked');
    if (selectedFilter) {
      applyDateFilter(selectedFilter.value);
      showFilterFeedback('Filter applied successfully!');
    }
    if (filterDropdown && filterToggle) {
      filterDropdown.classList.remove('active');
      filterToggle.classList.remove('active');
    }
  });
}

// Clear filter functionality
if (clearFilterBtn) {
  clearFilterBtn.addEventListener('click', function () {
    const recentFilter = document.querySelector('input[name="dateFilter"][value="recent"]');
    if (recentFilter) {
      recentFilter.checked = true;
      applyDateFilter('recent');
      showFilterFeedback('Filters cleared!');
    }
    if (filterDropdown && filterToggle) {
      filterDropdown.classList.remove('active');
      filterToggle.classList.remove('active');
    }
  });
}