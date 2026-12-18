// DOM
let welcome=document.querySelector('.welcome');
let headerWelcome= document.querySelector('.headerWelcome');
let dash_avatar1= document.querySelector('.dash_avatar1');
let dash_avatar2= document.querySelector('.dash_avatar2');
let businessType= document.querySelector('.businessType');
let dash_user_name= document.querySelector('.dash_user_name');
let activeUser = getSavedData('activeUser', null);
let getFoundBuyer = getSavedData('foundBuyer', null);

if (!activeUser || activeUser.role !== 'buyer' || !getFoundBuyer) {
    window.location.href = 'loginpage.html';
    throw new Error('Buyer login required.');
}
let mktSearch= document.getElementById('mktSearch');
let mktSearchBtn= document.getElementById('mktSearchBtn');
let mkt_results_count= document.querySelector('.mkt_results_count');

let dash_empty=document.querySelector('.dash_empty')

let All= document.querySelector('.All');
let pending= document.querySelector('.pending');
let accepted= document.querySelector('.accepted');
let delivered= document.querySelector('.delivered');
let declined= document.querySelector('.declined');
let pen= document.querySelector('.pen');
let acc= document.querySelector('.acc');
let del= document.querySelector('.del');
let dec= document.querySelector('.dec');




// BUYER DASHBOARD
let initial=(getFoundBuyer.businessName || 'Fresh Mart Retail').split(" ").map(word => word[0]).slice(0, 2).join("").toUpperCase();
let businessNameResult = (getFoundBuyer.businessName || 'Fresh Mart Retail').split(" ").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");
dash_avatar1.innerText=`${initial}`
dash_avatar2.innerText=`${initial}`
dash_user_name.innerText=`${businessNameResult}`
welcome.innerText=`Welcome back, ${businessNameResult}`
headerWelcome.innerText= `${businessNameResult}`
businessType.innerText = getFoundBuyer.businessType || 'Retailer'

// MARKETPLACE
let buyerMarketplaceCategory = 'all';

function applyBuyerMarketplaceFilters() {
    let listingsGrid = document.getElementById('listingsGrid');
    if (!listingsGrid) return;

    let marketListings = getMarketListings();
    if (!Array.isArray(marketListings)) marketListings = [];

    let searchValue = mktSearch ? mktSearch.value.trim().toLowerCase() : '';
    let cards = Array.from(listingsGrid.children);

    // Sort registered farmer listings before default listings.
    cards.sort((a, b) => {
        let cardA = a.querySelector('.listing_card');
        let cardB = b.querySelector('.listing_card');

        let listingA = marketListings.find((listing) =>
            String(listing.id) === String(cardA?.dataset.listingId)
        );
        let listingB = marketListings.find((listing) =>
            String(listing.id) === String(cardB?.dataset.listingId)
        );

        let emailA = String(listingA?.ownerEmail || cardA?.dataset.farmerId || '');
        let emailB = String(listingB?.ownerEmail || cardB?.dataset.farmerId || '');

        let registeredA = emailA.includes('@');
        let registeredB = emailB.includes('@');

        return Number(registeredB) - Number(registeredA);
    });

    // Apply the selected price or distance sorting within the registered/default groups.
    let sortSelect = document.getElementById('sortListings');

    if (sortSelect) {
        let sortValue = sortSelect.value.toLowerCase();

        if (sortValue.includes('low')) {
            cards.sort((a, b) => {
                let registeredA = getBuyerListingOwner(a, marketListings);
                let registeredB = getBuyerListingOwner(b, marketListings);

                if (registeredA !== registeredB) return Number(registeredB) - Number(registeredA);

                let priceA = Number((a.querySelector('.listing_price')?.textContent.match(/[0-9]+(?:\.[0-9]+)?/) || ['0'])[0]);
                let priceB = Number((b.querySelector('.listing_price')?.textContent.match(/[0-9]+(?:\.[0-9]+)?/) || ['0'])[0]);

                return priceA - priceB;
            });
        } else if (sortValue.includes('high')) {
            cards.sort((a, b) => {
                let registeredA = getBuyerListingOwner(a, marketListings);
                let registeredB = getBuyerListingOwner(b, marketListings);

                if (registeredA !== registeredB) return Number(registeredB) - Number(registeredA);

                let priceA = Number((a.querySelector('.listing_price')?.textContent.match(/[0-9]+(?:\.[0-9]+)?/) || ['0'])[0]);
                let priceB = Number((b.querySelector('.listing_price')?.textContent.match(/[0-9]+(?:\.[0-9]+)?/) || ['0'])[0]);

                return priceB - priceA;
            });
        } else if (sortValue.includes('nearest')) {
            cards.sort((a, b) => {
                let registeredA = getBuyerListingOwner(a, marketListings);
                let registeredB = getBuyerListingOwner(b, marketListings);

                if (registeredA !== registeredB) return Number(registeredB) - Number(registeredA);

                let distanceA = Number((a.textContent.match(/[0-9]+(?=km)/i) || ['999999'])[0]);
                let distanceB = Number((b.textContent.match(/[0-9]+(?=km)/i) || ['999999'])[0]);

                return distanceA - distanceB;
            });
        }
    }

    cards.forEach((column) => {
        let card = column.querySelector('.listing_card');
        if (!card) return;

        let listing = marketListings.find((item) =>
            String(item.id) === String(card.dataset.listingId)
        );

        let category = String(listing?.category || '').toLowerCase();

        if (!category) {
            if (column.classList.contains('flowers')) category = 'flowers';
            else if (column.classList.contains('dairy')) category = 'dairy';
            else if (column.classList.contains('freeRange')) category = 'eggs-poultry';
            else if (column.classList.contains('grassFed')) category = 'meat';
            else category = 'vegetables';
        }

        let categoryMatches =
            buyerMarketplaceCategory === 'all' ||
            (buyerMarketplaceCategory === 'eggs' && category === 'eggs-poultry') ||
            category === buyerMarketplaceCategory;

        let searchMatches = !searchValue ||
            card.textContent.toLowerCase().includes(searchValue);

        let showCard = categoryMatches && searchMatches;

        column.style.display = showCard ? '' : 'none';
    });

    // Put the cards back into their sorted order.
    cards.forEach((card) => listingsGrid.appendChild(card));

    let visibleCount = cards.filter((column) => column.style.display !== 'none').length;

    if (mkt_results_count) {
        mkt_results_count.textContent =
            `Showing ${visibleCount} ${visibleCount === 1 ? 'listing' : 'listings'}`;
    }

    let emptyState = document.getElementById('emptyState') || dash_empty;

    if (emptyState) {
        emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
    }
}

