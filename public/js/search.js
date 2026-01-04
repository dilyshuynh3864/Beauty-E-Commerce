window.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('globalSearchInput');
  const resultsBox = document.getElementById('searchResults');
  if (!input || !resultsBox) return;

  let allProducts = null;
  let fetchInProgress = null;

  async function fetchProductsOnce() {
    if (allProducts) return allProducts;
    if (fetchInProgress) return fetchInProgress;
    fetchInProgress = fetch('/api/products?offset=0&limit=1000')
      .then(res => {
        if (!res.ok) return [];
        return res.json();
      })
      .then(data => data.products || [])
      .catch(err => {
        console.error('Failed to fetch products for search', err);
        return [];
      });
    allProducts = await fetchInProgress;
    fetchInProgress = null;
    return allProducts;
  }

  function clearResults() {
    resultsBox.innerHTML = '';
    resultsBox.style.display = 'none';
  }

  function renderResults(items, q) {
    resultsBox.innerHTML = '';
    if (!items || items.length === 0) {
      const el = document.createElement('div');
      el.className = 'search-no-results';
      el.textContent = `No products found for "${q}"`;
      resultsBox.appendChild(el);
      resultsBox.style.display = 'block';
      return;
    }

    const list = document.createElement('ul');
    list.className = 'search-list';
    const max = Math.min(items.length, 10);
    for (let i = 0; i < max; i++) {
      const p = items[i];
      const li = document.createElement('li');
      li.className = 'search-item';
      // Highlight matched text in product name
      const name = p.name || '';
      const regex = new RegExp(`(${q})`, 'gi');
      const highlightedName = name.replace(regex, '<mark>$1</mark>');
      li.innerHTML = `
        <img src="${(p.imageUrls && p.imageUrls[0]) || '/images/placeholder.png'}" alt="${name}" class="search-thumb" />
        <div class="search-meta"><strong>${highlightedName}</strong><div class="search-sub">${p.productId}</div></div>
      `;
      li.addEventListener('click', () => {
        window.location.href = `/review?id=${encodeURIComponent(p.productId)}`;
      });
      list.appendChild(li);
    }
    resultsBox.appendChild(list);
    resultsBox.style.display = 'block';
  }

  let lastQuery = '';
  let debounceTimer = null;
  input.addEventListener('input', (e) => {
    const q = (e.target.value || '').trim().toLowerCase();
    lastQuery = q;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      if (!q || q.length < 2) return clearResults();
      const products = await fetchProductsOnce();
      // match products by name containing the query
      const matched = products.filter(p => {
        const name = (p.name || '').toLowerCase();
        return name.includes(q);
      });
      renderResults(matched, q);
    }, 180);
  });

  // Hide results when clicking outside
  document.addEventListener('click', (ev) => {
    if (!resultsBox.contains(ev.target) && ev.target !== input) {
      clearResults();
    }
  });

  // Basic keyboard nav: Esc to close
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') clearResults();
  });
});
