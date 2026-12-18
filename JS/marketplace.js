// JavaScript for the public marketplace page.

function renderMarketPageListings(listings) {
    let grid = document.getElementById('listingsGrid');
    let emptyState = document.getElementById('emptyState');
    if (!grid) return;

    grid.innerHTML = '';

    listings.forEach((listing) => {
        let cardColumn = document.createElement('div');
        cardColumn.className = 'col-lg-4 col-md-6';
        let stockText = listing.status === 'sold out' ? 'Sold out' :
            listing.status === 'low stock' ? 'Low stock' : 'In stock';
        cardColumn.innerHTML = `
            <div class="listing_card" data-listing-id="${escapeHTML(listing.id)}">
                <div class="listing_img">
                    <span class="listing_badge">${stockText}</span>
                    <i class="${escapeHTML(listing.icon || 'bi bi-basket2-fill')}"></i>
                </div>
                <div class="listing_body">
                    <h6>${escapeHTML(listing.name)}</h6>
                    <small><i class="bi bi-geo-alt"></i> ${escapeHTML(listing.farmerName)} · ${escapeHTML(listing.location)}</small>
                    <p class="listing_price" style="margin-top: 8px; margin-bottom: 10px;">${escapeHTML(formatListingPrice(listing))}</p>
                    <button class="btn btn-outline-success btn-sm w-100" type="button" data-action="contact-farmer">Contact farmer</button>
                </div>
            </div>`;
        grid.appendChild(cardColumn);
    });

    if (emptyState) emptyState.style.display = listings.length ? 'none' : 'block';
    let resultsCount = document.querySelector('.mkt_results_count');

    if (resultsCount) {
        resultsCount.textContent = `Showing ${listings.length} ${listings.length === 1 ? 'listing' : 'listings'}`;
    }
    }