function getBuyerListingOwner(column, marketListings) {
    let card = column.querySelector('.listing_card');
    if (!card) return false;

    let listing = marketListings.find((item) =>
        String(item.id) === String(card.dataset.listingId)
    );

    let ownerEmail = String(listing?.ownerEmail || card.dataset.farmerId || '');

    return ownerEmail.includes('@');
}

// Marketplace search.
if (mktSearchBtn) {
    mktSearchBtn.addEventListener('click', applyBuyerMarketplaceFilters);
}

if (mktSearch) {
    mktSearch.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            applyBuyerMarketplaceFilters();
        }
    });
}

// Marketplace category buttons.
document.querySelectorAll('.mkt_categories .mkt_chip').forEach((chip) => {
    chip.addEventListener('click', () => {
        buyerMarketplaceCategory = chip.classList.contains('all')
            ? 'all'
            : chip.classList.contains('eggs')
                ? 'eggs'
                : chip.classList.contains('vegetables')
                    ? 'vegetables'
                    : chip.classList.contains('flowers')
                        ? 'flowers'
                        : chip.classList.contains('dairy')
                            ? 'dairy'
                            : chip.classList.contains('meat')
                                ? 'meat'
                                : 'all';

        document.querySelectorAll('.mkt_categories .mkt_chip').forEach((item) => {
            item.classList.remove('active');
        });

        chip.classList.add('active');
        applyBuyerMarketplaceFilters();
    });
});

// Marketplace sorting.
let buyerSort = document.getElementById('sortListings');

if (buyerSort) {
    buyerSort.addEventListener('change', applyBuyerMarketplaceFilters);
}




function setOrderStatusFilter(status) {
    let orderCards = document.querySelectorAll('.order_item');
    let matchingOrders = 0;

    orderCards.forEach((card) => {
        let isMatch = status === 'all' || card.classList.contains(status);

        card.style.display = isMatch ? '' : 'none';

        if (isMatch) matchingOrders++;
    });

    let emptyMessage = document.querySelector('.orders-filter-empty');

    if (!emptyMessage) {
        emptyMessage = document.createElement('p');
        emptyMessage.className = 'orders-filter-empty text-center text-muted py-4';
        ordersList.appendChild(emptyMessage);
    }

    if (matchingOrders === 0) {
        let messages = {
            all: "You haven't placed any orders yet.",
            pen: "You have no pending orders.",
            acc: "You have no accepted orders yet.",
            del: "You have no delivered orders yet.",
            dec: "You have no declined orders."
        };

        emptyMessage.textContent = messages[status];
        emptyMessage.style.display = 'block';
    } else {
        emptyMessage.style.display = 'none';
    }
}


// ORDERS
All.addEventListener('click', ()=>{
    All.style.backgroundColor='#559155'
    All.style.color='white'
   pending.style.backgroundColor='white'
   pending.style.color='#559155'
   pending.style.border='1px solid #559155'
    accepted.style.backgroundColor='white'
    accepted.style.color='#559155'
    accepted.style.border='1px solid #559155'
    delivered.style.backgroundColor='white'
    delivered.style.color='#559155'
    delivered.style.border='1px solid #559155'
    declined.style.backgroundColor='white'
    declined.style.color='#559155'
    declined.style.border='1px solid #559155'
    setOrderStatusFilter('all');
})

pending.addEventListener('click', ()=>{
    All.style.backgroundColor='white'
    All.style.color='#559155'
    All.style.border='1px solid #559155'
    pending.style.backgroundColor='#559155'
    pending.style.color='white'
    accepted.style.backgroundColor='white'
    accepted.style.color='#559155'
    accepted.style.border='1px solid #559155'
    delivered.style.backgroundColor='white'
    delivered.style.color='#559155'
    delivered.style.border='1px solid #559155'
    declined.style.backgroundColor='white'
    declined.style.color='#559155'
    declined.style.border='1px solid #559155'
    setOrderStatusFilter('pen');
})

