// JavaScript for the farmer dashboard.

document.addEventListener('DOMContentLoaded', () => {
    let activeUser = getSavedData('activeUser', null);
    let farmer = getActiveAccount('farmer');

    // A farmer dashboard should only open after a farmer has logged in.
    if (!farmer || !activeUser || activeUser.role !== 'farmer') {
        window.location.href = 'loginpage.html';
        return;
    }

    let fullName = (farmer.name || '').trim();
    let nameParts = fullName.split(/\s+/).filter(Boolean);
    let initials = '';

    if (nameParts.length > 1) {
        initials = nameParts.map((part) => part[0]).join('');
    }
    else if (nameParts.length === 1) {
        initials = nameParts[0].slice(0, 2);
    }

    initials = initials.toUpperCase();

    document.querySelectorAll('.dash_avatar').forEach((avatar) => {
        avatar.textContent = initials;
    });

    let userName = document.querySelector('.dash_user_name');
    if (userName) userName.textContent = fullName;

    let welcomeHeading = document.querySelector('.dash_head h4');
    if (welcomeHeading) welcomeHeading.textContent = `Welcome back, ${fullName}`;

    let profileName = document.querySelector('.dash_profile h6');
    if (profileName) profileName.textContent = farmer.farmName || fullName;

    let profileEmail = document.getElementById('profileEmail');
    if (profileEmail) profileEmail.value = farmer.email || '';

    let profileFullName = document.getElementById('profileName');
    if (profileFullName) profileFullName.value = fullName;

    let profileFarmName = document.getElementById('profileFarm');
    if (profileFarmName && farmer.farmName) profileFarmName.value = farmer.farmName;

    let profileLocation = document.getElementById('profileLocation');
    if (profileLocation && farmer.location) profileLocation.value = farmer.location;

    setupFarmerDashboard();
});