function setupMarketplacePage() {
    let grid = document.getElementById('listingsGrid');
    if (!grid || !document.getElementById('inStockOnly')) return;

    let allListings = getMarketListings();
    let searchInput = document.querySelector('input[placeholder*="Search"]');
    let locationInput = document.querySelector('input[placeholder*="City"]');
    let selects = document.querySelectorAll('select');
    let categorySelect = selects.length ? selects[0] : null;
    let sortSelect = selects.length > 1 ? selects[1] : null;
    let stockCheckbox = document.getElementById('inStockOnly');
    let priceRange = document.querySelector('input[type="range"]');
    let filterButton = Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Apply filters');
    let resetButton = Array.from(document.querySelectorAll('button')).find((button) => button.textContent.trim() === 'Reset');
    let searchButton = Array.from(document.querySelectorAll('button')).find((button) => button.classList.contains('btn-success') && !button.textContent.trim());
    let pageLinks = document.querySelectorAll('.page-link');
    let currentPage = 1;
    let pageSize = 6;

    function applyFilters(resetPage = true) {
        if (resetPage) currentPage = 1;
        let search = searchInput ? searchInput.value.trim().toLowerCase() : '';
        let location = locationInput ? locationInput.value.trim().toLowerCase() : '';
        let category = categorySelect ? categorySelect.value.toLowerCase() : '';
        let maximumPrice = priceRange ? Number(priceRange.value) : 100;
        if (category === 'all types') category = '';
        if (category === 'eggs & poultry') category = 'eggs-poultry';
        let results = allListings.filter((listing) => {
            let matchesSearch = String(listing.name || '').toLowerCase().includes(search) || String(listing.farmerName || '').toLowerCase().includes(search);

            let matchesLocation = !location || String(listing.location || '').toLowerCase().includes(location);
            let matchesCategory = !category || category === 'all' || listing.category === category;
            let matchesStock = !stockCheckbox || !stockCheckbox.checked ||
                (Number(listing.quantity) > 0 || listing.status !== 'sold out');
            let matchesPrice = Number(listing.price) <= maximumPrice;

            return matchesSearch && matchesLocation && matchesCategory && matchesStock && matchesPrice;
        });

        if (sortSelect) {
            if (sortSelect.value.includes('low')) {
                results.sort((a, b) => Number(a.price) - Number(b.price));
            }
            else if (sortSelect.value.includes('high')) {
                results.sort((a, b) => Number(b.price) - Number(a.price));
            }
            else if (sortSelect.value.includes('Nearest')) {
                results.sort((a, b) => {
                    let distanceA = Number((a.location.match(/[0-9]+/) || [999999])[0]);
                    let distanceB = Number((b.location.match(/[0-9]+/) || [999999])[0]);
                    return distanceA - distanceB;
                });
            }
        }
        results.sort((a, b) => {
            let aRegistered = Boolean(String(a.ownerEmail || '').trim());
            let bRegistered = Boolean(String(b.ownerEmail || '').trim());

            return Number(bRegistered) - Number(aRegistered);
        });

        let totalPages = Math.max(1, Math.ceil(results.length / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;
        let startIndex = (currentPage - 1) * pageSize;
        renderMarketPageListings(results.slice(startIndex, startIndex + pageSize));

        pageLinks.forEach((link) => {
            let pageNumber = Number(link.textContent.trim());
            let parent = link.parentElement;
            if (parent) {
                parent.classList.remove('active', 'disabled');
                if (link.textContent.trim() === String(currentPage)) parent.classList.add('active');
                if (link.textContent.trim() === 'Previous' && currentPage === 1) parent.classList.add('disabled');
                if (link.textContent.trim() === 'Next' && currentPage === totalPages) parent.classList.add('disabled');
            }
            if (pageNumber > totalPages) link.parentElement.style.display = 'none';
            else if (pageNumber > 0) link.parentElement.style.display = '';
        });
        pageLinks.forEach((link) => {
            link.onclick = (event) => {
                event.preventDefault();

                let linkText = link.textContent.trim();

                if (linkText === 'Previous' && currentPage > 1) {
                    currentPage--;
                }
                else if (linkText === 'Next' && currentPage < totalPages) {
                    currentPage++;
                }
                else if (!isNaN(Number(linkText)) && Number(linkText) >= 1) {
                    currentPage = Number(linkText);
                }
                else {
                    return;
                }

                applyFilters(false);
            };
        });
    }
    let categoryChips = document.querySelectorAll('.mkt_chip');

    categoryChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            let selectedCategory = chip.textContent.trim().toLowerCase();

            categoryChips.forEach((item) => item.classList.remove('active'));
            chip.classList.add('active');

            if (categorySelect) {
                let matchingOption = Array.from(categorySelect.options).find((option) =>
                    option.textContent.trim().toLowerCase() === selectedCategory
                );

                if (matchingOption) {
                    categorySelect.selectedIndex = matchingOption.index;
                }
            }

            applyFilters();
        });
    });
    if (filterButton) filterButton.addEventListener('click', () => applyFilters());
    if (searchButton) searchButton.addEventListener('click', () => applyFilters());
    if (resetButton) {
        resetButton.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            if (locationInput) locationInput.value = '';
            if (categorySelect) categorySelect.selectedIndex = 0;
            if (stockCheckbox) stockCheckbox.checked = false;
            if (priceRange) priceRange.value = 50;
            if (sortSelect) sortSelect.selectedIndex = 0;
            applyFilters();
        });
    }

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (stockCheckbox) stockCheckbox.addEventListener('change', applyFilters);
    if (priceRange) priceRange.addEventListener('input', applyFilters);
    if (sortSelect) sortSelect.addEventListener('change', applyFilters);
    if (categorySelect) {
        categorySelect.addEventListener('change', () => {
            let selectedCategory = categorySelect.value.trim().toLowerCase();

            categoryChips.forEach((chip) => {
                chip.classList.toggle(
                    'active',
                    chip.textContent.trim().toLowerCase() ===
                    (selectedCategory === 'all types' ? 'all' : selectedCategory)
                );
            });

            applyFilters();
        });
    }

    grid.addEventListener('click', (event) => {
        let contactButton = event.target.closest('[data-action="contact-farmer"]');
        if (!contactButton) return;

        let activeUser = getSavedData('activeUser', null);
        let listingCard = contactButton.closest('.listing_card');
        let farmerNameElement = listingCard ? listingCard.querySelector('.listing_body small') : null;
        let farmerName = farmerNameElement ? farmerNameElement.textContent.split('·')[0].trim() : 'the farmer';
        localStorage.setItem('pendingContactFarmer', farmerName);
        if (activeUser && activeUser.role === 'buyer') {
            window.location.href = 'buyersdash.html';
        }
        else {
            window.location.href = 'loginpage.html';
        }
    });

    applyFilters();
}

document.addEventListener('DOMContentLoaded', setupMarketplacePage);