accepted.addEventListener('click', ()=>{
    mkt_results_count.innerText='Showing 1 listing'
    All.style.backgroundColor='white'
    All.style.color='#559155'
    All.style.border='1px solid #559155'
    pending.style.backgroundColor='white'
    pending.style.color='#559155'
    pending.style.border='1px solid #559155'
    accepted.style.backgroundColor='#559155'
    accepted.style.color='white'
    delivered.style.backgroundColor='white'
    delivered.style.color='#559155'
    delivered.style.border='1px solid #559155'
    declined.style.backgroundColor='white'
    declined.style.color='#559155'
    declined.style.border='1px solid #559155'
    setOrderStatusFilter('acc');
})

delivered.addEventListener('click', ()=>{
    mkt_results_count.innerText='Showing 1 listing'
    All.style.backgroundColor='white'
    All.style.color='#559155'
    All.style.border='1px solid #559155'
    pending.style.backgroundColor='white'
    pending.style.color='#559155'
    pending.style.border='1px solid #559155'
    accepted.style.backgroundColor='white'
    accepted.style.color='#559155'
    accepted.style.border='1px solid #559155'
    delivered.style.backgroundColor='#559155'
    delivered.style.color='white'
    declined.style.backgroundColor='white'
    declined.style.color='#559155'
    declined.style.border='1px solid #559155'
    setOrderStatusFilter('del');
})

declined.addEventListener('click', ()=>{
    mkt_results_count.innerText='Showing 1 listing'
    All.style.backgroundColor='white'
    All.style.color='#559155'
    All.style.border='1px solid #559155'
    pending.style.backgroundColor='white'
    pending.style.color='#559155'
    pending.style.border='1px solid #559155'
    accepted.style.backgroundColor='white'
    accepted.style.color='#559155'
    accepted.style.border='1px solid #559155'
    delivered.style.backgroundColor='white'
    delivered.style.color='#559155'
    delivered.style.border='1px solid #559155'
    declined.style.backgroundColor='#559155'
    declined.style.color='white'
    setOrderStatusFilter('dec');
})