function setupFarmerDashboard() {
    let listingForm = document.getElementById('listingForm');
    if (!listingForm) return;

    let farmer = getActiveAccount('farmer');
    let farmerEmail = farmer.email;
    let farmerName = farmer.farmName || farmer.name;
    let listingsKey = 'farmerListings_' + farmerEmail;
    let listings = getSavedData(listingsKey, null);
    let listingGrid = document.getElementById('myListingsGrid');
    let listingsEmpty = document.getElementById('listingsEmpty');
    let deleteListingName = document.getElementById('deleteListingName');
    let confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    let pendingDeleteId = null;
    let editingListingId = null;

    if (!Array.isArray(listings)) {
        listings = [];
        saveData(listingsKey, listings);
    }

    function showListingErrors() {
        let fields = ['listingName', 'listingCategory', 'listingQuantity', 'listingPrice', 'listingLocation', 'listingDate', 'listingDelivery', 'listingDescription', 'listingImage'];
        fields.forEach((field) => {
            let error = document.querySelector('.' + field + 'Error');
            if (error) error.textContent = '';
        });
    }

    function renderFarmerListings() {
        if (!listingGrid) return;
        listingGrid.innerHTML = '';

        listings.forEach((listing) => {
            let column = document.createElement('div');
            column.className = 'col-12 col-sm-6 col-xl-4';
            let statusText = Number(listing.quantity) === 0 ? 'Sold out' : Number(listing.quantity) <= 15 ? 'Low stock' : 'Active';
            let statusClass = statusText === 'Sold out' ? 'st_out' : statusText === 'Low stock' ? 'st_low' : 'st_active';

            column.innerHTML = `
                <div class="listing_card" data-listing-id="${escapeHTML(listing.id)}">
                    <div class="listing_img">
                        <span class="status_pill ${statusClass} listing_badge">${statusText}</span>
                        ${listing.image ? `<img src="${listing.image}" alt="${escapeHTML(listing.name)}" style="width:100%;height:100%;object-fit:cover;">` : `<i class="bi bi-basket2-fill"></i>`}
                    </div>
                    <div class="listing_body">
                        <h6>${escapeHTML(listing.name)}</h6>
                        <small><i class="bi bi-geo-alt"></i> ${escapeHTML(listing.location)} · ${escapeHTML(listing.availableDate || 'Available now')}</small>
                        <p class="listing_price mt-2 mb-1">$${Number(listing.price).toFixed(2)}/${escapeHTML(listing.unit)}</p>
                        <small>${Number(listing.quantity)} ${escapeHTML(listing.unit)} available</small>
                        <div class="d-flex gap-2 mt-3">
                            <button class="btn btn-outline-success btn-sm flex-fill" data-action="edit" type="button">Edit</button>
                            <button class="btn btn-outline-danger btn-sm flex-fill" data-action="delete" data-bs-target="#deleteModal" data-bs-toggle="modal" type="button">Delete</button>
                        </div>
                    </div>
                </div>`;
            listingGrid.appendChild(column);
        });

        if (listingsEmpty) listingsEmpty.style.display = listings.length ? 'none' : 'block';
        saveData(listingsKey, listings);

        listings.forEach((listing) => {
            if (listing.ownerEmail) saveMarketListing({
                id: listing.id,
                farmerId: listing.ownerEmail,
                farmerName: farmerName,
                name: listing.name,
                category: listing.category,
                quantity: listing.quantity,
                unit: listing.unit,
                price: listing.price,
                location: listing.location,
                status: Number(listing.quantity) > 0 ? 'in stock' : 'sold out',
                priceText: '$' + Number(listing.price).toFixed(2) + '/' + listing.unit,
                icon: 'bi bi-basket2-fill',
                ownerEmail: listing.ownerEmail,
                createdAt: listing.createdAt
            });
        });
        renderFarmerStats();
    }

    function resetListingForm() {
        listingForm.reset();
        editingListingId = null;
        let success = document.querySelector('.listingSuccess');
        if (success) success.textContent = '';
        let submitButton = listingForm.querySelector('button[type="submit"]');
        if (submitButton) submitButton.textContent = 'Publish listing';
        showListingErrors();
    }

    listingForm.addEventListener('submit', (event) => {
        event.preventDefault();
        showListingErrors();

        let name = document.getElementById('listingName').value.trim();
        let category = document.getElementById('listingCategory').value;
        let quantity = Number(document.getElementById('listingQuantity').value);
        let unit = document.getElementById('listingUnit').value;
        let price = Number(document.getElementById('listingPrice').value);
        let location = document.getElementById('listingLocation').value.trim();
        let availableDate = document.getElementById('listingDate').value;
        let deliveryChoice = listingForm.querySelector('input[name="listingDelivery"]:checked');
        let description = document.getElementById('listingDescription').value.trim();
        let imageFile = document.getElementById('listingImage').files[0];
        let valid = true;

        if (name.length < 2) {
            document.querySelector('.listingNameError').textContent = 'Enter a product name';
            valid = false;
        }
        if (!category) {
            document.querySelector('.listingCategoryError').textContent = 'Choose a category';
            valid = false;
        }
        if (!Number.isFinite(quantity) || quantity <= 0) {
            document.querySelector('.listingQuantityError').textContent = 'Enter a quantity greater than zero';
            valid = false;
        }
        if (!Number.isFinite(price) || price <= 0) {
            document.querySelector('.listingPriceError').textContent = 'Enter a price greater than zero';
            valid = false;
        }
        if (location.length < 2) {
            document.querySelector('.listingLocationError').textContent = 'Enter your location';
            valid = false;
        }
        if (!availableDate) {
            document.querySelector('.listingDateError').textContent = 'Choose an available date';
            valid = false;
        }
        if (!deliveryChoice) {
            document.querySelector('.listingDeliveryError').textContent = 'Choose a delivery method';
            valid = false;
        }
        if (description.length < 5) {
            document.querySelector('.listingDescriptionError').textContent = 'Add a short description';
            valid = false;
        }
        if (imageFile && (!imageFile.type.startsWith('image/') || imageFile.size > 1024 * 1024)) {
            document.querySelector('.listingImageError').textContent = 'Choose an image smaller than 1 MB';
            valid = false;
        }
        if (!valid) return;

        function saveListing(imageData) {
            let listing = {
                id: editingListingId || Date.now(),
                name: name,
                category: category,
                quantity: quantity,
                unit: unit,
                price: price,
                location: location,
                availableDate: availableDate,
                delivery: deliveryChoice.value,
                description: description,
                image: imageData || '',
                status: 'active',
                createdAt: new Date().toISOString(),
                farmerName: farmerName,
                ownerEmail: farmerEmail
            };

            if (editingListingId) {
                let index = listings.findIndex((item) => String(item.id) === String(editingListingId));
                if (index !== -1) {
                    if (!imageData) listing.image = listings[index].image || '';
                    listings[index] = listing;
                }
            }
            else {
                listings.push(listing);
            }

            saveData(listingsKey, listings);
            let marketListing = {
                id: listing.id,
                farmerId: listing.ownerEmail,
                farmerName: listing.farmerName,
                name: listing.name,
                category: listing.category,
                quantity: listing.quantity,
                unit: listing.unit,
                price: listing.price,
                priceText: '$' + price.toFixed(2) + '/' + unit,
                location: listing.location,
                status: quantity > 0 ? 'in stock' : 'sold out',
                icon: 'bi bi-basket2-fill',
                ownerEmail: listing.ownerEmail,
                createdAt: listing.createdAt
            };
            saveMarketListing(marketListing);
            let wasEditing = editingListingId !== null;
            renderFarmerListings();
            resetListingForm();
            let success = document.querySelector('.listingSuccess');
            if (success) success.textContent = wasEditing ? 'Listing updated successfully.' : 'Listing published successfully.';
        }

        if (imageFile) {
            let reader = new FileReader();
            reader.onload = () => saveListing(reader.result);
            reader.onerror = () => {
                document.querySelector('.listingImageError').textContent = 'The image could not be read';
            };
            reader.readAsDataURL(imageFile);
        }
        else {
            let oldImage = '';
            if (editingListingId) {
                let oldListing = listings.find((item) => String(item.id) === String(editingListingId));
                oldImage = oldListing ? oldListing.image : '';
            }
            saveListing(oldImage);
        }
    });

    listingForm.addEventListener('reset', () => {
        setTimeout(() => {
            editingListingId = null;
            let submitButton = listingForm.querySelector('button[type="submit"]');
            if (submitButton) submitButton.textContent = 'Publish listing';
            showListingErrors();
        }, 0);
    });

    listingGrid.addEventListener('click', (event) => {
        let actionButton = event.target.closest('[data-action]');
        if (!actionButton) return;

        let card = actionButton.closest('[data-listing-id]');
        if (!card) return;

        let listing = listings.find((item) => String(item.id) === String(card.dataset.listingId));
        if (!listing) return;

        if (actionButton.dataset.action === 'edit') {
            editingListingId = listing.id;
            document.getElementById('listingName').value = listing.name;
            document.getElementById('listingCategory').value = listing.category;
            document.getElementById('listingQuantity').value = listing.quantity;
            document.getElementById('listingUnit').value = listing.unit;
            document.getElementById('listingPrice').value = listing.price;
            document.getElementById('listingLocation').value = listing.location;
            document.getElementById('listingDate').value = listing.availableDate;
            let deliveryInput = listingForm.querySelector(`input[name="listingDelivery"][value="${listing.delivery}"]`);
            if (deliveryInput) deliveryInput.checked = true;
            document.getElementById('listingDescription').value = listing.description;
            let submitButton = listingForm.querySelector('button[type="submit"]');
            if (submitButton) submitButton.textContent = 'Save changes';
            let addTab = document.getElementById('tab-add');
            if (addTab) addTab.click();
        }
        else if (actionButton.dataset.action === 'delete') {
            event.stopPropagation();
            pendingDeleteId = listing.id;
            if (deleteListingName) deleteListingName.textContent = listing.name;
            showDashboardModal(document.getElementById('deleteModal'));
        }
    });

    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', () => {
            if (pendingDeleteId === null) return;
            listings = listings.filter((item) => String(item.id) !== String(pendingDeleteId));
            removeMarketListing(pendingDeleteId, farmerEmail);
            pendingDeleteId = null;
            renderFarmerListings();
            hideDashboardModal(document.getElementById('deleteModal'));
        });
    }

    let profileForm = document.getElementById('profileForm');
    if (profileForm) {
        let profile = getSavedData('foundFarmer', farmer);
        document.getElementById('profileName').value = profile.name || '';
        document.getElementById('profileFarm').value = profile.farmName || '';
        document.getElementById('profileEmail').value = profile.email || '';
        document.getElementById('profileLocation').value = profile.location || '';

        profileForm.addEventListener('submit', (event) => {
            event.preventDefault();
            let name = document.getElementById('profileName').value.trim();
            let farmName = document.getElementById('profileFarm').value.trim();
            let email = document.getElementById('profileEmail').value.trim().toLowerCase();
            let location = document.getElementById('profileLocation').value.trim();
            let valid = true;

            document.querySelector('.profileNameError').textContent = '';
            document.querySelector('.profileFarmError').textContent = '';
            document.querySelector('.profileEmailError').textContent = '';
            document.querySelector('.profileLocationError').textContent = '';

            if (name.length < 2) {
                document.querySelector('.profileNameError').textContent = 'Enter your name';
                valid = false;
            }
            if (farmName.length < 2) {
                document.querySelector('.profileFarmError').textContent = 'Enter your farm name';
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
            if (!valid) return;

            let oldEmail = profile.email;
            let oldFarmName = farmerName;
            let savedDeliverySettings = getSavedData('deliverySettings_' + oldEmail, null);
            let updatedFarmer = { id: profile.id, name: name, farmName: farmName, email: email, location: location, password: profile.password };
            localStorage.setItem('foundFarmer', JSON.stringify(updatedFarmer));
            localStorage.setItem('activeUser', JSON.stringify({
                role: 'farmer',
                id: updatedFarmer.id,
                email: updatedFarmer.email
            }));
            let allFarmers = getSavedData('Farmers', []);
            if (!Array.isArray(allFarmers)) allFarmers = [];
            allFarmers = allFarmers.map((item) => item.email === oldEmail ? updatedFarmer : item);
            saveData('Farmers', allFarmers);

            farmerEmail = email;
            farmerName = farmName;
            let newListingsKey = 'farmerListings_' + farmerEmail;
                let listingsSaved = saveData(newListingsKey, listings);

                let deliverySaved = true;

                if (savedDeliverySettings) {
                    deliverySaved = saveData('deliverySettings_' + farmerEmail, savedDeliverySettings);
                }

                if (listingsSaved && deliverySaved) {
                    localStorage.removeItem('farmerListings_' + oldEmail);
                    localStorage.removeItem('deliverySettings_' + oldEmail);
                }

                listingsKey = newListingsKey;
                orders.forEach((order) => {
                if (order.farmerEmail && order.farmerEmail.toLowerCase() === oldEmail.toLowerCase()) {
                    order.farmerEmail = farmerEmail;
                }

                if (order.farmerName === oldFarmName) {
                    order.farmerName = farmerName;
                }
            });
            saveData('farmerOrders', orders);
            renderFarmerOrders();
            let allBuyerOrders = getSavedData('buyerOrders', []);
            if (!Array.isArray(allBuyerOrders)) allBuyerOrders = [];
            allBuyerOrders.forEach((order) => {
                if (order.farmerEmail && order.farmerEmail.toLowerCase() === oldEmail.toLowerCase()) {
                    order.farmerEmail = farmerEmail;
                }

                if (order.farmerName === oldFarmName) {
                    order.farmerName = farmerName;
                }
            });
            saveData('buyerOrders', allBuyerOrders);
            profile = updatedFarmer;
            listings.forEach((item) => {
                item.ownerEmail = farmerEmail;
                item.farmerName = farmerName;
            });
            saveData(listingsKey, listings);
            renderFarmerListings();

            let success = document.querySelector('.profileSuccess');
            if (success) success.textContent = 'Profile saved successfully.';
        });
    }

    let deliveryForm = document.getElementById('deliveryForm');
    if (deliveryForm) {
        let settings = getSavedData('deliverySettings_' + farmerEmail, {
            method: 'both',
            radius: 30,
            minimum: 50
        });
        let methodInput = deliveryForm.querySelector(`input[name="deliverySetting"][value="${settings.method}"]`);
        if (methodInput) methodInput.checked = true;
        document.getElementById('deliveryRadius').value = settings.radius;
        document.getElementById('deliveryMin').value = settings.minimum;

        deliveryForm.addEventListener('submit', (event) => {
            event.preventDefault();
            let method = deliveryForm.querySelector('input[name="deliverySetting"]:checked');
            let radius = Number(document.getElementById('deliveryRadius').value);
            let minimum = Number(document.getElementById('deliveryMin').value);
            document.querySelector('.deliveryRadiusError').textContent = '';
            document.querySelector('.deliveryMinError').textContent = '';

            let valid = true;
            if (!Number.isFinite(radius) || radius < 0) {
                document.querySelector('.deliveryRadiusError').textContent = 'Enter a valid delivery radius';
                valid = false;
            }
            if (!Number.isFinite(minimum) || minimum < 0) {
                document.querySelector('.deliveryMinError').textContent = 'Enter a valid minimum order';
                valid = false;
            }
            if (!method || !valid) return;

                let saved = saveData('deliverySettings_' + farmerEmail, {
        method: method.value,
        radius: radius,
        minimum: minimum
    });

    let deliverySuccess = document.querySelector('.deliverySuccess');

    if (deliverySuccess) {
        deliverySuccess.textContent = saved
            ? 'Delivery settings saved.'
            : 'Could not save delivery settings. Please try again.';
    }
            });
        }

    let ordersList = document.getElementById('ordersList');
    let ordersEmpty = document.getElementById('ordersEmpty');
    let orders = getSavedData('farmerOrders', []);
if (!Array.isArray(orders)) orders = [];

saveData('farmerOrders', orders);
    function renderFarmerStats() {
        let myOrders = orders.filter((order) =>
            order.farmerEmail &&
            order.farmerEmail.toLowerCase() === farmerEmail.toLowerCase()
        );

        let activeListings = listings.filter((listing) =>
            Number(listing.quantity) > 0
        ).length;

        let orderRequests = myOrders.filter((order) =>
            order.status === 'pending'
        ).length;

        let completedOrders = myOrders.filter((order) =>
            order.status === 'delivered'
        ).length;

        let activeListingsCount = document.getElementById('farmerActiveListingsCount');
        let orderRequestsCount = document.getElementById('farmerOrderRequestsCount');
        let completedOrdersCount = document.getElementById('farmerOrdersCompletedCount');
        let ordersBadge = document.getElementById('farmerOrdersBadge');

        if (activeListingsCount) activeListingsCount.textContent = activeListings;
        if (orderRequestsCount) orderRequestsCount.textContent = orderRequests;
        if (completedOrdersCount) completedOrdersCount.textContent = completedOrders;
        if (ordersBadge) ordersBadge.textContent = orderRequests;
    }
    let farmerOrdersPage = 1;
    let farmerOrdersPerPage = 6;

function renderFarmerOrders() {
    if (!ordersList) return;

    ordersList.innerHTML = '';

    let myOrders = orders.filter((order) =>
        order.farmerEmail &&
        order.farmerEmail.toLowerCase() === farmerEmail.toLowerCase()
    );

    // Show newest orders first.
    myOrders.sort((a, b) => {
        let dateA = new Date(a.createdAt || 0).getTime();
        let dateB = new Date(b.createdAt || 0).getTime();

        if (!Number.isFinite(dateA)) dateA = 0;
        if (!Number.isFinite(dateB)) dateB = 0;

        return dateB - dateA;
    });

    let totalOrders = myOrders.length;
    let totalPages = Math.ceil(totalOrders / farmerOrdersPerPage);

    if (farmerOrdersPage > totalPages) {
        farmerOrdersPage = Math.max(1, totalPages);
    }

    let startIndex = (farmerOrdersPage - 1) * farmerOrdersPerPage;

    let displayedOrders = myOrders.slice(
        startIndex,
        startIndex + farmerOrdersPerPage
    );

    displayedOrders.forEach((order) => {
        let item = document.createElement('div');
        item.className = 'dash_card order_item';
        item.dataset.orderId = order.id;

        let statusClass = order.status === 'accepted' ? 'st_active' :
            order.status === 'delivered' ? 'st_blue' :
            order.status === 'declined' ? 'st_out' : 'st_low';

        let buyerName = order.buyerName || 'Buyer';

        item.innerHTML = `
            <div class="chat_avatar">${escapeHTML(buyerName.slice(0, 2).toUpperCase())}</div>
            <div class="order_main">
                <h6>${escapeHTML(order.product)} · ${escapeHTML(order.quantity)}</h6>
                <small>${escapeHTML(buyerName)} · ${escapeHTML(order.delivery || 'Pickup')}</small>
            </div>
            <span class="status_pill ${statusClass}">${escapeHTML(order.status)}</span>
            <div class="order_actions">
                ${order.status === 'pending' ? '<button class="btn btn-success btn-sm" data-action="accept" type="button">Accept</button><button class="btn btn-outline-danger btn-sm" data-action="decline" type="button">Decline</button>' : ''}
                ${order.status === 'accepted' ? '<button class="btn btn-primary btn-sm" data-action="delivered" type="button">Mark delivered</button>' : ''}
            </div>`;

        ordersList.appendChild(item);
    });

    if (ordersEmpty) {
        ordersEmpty.style.display = totalOrders ? 'none' : 'block';
    }

    let countElement = document.getElementById('farmerOrdersCount');
    let previousButton = document.getElementById('farmerOrdersPrevious');
    let nextButton = document.getElementById('farmerOrdersNext');
    let pagination = document.getElementById('farmerOrdersPagination');

    if (countElement) {
        countElement.textContent = totalOrders
            ? `Showing ${startIndex + 1}-${startIndex + displayedOrders.length} of ${totalOrders} orders`
            : 'Showing 0 orders';
    }

    if (previousButton) {
        previousButton.disabled = farmerOrdersPage <= 1;
    }

    if (nextButton) {
        nextButton.disabled = farmerOrdersPage >= totalPages;
    }

    if (pagination) {
        pagination.style.display = totalOrders > farmerOrdersPerPage ? 'flex' : 'none';
    }

    saveData('farmerOrders', orders);
    renderFarmerStats();
}

// Farmer order pagination controls.
document.getElementById('farmerOrdersPrevious')?.addEventListener('click', () => {
    if (farmerOrdersPage > 1) {
        farmerOrdersPage--;
        renderFarmerOrders();
    }
});

document.getElementById('farmerOrdersNext')?.addEventListener('click', () => {
    let totalOrders = orders.filter((order) =>
        order.farmerEmail &&
        order.farmerEmail.toLowerCase() === farmerEmail.toLowerCase()
    ).length;

    let totalPages = Math.ceil(totalOrders / farmerOrdersPerPage);

    if (farmerOrdersPage < totalPages) {
        farmerOrdersPage++;
        renderFarmerOrders();
    }
});

    if (ordersList) {
        ordersList.addEventListener('click', (event) => {
            let gotoButton = event.target.closest('[data-goto]');
            if (gotoButton) {
                activateDashboardTab('pane-messages');
                return;
            }

            let button = event.target.closest('[data-action]');
            if (!button) return;
            let card = button.closest('[data-order-id]');
            let order = orders.find((item) => String(item.id) === String(card.dataset.orderId));
            if (!order) return;

            if (button.dataset.action === 'accept') order.status = 'accepted';
            if (button.dataset.action === 'decline') order.status = 'declined';
            if (button.dataset.action === 'delivered') order.status = 'delivered';

            saveData('farmerOrders', orders);
            let buyerOrders = getSavedData('buyerOrders', []);
            if (!Array.isArray(buyerOrders)) buyerOrders = [];
            buyerOrders.forEach((buyerOrder) => {
            if (
                String(buyerOrder.id) === String(order.id) &&
                buyerOrder.buyerEmail === order.buyerEmail &&
                buyerOrder.farmerEmail === order.farmerEmail
            ) {
                buyerOrder.status = order.status;
            }
        });
            saveData('buyerOrders', buyerOrders);
            renderFarmerOrders();
        });
    }


    // FARMER CONVERSATIONS
    let chatSearch = document.getElementById('chatSearch');
    let chatItems = document.getElementById('chatItems');
    let farmerChatMessages = document.getElementById('chatMessages');
    let chatForm = document.getElementById('chatForm');
    let chatWrap = document.querySelector('.chat_wrap');
    let chatBackBtn = document.getElementById('chatBackBtn');

    let selectedBuyerEmail = '';
    let selectedBuyerName = '';
    function renderFarmerMessageCounts() {

    let messages = getSavedData('farmdirectMessages', []);

    if (!Array.isArray(messages)) {
        messages = [];
    }

    let unreadMessages = messages.filter((message) =>
        message.to === farmerEmail && message.read !== true
    ).length;

    let unreadCount = document.getElementById('farmerUnreadMessagesCount');
    let messagesBadge = document.getElementById('farmerMessagesBadge');

    if (unreadCount) {
        unreadCount.textContent = unreadMessages;
    }

    if (messagesBadge) {
        messagesBadge.textContent = unreadMessages;
    }
}
    function getFarmerConversations() {
        let messages = getSavedData('farmdirectMessages', []);
        let orders = getSavedData('farmerOrders', []);

        if (!Array.isArray(messages)) messages = [];
        if (!Array.isArray(orders)) orders = [];

        let conversations = {};

        orders.forEach((order) => {
            if (
                order.farmerEmail !== farmerEmail ||
                !order.buyerEmail
            ) return;

            conversations[order.buyerEmail] = {
                email: order.buyerEmail,
                name: order.buyerName || 'Buyer'
            };
        });

        messages.forEach((message) => {
            if (
                message.from === farmerEmail &&
                message.to &&
                message.to.includes('@')
            ) {
                conversations[message.to] = {
                    email: message.to,
                    name: message.toName || 'Buyer'
                };
            }

            if (
                message.to === farmerEmail &&
                message.from &&
                message.from.includes('@')
            ) {
                conversations[message.from] = {
                    email: message.from,
                    name: message.fromName || 'Buyer'
                };
            }
        });

        return Object.values(conversations);
    }

    function renderFarmerConversationList() {
        if (!chatItems) return;

        let conversations = getFarmerConversations();
        let messages = getSavedData('farmdirectMessages', []);

        if (!Array.isArray(messages)) messages = [];

        let search = chatSearch
            ? chatSearch.value.toLowerCase().trim()
            : '';

        chatItems.innerHTML = '';

        conversations.forEach((conversation) => {
            let conversationMessages = messages.filter((message) =>
                (message.from === farmerEmail &&
                    message.to === conversation.email) ||
                (message.from === conversation.email &&
                    message.to === farmerEmail)
            );

            let unreadCount = conversationMessages.filter((message) =>
                message.to === farmerEmail && message.read !== true
            ).length;

            let lastMessage =
                conversationMessages[conversationMessages.length - 1];

            let item = document.createElement('div');

            item.className = 'chat_item' +
                (conversation.email === selectedBuyerEmail ? ' active' : '');

            item.dataset.buyerEmail = conversation.email;
            item.dataset.buyerName = conversation.name;

            item.innerHTML = `
                <div class="chat_avatar">
                    ${escapeHTML(conversation.name.slice(0, 2).toUpperCase())}
                </div>
                <div class="chat_item_body">
                    <h6>${escapeHTML(conversation.name)}</h6>
                    <small>${escapeHTML(
                        lastMessage
                            ? lastMessage.message
                            : 'Start a conversation'
                    )}</small>
                </div>
                ${unreadCount
                    ? `<span class="badge rounded-pill bg-danger">${unreadCount}</span>`
                    : ''}
            `;

            item.style.display = conversation.name
                .toLowerCase()
                .includes(search) ? '' : 'none';

            chatItems.appendChild(item);
        });
    }

    function openFarmerConversation(email, name) {
        if (!email) return;

        selectedBuyerEmail = email;
        selectedBuyerName = name || 'Buyer';

        if (chatWrap) {
            chatWrap.classList.add('mobile-chat-view');
        }

        let messages = getSavedData('farmdirectMessages', []);

        if (!Array.isArray(messages)) messages = [];

        messages.forEach((message) => {
            if (
                message.from === email &&
                message.to === farmerEmail &&
                message.read !== true
            ) {
                message.read = true;
            }
        });

        saveData('farmdirectMessages', messages);

        let header = document.querySelector('.chat_panel_head h6');
        if (header) header.textContent = selectedBuyerName;

        let avatar = document.querySelector('.chat_panel_head .chat_avatar');
        if (avatar) {
            avatar.textContent = selectedBuyerName.slice(0, 2).toUpperCase();
        }

        if (farmerChatMessages) {
            farmerChatMessages.innerHTML = '';

            let conversationMessages = messages.filter((message) =>
                (message.from === farmerEmail && message.to === email) ||
                (message.from === email && message.to === farmerEmail)
            );

            conversationMessages.forEach((message) => {
                let bubble = document.createElement('div');

                bubble.className = message.from === farmerEmail
                    ? 'bubble bubble_out'
                    : 'bubble bubble_in';

                bubble.textContent = message.message;
                farmerChatMessages.appendChild(bubble);
            });

            farmerChatMessages.scrollTop =
                farmerChatMessages.scrollHeight;
        }

        renderFarmerConversationList();
        renderFarmerMessageCounts();
    }

    if (chatItems) {
        chatItems.addEventListener('click', (event) => {
            let selectedChat = event.target.closest('.chat_item');

            if (!selectedChat) return;

            openFarmerConversation(
                selectedChat.dataset.buyerEmail,
                selectedChat.dataset.buyerName
            );
        });
    }

    if (chatBackBtn && chatWrap) {
        chatBackBtn.addEventListener('click', () => {
            chatWrap.classList.remove('mobile-chat-view');
        });
    }

    if (chatSearch && chatItems) {
        chatSearch.addEventListener('input', renderFarmerConversationList);
    }

    if (chatForm) {
        chatForm.addEventListener('submit', (event) => {
            event.preventDefault();

            let messageInput = document.getElementById('chatText');
            let message = messageInput ? messageInput.value.trim() : '';
            console.log('FARMER SEND CHECK:', {
                formFound: !!chatForm,
                inputFound: !!messageInput,
                message: message,
                selectedBuyerEmail: selectedBuyerEmail,
                farmerEmail: farmerEmail
            });
            if (!message || !selectedBuyerEmail) return;

            let messages = getSavedData('farmdirectMessages', []);

            if (!Array.isArray(messages)) messages = [];

            messages.push({
                id: Date.now(),
                from: farmerEmail,
                fromName: farmerName,
                to: selectedBuyerEmail,
                toName: selectedBuyerName,
                message: message,
                read: false,
                createdAt: new Date().toISOString()
            });

            let messageSaved = saveData('farmdirectMessages', messages);

            if (messageSaved) {
                messageInput.value = '';

                openFarmerConversation(
                    selectedBuyerEmail,
                    selectedBuyerName
                );
            }
        });
    }

    renderFarmerConversationList();
    renderFarmerMessageCounts();

    renderFarmerListings();
    renderFarmerOrders();
}
