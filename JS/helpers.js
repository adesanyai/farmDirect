// Shared helper functions used by the FarmDirect pages.

function getSavedData(key, fallback) {
    try {
        let savedData = localStorage.getItem(key);
        if (savedData === null) return fallback;
        return JSON.parse(savedData);
    }
    catch (error) {
        console.log('Could not read saved data:', key);
        return fallback;
    }
}

function saveUserData(userData, data) {
    localStorage.setItem(userData, JSON.stringify(data));
}

function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    }
    catch (error) {
        console.log('Could not save data:', error);
        return false;
    }
}

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => {
        let characters = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        };
        return characters[character];
    });
}

function getActiveAccount(role) {
    if (role === 'farmer') {
        return getSavedData('foundFarmer', null);
    }

    if (role === 'buyer') {
        return getSavedData('foundBuyer', null);
    }

    return null;
}

function getListingCategory(name) {
    let productName = name.toLowerCase();

    if (productName.includes('tomato') || productName.includes('corn')) return 'vegetables';
    if (productName.includes('egg')) return 'eggs-poultry';
    if (productName.includes('milk')) return 'dairy';
    if (productName.includes('beef')) return 'meat';
    if (productName.includes('lavender')) return 'flowers';
    return 'vegetables';
}

function getListingsFromPage() {
    let listings = [];
    let cards = document.querySelectorAll('#listingsGrid .listing_card');

    cards.forEach((card, index) => {
        let titleElement = card.querySelector('h6');
        let detailElement = card.querySelector('.listing_body small');
        let priceElement = card.querySelector('.listing_price');
        let badgeElement = card.querySelector('.listing_badge');
        let iconElement = card.querySelector('.listing_img i');

        if (!titleElement) return;

        let details = detailElement ? detailElement.textContent.trim() : '';
        let parts = details.split('·');
        let farmerName = parts.length > 1 ? parts[0].trim() : 'FarmDirect Farmer';
        let location = parts.length > 1 ? parts[1].trim() : details;
        let priceText = priceElement ? priceElement.textContent.trim() : '';
        let priceNumber = Number((priceText.match(/[0-9]+(?:\.[0-9]+)?/) || ['0'])[0]);

        listings.push({
            id: card.dataset.listingId || index + 1,
            farmerId: card.dataset.farmerId || '',
            farmerName: farmerName,
            name: titleElement.textContent.trim(),
            category: getListingCategory(titleElement.textContent),
            location: location,
            price: priceNumber,
            priceText: priceText,
            quantity: 0,
            unit: (priceText.split('/')[1] || '').trim(),
            status: badgeElement ? badgeElement.textContent.trim().toLowerCase() : 'in stock',
            icon: iconElement ? iconElement.className : 'bi bi-basket2-fill',
            createdAt: new Date().toISOString(),
            ownerEmail: ''
        });
    });

    return listings;
}

function getDefaultMarketListings() {
    return [
        { id: 1, farmerId: '1', farmerName: 'Green Hill Farm', name: 'Heirloom tomatoes', category: 'vegetables', location: '12km away', price: 0.80, priceText: '$0.80/kg', unit: 'kg', quantity: 200, status: 'in stock', icon: 'bi bi-flower2', ownerEmail: 'adesanya@gmail.com' },
        { id: 2, farmerId: '2', farmerName: 'Sunrise Fields', name: 'Free-range eggs', category: 'eggs-poultry', location: '5km away', price: 3, priceText: '$3/dozen', unit: 'dozen', quantity: 12, status: 'in stock', icon: 'bi bi-egg-fill', ownerEmail: 'rehanat@gmail.com' },
        { id: 3, farmerId: '1', farmerName: 'Green Hill Farm', name: 'Goat milk', category: 'dairy', location: '20km away', price: 1.50, priceText: '$1.50/l', unit: 'l', quantity: 0, status: 'low stock', icon: 'bi bi-cup-straw', ownerEmail: 'adesanya@gmail.com' },
        { id: 4, farmerId: '2', farmerName: 'Sunrise Fields', name: 'Sweet corn', category: 'vegetables', location: '8km away', price: 0.50, priceText: '$0.50/ear', unit: 'ear', quantity: 500, status: 'in stock', icon: 'bi bi-basket2-fill', ownerEmail: 'rehanat@gmail.com' },
        { id: 5, farmerId: '3', farmerName: 'Rolling Acres', name: 'Fresh lavender', category: 'flowers', location: '15km away', price: 4, priceText: '$4/bunch', unit: 'bunch', quantity: 20, status: 'in stock', icon: 'bi bi-flower3', ownerEmail: '' },
        { id: 6, farmerId: '3', farmerName: 'Rolling Acres', name: 'Grass-fed beef', category: 'meat', location: '15km away', price: 6, priceText: '$6/kg', unit: 'kg', quantity: 0, status: 'sold out', icon: 'bi bi-egg', ownerEmail: '' }
    ];
}

function getMarketListings() {
    let listings = getSavedData('marketListings', null);

    if (!Array.isArray(listings)) {
        listings = getListingsFromPage();
        if (listings.length === 0) listings = getDefaultMarketListings();
        saveData('marketListings', listings);
    }

    return listings;
}

function saveMarketListing(listing) {
    let listings = getMarketListings();
    let existingIndex = listings.findIndex((item) => String(item.id) === String(listing.id));

    if (existingIndex === -1) {
        listings.push(listing);
    }
    else {
        listings[existingIndex] = listing;
    }

    saveData('marketListings', listings);
}

function removeMarketListing(listingId, ownerEmail) {
    let listings = getMarketListings();

    listings = listings.filter((listing) =>
        !(
            String(listing.id) === String(listingId) &&
            String(listing.ownerEmail || '').toLowerCase() ===
            String(ownerEmail || '').toLowerCase()
        )
    );

    saveData('marketListings', listings);
}

function formatListingPrice(listing) {
    if (listing.priceText) return listing.priceText;
    return '$' + Number(listing.price).toFixed(2) + (listing.unit ? '/' + listing.unit : '');
}
