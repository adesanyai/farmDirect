
// JavaScript for the FAQ page.

function setFAQFooterYear() {
    let yearElement = document.getElementById('currentYear');

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setFAQFooterYear();
});
