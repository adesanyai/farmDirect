// Shared JavaScript behaviour for the buyer and farmer dashboards.

function activateDashboardTab(paneId) {
    let targetPane = document.getElementById(paneId);
    let targetTab = document.querySelector(`[data-bs-target="#${paneId}"]`);
    if (!targetPane || !targetTab) return;

    document.querySelectorAll('.tab-pane').forEach((pane) => {
        pane.classList.remove('show', 'active');
    });
    document.querySelectorAll('[data-bs-target]').forEach((tab) => {
        tab.classList.remove('active');
    });

    targetPane.classList.add('show', 'active');
    targetTab.classList.add('active');
}

function showDashboardModal(modal) {
    if (!modal) return;

    modal.style.display = 'block';
    modal.classList.add('show');
    modal.setAttribute('aria-modal', 'true');
    modal.removeAttribute('aria-hidden');
    document.body.classList.add('modal-open');

    let backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop fade show';
    backdrop.addEventListener('click', () => hideDashboardModal(modal));
    document.body.appendChild(backdrop);
}

function hideDashboardModal(modal) {
    if (!modal) return;

    modal.classList.remove('show');
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
    modal.removeAttribute('aria-modal');
    document.body.classList.remove('modal-open');

    let backdrop = document.querySelector('.modal-backdrop');
    if (backdrop) backdrop.remove();
}

function setupDashboardTabs() {
    document.querySelectorAll('[data-bs-toggle="pill"]').forEach((tab) => {
        tab.addEventListener('click', () => {
            let paneId = tab.dataset.bsTarget.replace('#', '');
            activateDashboardTab(paneId);

            let sidebar = document.getElementById('dashSidebar');

            if (sidebar && window.innerWidth < 992 && window.bootstrap) {
                let offcanvas = bootstrap.Offcanvas.getOrCreateInstance(sidebar);
                offcanvas.hide();
            }
        });
    });
}

function setupModalButtons() {
    document.querySelectorAll('[data-bs-dismiss="modal"]').forEach((button) => {
        button.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            hideDashboardModal(button.closest('.modal'));
        });
    });
}

function setupDashboardNavigation() {
    setupDashboardTabs();
    setupModalButtons();

    document.querySelectorAll('[data-goto]').forEach((button) => {
        button.addEventListener('click', (event) => {
            if (button.tagName === 'A') event.preventDefault();
            let pane = button.dataset.goto;
            activateDashboardTab(pane);
        });
    });

    let logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        logoutLink.addEventListener('click', () => {
            localStorage.removeItem('activeUser');
            localStorage.removeItem('foundBuyer');
            localStorage.removeItem('foundFarmer');
        });
    }

    let sidebarToggle = document.getElementById('sidebarToggle');
    let sidebar = document.getElementById('dashSidebar');

    if (sidebarToggle && sidebar && window.bootstrap) {
        sidebarToggle.addEventListener('click', () => {
            let offcanvas = bootstrap.Offcanvas.getOrCreateInstance(sidebar);
            offcanvas.toggle();
        });
    }
}

document.addEventListener('DOMContentLoaded', setupDashboardNavigation);