// BUYER DASHBOARD: orders, profile and messages
function setupBuyerDashboard() {
    let buyer = getActiveAccount('buyer');
    let listingsGrid = document.getElementById('listingsGrid');
    let orderForm = document.getElementById('orderForm');
    let ordersList = document.getElementById('ordersList');
    let ordersEmpty = document.getElementById('ordersEmpty');
    let selectedListing = null;

    if (!listingsGrid) return;

    // Load any listings that farmers have added to the shared marketplace.
    let marketListings = getMarketListings();
    marketListings.forEach((listing) => {
        let alreadyShown = listingsGrid.querySelector(`[data-listing-id="${listing.id}"]`);
        if (alreadyShown) return;

        let column = document.createElement('div');
        column.className = 'col-12 col-sm-6 col-xxl-4 dynamic-listing';
        if (listing.category === 'eggs-poultry') column.classList.add('freeRange');
        else if (listing.category === 'dairy') column.classList.add('goatMilk');
        else if (listing.category === 'flowers') column.classList.add('freshLavender');
        else if (listing.category === 'meat') column.classList.add('grassFed');
        else column.classList.add('heirloom');
        column.innerHTML = `
            <div class="listing_card" data-listing-id="${escapeHTML(listing.id)}" data-farmer-id="${escapeHTML(listing.ownerEmail || '')}">
                <div class="listing_img">
                    <span class="status_pill st_active listing_badge">${Number(listing.quantity) > 0 ? 'In stock' : 'Sold out'}</span>
                    <i class="${escapeHTML(listing.icon || 'bi bi-basket2-fill')}"></i>
                </div>
                <div class="listing_body">
                    <h6>${escapeHTML(listing.name)}</h6>
                    <small><i class="bi bi-geo-alt"></i> ${escapeHTML(listing.farmerName)} · ${escapeHTML(listing.location)}</small>
                    <p class="listing_price mt-2 mb-2">${escapeHTML(formatListingPrice(listing))}</p>
                    <div class="d-grid gap-2">
                        <button class="btn btn-primary btn-sm" data-action="request-order" type="button" ${Number(listing.quantity) === 0 ? 'disabled' : ''}>Request order</button>
                        <button class="btn btn-outline-primary btn-sm" data-action="contact-farmer" data-goto="pane-messages" type="button">Contact farmer</button>
                    </div>
                </div>
            </div>`;
        listingsGrid.appendChild(column);
    });
    applyBuyerMarketplaceFilters();
    // Keep the buyer's profile details in localStorage.
    let profileForm = document.getElementById('profileForm');
    if (profileForm) {
        document.getElementById('profileName').value = buyer.name || '';
        document.getElementById('profileBusiness').value = buyer.businessName || '';
        document.getElementById('profileEmail').value = buyer.email || '';
        document.getElementById('profileLocation').value = buyer.location || '';

        let typeInput = profileForm.querySelector(`input[name="profileType"][value="${buyer.businessType || 'retailer'}"]`);
        if (typeInput) typeInput.checked = true;

        profileForm.addEventListener('submit', (event) => {
            event.preventDefault();
            let name = document.getElementById('profileName').value.trim();
            let businessName = document.getElementById('profileBusiness').value.trim();
            let email = document.getElementById('profileEmail').value.trim().toLowerCase();
            let location = document.getElementById('profileLocation').value.trim();
            let businessTypeInput = profileForm.querySelector('input[name="profileType"]:checked');
            let valid = true;

            document.querySelector('.profileNameError').textContent = '';
            document.querySelector('.profileBusinessError').textContent = '';
            document.querySelector('.profileEmailError').textContent = '';
            document.querySelector('.profileLocationError').textContent = '';

            if (name.length < 2) {
                document.querySelector('.profileNameError').textContent = 'Enter your name';
                valid = false;
            }
            if (businessName.length < 2) {
                document.querySelector('.profileBusinessError').textContent = 'Enter your business name';
                valid = false;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                document.querySelector('.profileEmailError').textContent = 'Enter a valid email';
                valid = false;
            }
            if (location.length < 2) {
                document.querySelector('.profileLocationError').textContent = 'Enter your location';
                valid = false;
            }
            if (!valid || !businessTypeInput) return;
            let savedBuyers = getSavedData('BuyerS', []);

            if (!Array.isArray(savedBuyers)) savedBuyers = [];

            let emailAlreadyUsed = savedBuyers.some((item) =>
                String(item.email || '').trim().toLowerCase() === email &&
                String(item.email || '').trim().toLowerCase() !==
                String(buyer.email || '').trim().toLowerCase()
            );

            if (emailAlreadyUsed) {
                document.querySelector('.profileEmailError').textContent =
                    'This email address is already registered.';
                return;
            }
            let oldBuyerEmail = buyer.email;
            let updatedBuyer = {
                id: buyer.id,
                name: name,
                businessName: businessName,
                businessType: businessTypeInput.value,
                email: email,
                location: location,
                password: buyer.password
            };

            localStorage.setItem('foundBuyer', JSON.stringify(updatedBuyer));

            let buyers = savedBuyers.map((item) =>
                String(item.email || '').trim().toLowerCase() ===
                String(oldBuyerEmail || '').trim().toLowerCase()
                    ? updatedBuyer
                    : item
            );

            saveData('BuyerS', buyers);
            let currentActiveUser = getSavedData('activeUser', null);

            if (currentActiveUser && currentActiveUser.role === 'buyer') {
                currentActiveUser.email = email;
                currentActiveUser.id = updatedBuyer.id;
                saveData('activeUser', currentActiveUser);
            }

            buyer = updatedBuyer;
            buyerOrders.forEach((order) => {
                if (order.buyerEmail === oldBuyerEmail) {
                    order.buyerEmail = email;
                    order.buyerName = businessName;
                }
            });
            saveData('buyerOrders', buyerOrders);
            let farmerOrders = getSavedData('farmerOrders', []);
            if (!Array.isArray(farmerOrders)) farmerOrders = [];
            farmerOrders.forEach((order) => {
                if (order.buyerEmail === oldBuyerEmail) {
                    order.buyerEmail = email;
                    order.buyerName = businessName;
                }
            });
            saveData('farmerOrders', farmerOrders);
            let messages = getSavedData('farmdirectMessages', []);

            if (!Array.isArray(messages)) messages = [];

            messages.forEach((message) => {
                if (message.from === oldBuyerEmail) {
                    message.from = email;
                    message.fromName = businessName;
                }

                if (message.to === oldBuyerEmail) {
                    message.to = email;
                    message.toName = businessName;
                }
            });

            saveData('farmdirectMessages', messages);
            let oldContactedFarmers = getSavedData('contactedFarmers_' + oldBuyerEmail, []);
            let newContactedFarmers = getSavedData('contactedFarmers_' + email, []);

            if (!Array.isArray(oldContactedFarmers)) oldContactedFarmers = [];
            if (!Array.isArray(newContactedFarmers)) newContactedFarmers = [];

            let combinedContactedFarmers = [
                ...new Set([...newContactedFarmers, ...oldContactedFarmers])
            ];

            saveData('contactedFarmers_' + email, combinedContactedFarmers);
            let success = document.querySelector('.profileSuccess');
            if (success) success.textContent = 'Profile saved successfully.';
            dash_user_name.innerText = businessName;
            welcome.innerText = 'Welcome back, ' + businessName;
            headerWelcome.innerText = businessName;
        });
    }

    // Load previous order requests. The first load uses the sample orders already in the HTML.
    let buyerOrders = getSavedData('buyerOrders', null);
    if (!Array.isArray(buyerOrders)) {
        buyerOrders = [];
        if (ordersList) {
            ordersList.querySelectorAll('.order_item').forEach((card) => {
                let title = card.querySelector('h6');
                let details = card.querySelector('.order_main small');
                let status = card.querySelector('.status_pill');
                let titleParts = title ? title.textContent.split('·') : [];
                let detailParts = details ? details.textContent.split('·') : [];

                buyerOrders.push({
                    id: card.dataset.orderId || Date.now() + buyerOrders.length,
                    product: titleParts[0] ? titleParts[0].trim() : 'Produce',
                    quantity: titleParts[1] ? titleParts[1].trim() : '',
                    farmerName: detailParts[0] ? detailParts[0].trim() : 'Farmer',
                    delivery: detailParts[1] ? detailParts[1].trim() : 'Pickup',
                    total: detailParts[2] ? detailParts[2].trim() : '',
                    status: status ? status.textContent.trim().toLowerCase() : 'pending',
                    buyerName: buyer.businessName || 'Buyer',
                    buyerEmail: buyer.email,
                    createdAt: new Date().toISOString()
                });
            });
        }
        saveData('buyerOrders', buyerOrders);
    }


let buyerOrdersPage = 1;
let buyerOrdersPerPage = 6;

function renderBuyerOrders() {
    if (!ordersList) return;

    ordersList.innerHTML = '';

    let myBuyerOrders = buyerOrders.filter((order) =>
        order.buyerEmail === buyer.email
    );

    // Show the newest orders first.
    myBuyerOrders.sort((a, b) => {
        let dateA = new Date(a.createdAt || 0).getTime();
        let dateB = new Date(b.createdAt || 0).getTime();

        if (!Number.isFinite(dateA)) dateA = 0;
        if (!Number.isFinite(dateB)) dateB = 0;

        return dateB - dateA;
    });

    let totalOrders = myBuyerOrders.length;
    let totalPages = Math.ceil(totalOrders / buyerOrdersPerPage);

    if (buyerOrdersPage > totalPages) {
        buyerOrdersPage = Math.max(1, totalPages);
    }

    let startIndex = (buyerOrdersPage - 1) * buyerOrdersPerPage;
    let displayedOrders = myBuyerOrders.slice(
        startIndex,
        startIndex + buyerOrdersPerPage
    );

    let openOrdersCount = myBuyerOrders.filter((order) =>
        order.status === 'pending' || order.status === 'accepted'
    ).length;

    let openOrdersElement = document.getElementById('buyerOpenOrdersCount');
    let ordersBadge = document.getElementById('buyerOrdersBadge');

    if (openOrdersElement) openOrdersElement.textContent = openOrdersCount;

    if (ordersBadge) {
        ordersBadge.textContent = openOrdersCount;
        ordersBadge.style.display = openOrdersCount ? '' : 'none';
    }

    let contactedFarmers = getSavedData('contactedFarmers_' + buyer.email, []);
    if (!Array.isArray(contactedFarmers)) contactedFarmers = [];

    let farmersContactedElement = document.getElementById('buyerFarmersContactedCount');

    if (farmersContactedElement) {
        farmersContactedElement.textContent = contactedFarmers.length;
    }

    displayedOrders.forEach((order) => {
        let card = document.createElement('div');
        card.className = 'dash_card order_item';
        card.dataset.orderId = order.id;

        if (order.status === 'accepted') card.classList.add('acc');
        else if (order.status === 'delivered') card.classList.add('del');
        else if (order.status === 'declined' || order.status === 'cancelled') card.classList.add('dec');
        else card.classList.add('pen');

        let statusClass = order.status === 'accepted' ? 'st_active' :
            order.status === 'delivered' ? 'st_blue' :
            order.status === 'declined' || order.status === 'cancelled' ? 'st_out' : 'st_low';

        let farmerName = order.farmerName || 'Farmer';

        card.innerHTML = `
            <div class="chat_avatar">${escapeHTML(farmerName.slice(0, 2).toUpperCase())}</div>
            <div class="order_main">
                <h6>${escapeHTML(order.product)} &middot; ${escapeHTML(order.quantity)}</h6>
                <small>${escapeHTML(farmerName)} &middot; ${escapeHTML(order.delivery)} &middot; ${escapeHTML(order.total || '')}</small>
            </div>
            <span class="status_pill ${statusClass}">${escapeHTML(order.status)}</span>
            <div class="order_actions">
                ${order.status === 'pending' ? '<button class="btn btn-outline-danger btn-sm" data-action="cancel-order" type="button">Cancel request</button>' : ''}
                ${order.status === 'delivered' ? '<button class="btn btn-outline-primary btn-sm" data-action="reorder" type="button">Order again</button>' : ''}
                <button class="btn btn-outline-primary btn-sm"
                    data-goto="pane-messages"
                    data-farmer-email="${escapeHTML(order.farmerEmail || '')}"
                    data-farmer-name="${escapeHTML(farmerName)}"
                    type="button">Message farmer
                </button>
            </div>`;

        ordersList.appendChild(card);
    });

    if (ordersEmpty) {
        ordersEmpty.style.display = totalOrders ? 'none' : 'block';
    }

    let countElement = document.getElementById('buyerOrdersCount');
    let previousButton = document.getElementById('buyerOrdersPrevious');
    let nextButton = document.getElementById('buyerOrdersNext');
    let pagination = document.getElementById('buyerOrdersPagination');

    if (countElement) {
        countElement.textContent = totalOrders
            ? `Showing ${startIndex + 1}-${startIndex + displayedOrders.length} of ${totalOrders} orders`
            : 'Showing 0 orders';
    }

    if (previousButton) {
        previousButton.disabled = buyerOrdersPage <= 1;
    }

    if (nextButton) {
        nextButton.disabled = buyerOrdersPage >= totalPages;
    }

    if (pagination) {
        pagination.style.display = totalOrders > buyerOrdersPerPage ? 'flex' : 'none';
    }

    pen = document.querySelector('.pen');
    acc = document.querySelector('.acc');
    del = document.querySelector('.del');
    dec = document.querySelector('.dec');

    saveData('buyerOrders', buyerOrders);
}

// Buyer order pagination controls.
document.getElementById('buyerOrdersPrevious')?.addEventListener('click', () => {
    if (buyerOrdersPage > 1) {
        buyerOrdersPage--;
        renderBuyerOrders();
    }
});

document.getElementById('buyerOrdersNext')?.addEventListener('click', () => {
    let totalOrders = buyerOrders.filter((order) =>
        order.buyerEmail === buyer.email
    ).length;

    let totalPages = Math.ceil(totalOrders / buyerOrdersPerPage);

    if (buyerOrdersPage < totalPages) {
        buyerOrdersPage++;
        renderBuyerOrders();
    }
});

    if (ordersList) {
        ordersList.addEventListener('click', (event) => {
            let gotoButton = event.target.closest('[data-goto]');
            if (gotoButton) {
                let farmerEmail = gotoButton.dataset.farmerEmail || '';
                let farmerName = gotoButton.dataset.farmerName || '';

                if (farmerEmail) {
                    localStorage.setItem('selectedFarmerEmail', farmerEmail);
                }

                if (farmerName) {
                    localStorage.setItem('selectedFarmerName', farmerName);
                }

                activateDashboardTab('pane-messages');
                return;
            }

            let button = event.target.closest('[data-action]');
            if (!button) return;

            let card = button.closest('[data-order-id]');
            let order = buyerOrders.find((item) => String(item.id) === String(card.dataset.orderId));
            if (!order) return;

            if (button.dataset.action === 'cancel-order') {
                if (order.status !== 'pending') return;
                order.status = 'cancelled';
                let farmerOrders = getSavedData('farmerOrders', []);
                if (!Array.isArray(farmerOrders)) farmerOrders = [];
                farmerOrders.forEach((item) => {
                if (
                    String(item.id) === String(order.id) &&
                    item.farmerEmail === order.farmerEmail &&
                    item.buyerEmail === order.buyerEmail
                ) {
                    item.status = 'cancelled';
                }
            });
                saveData('farmerOrders', farmerOrders);
                renderBuyerOrders();
            }
            else if (button.dataset.action === 'reorder') {
                let listing = marketListings.find((item) => item.name.toLowerCase() === order.product.toLowerCase());
                if (listing) openOrderModal(listing);
                else {
                    let message = document.createElement('p');
                    message.textContent = 'This listing is no longer available. Please find it in the marketplace again.';
                    ordersList.prepend(message);
                }
            }
        });
    }

    function openOrderModal(listing) {
        selectedListing = listing;
        document.getElementById('orderProductName').textContent = listing.name;
        document.getElementById('orderFarmName').textContent = listing.farmerName;
        document.getElementById('orderProductPrice').textContent = formatListingPrice(listing);
        document.getElementById('orderQuantity').value = '';
        document.getElementById('orderNote').value = '';

        let quantityError = document.querySelector('.orderQuantityError');
        if (quantityError) quantityError.textContent = '';

        showDashboardModal(document.getElementById('orderModal'));
    }

    listingsGrid.addEventListener('click', (event) => {
        let button = event.target.closest('[data-action]');
        if (!button) return;

        let card = button.closest('.listing_card');
        if (!card) return;
        let listing = marketListings.find(
            (item) => String(item.id) === String(card.dataset.listingId)
        );

        if (button.dataset.action === 'request-order') {
            event.stopPropagation();
            let listing = marketListings.find((item) => String(item.id) === String(card.dataset.listingId));
            if (!listing) {
                let title = card.querySelector('h6');
                let details = card.querySelector('.listing_body small');
                let price = card.querySelector('.listing_price');
                let detailsParts = details ? details.textContent.split('·') : [];
                listing = {
                    id: card.dataset.listingId || Date.now(),
                    name: title ? title.textContent.trim() : 'Produce',
                    farmerName: detailsParts[0] ? detailsParts[0].trim() : 'Farmer',
                    location: detailsParts[1] ? detailsParts[1].trim() : '',
                    priceText: price ? price.textContent.trim() : '',
                    price: Number((price ? price.textContent.match(/[0-9]+(?:\.[0-9]+)?/) : ['0'])[0]),
                    unit: 'unit',
                    quantity: 0
                };
            }
            openOrderModal(listing);
        }
        else if (button.dataset.action === 'contact-farmer') {
            let details = card.querySelector('.listing_body small');
            let detailsParts = details ? details.textContent.split('·') : [];

            let farmerName = listing?.farmerName ||
                (detailsParts[0] ? detailsParts[0].trim() : 'Farmer');

            let farmerEmail = listing?.ownerEmail || card.dataset.farmerId || '';

            localStorage.setItem('selectedFarmerName', farmerName);
            localStorage.setItem('selectedFarmerEmail', farmerEmail);
            if (farmerEmail) {
                let contactedFarmers = getSavedData('contactedFarmers_' + buyer.email, []);

                if (!Array.isArray(contactedFarmers)) contactedFarmers = [];

                if (!contactedFarmers.includes(farmerEmail)) {
                    contactedFarmers.push(farmerEmail);
                    saveData('contactedFarmers_' + buyer.email, contactedFarmers);
                }
            }
        activateDashboardTab('pane-messages');

        if (chatWrap) {
            chatWrap.classList.remove('mobile-chat-view');
        }

        renderBuyerConversationList();
        }
    });

    if (orderForm) {
        orderForm.addEventListener('submit', (event) => {
            event.preventDefault();
            if (!selectedListing) return;

            let quantity = Number(document.getElementById('orderQuantity').value);
            let method = document.getElementById('orderMethod').value;
            let note = document.getElementById('orderNote').value.trim();
            let error = document.querySelector('.orderQuantityError');

            if (!Number.isFinite(quantity) || quantity <= 0) {
                if (error) error.textContent = 'Enter a quantity greater than zero';
                return;
            }
            if (Number(selectedListing.quantity) > 0 && quantity > Number(selectedListing.quantity)) {
                if (error) error.textContent = 'The requested quantity is greater than the available stock';
                return;
            }
            if (selectedListing.delivery === 'pickup' && method === 'delivery') {
                if (error) error.textContent = 'This farmer offers pickup only';
                return;
            }
            if (selectedListing.delivery === 'delivery' && method === 'pickup') {
                if (error) error.textContent = 'This farmer offers delivery only';
                return;
            }

            let total = (Number(selectedListing.price) * quantity).toFixed(2);
            let order = {
                id: Date.now(),
                listingId: selectedListing.id,
                product: selectedListing.name,
                quantity: quantity + ' ' + (selectedListing.unit || 'units'),
                farmerName: selectedListing.farmerName,
                farmerEmail: getMarketListings().find(
                    listing => String(listing.id) === String(selectedListing.id)
                )?.ownerEmail || selectedListing.ownerEmail || '',
                buyerName: buyer.businessName || buyer.name,
                buyerEmail: buyer.email,
                delivery: method === 'delivery' ? 'Delivery' : 'Pickup',
                note: note,
                total: '$' + total,
                status: 'pending',
                createdAt: new Date().toISOString()
            };

            buyerOrders.push(order);
            saveData('buyerOrders', buyerOrders);
            if (order.farmerEmail) {
                let contactedFarmers = getSavedData('contactedFarmers_' + buyer.email, []);

                if (!Array.isArray(contactedFarmers)) contactedFarmers = [];

                if (!contactedFarmers.includes(order.farmerEmail)) {
                    contactedFarmers.push(order.farmerEmail);
                    saveData('contactedFarmers_' + buyer.email, contactedFarmers);
                }
            }

            let farmerOrders = getSavedData('farmerOrders', []);
            farmerOrders.push(order);
            saveData('farmerOrders', farmerOrders);

            renderBuyerOrders();
            orderForm.reset();
            selectedListing = null;

            hideDashboardModal(document.getElementById('orderModal'));

            activateDashboardTab('pane-orders');

            showDashboardModal(document.getElementById('orderSuccessModal'));
        });
    }


    // BUYER CONVERSATIONS
    let chatForm = document.getElementById('chatForm');
    let chatItems = document.getElementById('chatItems');
    let buyerChatMessages = document.getElementById('chatMessages');
    let chatWrap = document.querySelector('.chat_wrap');
    let chatBackBtn = document.getElementById('chatBackBtn');

    let selectedFarmerEmail = localStorage.getItem('selectedFarmerEmail') || '';
    let selectedFarmerName = localStorage.getItem('selectedFarmerName') || '';
    function updateBuyerUnreadMessagesCount() {
    let messages = getSavedData('farmdirectMessages', []);

    if (!Array.isArray(messages)) messages = [];

    let unreadCount = messages.filter((message) =>
        String(message.to || '').trim().toLowerCase() ===
        String(buyer.email || '').trim().toLowerCase() &&
        message.read !== true
    ).length;

    let badge = document.getElementById('buyerMessagesBadge');
    let count = document.getElementById('buyerUnreadMessagesCount');

    if (badge) {
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? '' : 'none';
    }

    if (count) {
        count.textContent = unreadCount;
    }
}


function getCurrentFarmerName(email, fallbackName = 'Farmer') {
    let farmers = getSavedData('Farmers', []);

    if (!Array.isArray(farmers)) farmers = [];

    let matchingFarmer = farmers.find((farmer) =>
        String(farmer.email || '').trim().toLowerCase() ===
        String(email || '').trim().toLowerCase()
    );

    return matchingFarmer?.farmName || fallbackName || 'Farmer';
}
function getBuyerConversations() {
    let messages = getSavedData('farmdirectMessages', []);
    let orders = getSavedData('buyerOrders', []);
    let listings = getSavedData('marketListings', []);

    if (!Array.isArray(messages)) messages = [];
    if (!Array.isArray(orders)) orders = [];
    if (!Array.isArray(listings)) listings = [];

    let conversations = {};

    function currentEmail(email) {
        if (email === 'adesanya@gmail.com') {
            return 'adesanyai@gmail.com';
        }

        return email || '';
    }

    orders.forEach((order) => {
        if (order.buyerEmail !== buyer.email) return;

        let matchingListing = listings.find((listing) =>
            String(listing.farmerName || '').trim().toLowerCase() ===
            String(order.farmerName || '').trim().toLowerCase() &&
            listing.ownerEmail
        );

        let email = currentEmail(
            order.farmerEmail || matchingListing?.ownerEmail
        );

        if (!email) return;

        conversations[email] = {
            email: email,
            name: getCurrentFarmerName(email, order.farmerName)
        };
    });

    messages.forEach((message) => {
        let from = currentEmail(message.from);
        let to = currentEmail(message.to);

        if (from === buyer.email && to.includes('@')) {
            conversations[to] = {
                email: to,
                name: getCurrentFarmerName(to, message.toName)
            };
        }

        if (to === buyer.email && from.includes('@')) {
            conversations[from] = {
                email: from,
                name: getCurrentFarmerName(from, message.fromName)
            };
        }
    });

    if (selectedFarmerEmail) {
        let email = currentEmail(selectedFarmerEmail);

        conversations[email] = {
            email: email,
            name: getCurrentFarmerName(email, selectedFarmerName)
        };
    }

    return Object.values(conversations);
}



    function renderBuyerConversationList() {
        updateBuyerUnreadMessagesCount();
        if (!chatItems) return;

        let conversations = getBuyerConversations();
        let search = chatSearch ? chatSearch.value.toLowerCase().trim() : '';

        chatItems.innerHTML = '';

        conversations.forEach((conversation) => {
            let messages = getSavedData('farmdirectMessages', []);
            if (!Array.isArray(messages)) messages = [];

            let conversationMessages = messages.filter((message) =>
                (message.from === buyer.email && message.to === conversation.email) ||
                (message.from === conversation.email && message.to === buyer.email)
            );

            let unreadCount = conversationMessages.filter((message) =>
                message.to === buyer.email && message.read !== true
            ).length;

            let lastMessage = conversationMessages[conversationMessages.length - 1];

            let item = document.createElement('div');
            item.className = 'chat_item' +
                (conversation.email === selectedFarmerEmail ? ' active' : '');
            item.dataset.farmerEmail = conversation.email;
            item.dataset.farmerName = conversation.name;

            item.innerHTML = `
                <div class="chat_avatar">${escapeHTML(conversation.name.slice(0, 2).toUpperCase())}</div>
                <div class="chat_item_body">
                    <h6>${escapeHTML(conversation.name)}</h6>
                    <small>${escapeHTML(lastMessage ? lastMessage.message : 'Start a conversation')}</small>
                </div>
                ${unreadCount ? `<span class="badge rounded-pill bg-danger">${unreadCount}</span>` : ''}
            `;

            item.style.display = conversation.name.toLowerCase().includes(search) ? '' : 'none';
            chatItems.appendChild(item);
        });
    }

    function openBuyerConversation(email, name) {
        if (!email) return;

        selectedFarmerEmail = email;
        selectedFarmerName = getCurrentFarmerName(email, name);
        if (chatWrap) {
            chatWrap.classList.add('mobile-chat-view');
        }

        localStorage.setItem('selectedFarmerEmail', email);
        localStorage.setItem('selectedFarmerName', selectedFarmerName);

        let messages = getSavedData('farmdirectMessages', []);
        if (!Array.isArray(messages)) messages = [];

        messages.forEach((message) => {
            if (message.from === email && message.to === buyer.email) {
                message.read = true;
            }
        });

        saveData('farmdirectMessages', messages);

        let header = document.querySelector('.chat_panel_head h6');
        if (header) header.textContent = selectedFarmerName;

        let avatar = document.querySelector('.chat_panel_head .chat_avatar');
        if (avatar) avatar.textContent = selectedFarmerName.slice(0, 2).toUpperCase();

        if (buyerChatMessages) {
            buyerChatMessages.innerHTML = '';

            let conversationMessages = messages.filter((message) =>
                (message.from === buyer.email && message.to === email) ||
                (message.from === email && message.to === buyer.email)
            );

            conversationMessages.forEach((message) => {
                let bubble = document.createElement('div');
                bubble.className = message.from === buyer.email
                    ? 'bubble bubble_out'
                    : 'bubble bubble_in';

                bubble.textContent = message.message;
                buyerChatMessages.appendChild(bubble);
            });
        }
        console.log('BUYER CHAT DIAGNOSTIC:', {
            buyerEmail: buyer.email,
            chatItemsFound: !!chatItems,
            conversations: getBuyerConversations()
        });
        renderBuyerConversationList();
    }

    if (chatItems) {
        chatItems.addEventListener('click', (event) => {
            let selectedChat = event.target.closest('.chat_item');
            if (!selectedChat) return;

            openBuyerConversation(
                selectedChat.dataset.farmerEmail,
                selectedChat.dataset.farmerName
            );
        });
        if (chatBackBtn && chatWrap) {
            chatBackBtn.addEventListener('click', () => {
                chatWrap.classList.remove('mobile-chat-view');
            });
        }
    }

    if (chatSearch && chatItems) {
        chatSearch.addEventListener('input', renderBuyerConversationList);
    }

    if (chatForm) {
        chatForm.addEventListener('submit', (event) => {
            event.preventDefault();

            let messageInput = document.getElementById('chatText');
            let message = messageInput.value.trim();

            if (!message || !selectedFarmerEmail) return;

            let messages = getSavedData('farmdirectMessages', []);
            if (!Array.isArray(messages)) messages = [];

            messages.push({
                id: Date.now(),
                from: buyer.email,
                fromName: buyer.businessName || buyer.name,
                to: selectedFarmerEmail,
                toName: selectedFarmerName,
                message: message,
                read: false,
                createdAt: new Date().toISOString()
            });

            if (saveData('farmdirectMessages', messages)) {
                messageInput.value = '';
                openBuyerConversation(selectedFarmerEmail, selectedFarmerName);
            }
        });
    }
    window.addEventListener('storage', (event) => {
        if (event.key === 'farmdirectMessages') {
            renderBuyerConversationList();
        }
    });
    renderBuyerConversationList();
    renderBuyerOrders();
}



document.addEventListener('DOMContentLoaded', setupBuyerDashboard);
