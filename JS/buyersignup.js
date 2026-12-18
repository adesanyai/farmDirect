let allBuyers = getSavedData('BuyerS', []);
if (!Array.isArray(allBuyers)) allBuyers = [];

let signUpForm = document.querySelector('form');
let fullNameError = document.querySelector('.fullNameError');
let businessNameError = document.querySelector('.businessNameError');
let businessTypeError = document.querySelector('.businessTypeError');
let emailError = document.querySelector('.emailError');
let locationError = document.querySelector('.locationError');
let passwordError = document.querySelector('.passwordError');

signUpForm.addEventListener('submit', (e) => {
    e.preventDefault();

    fullNameError.textContent = '';
    businessNameError.textContent = '';
    businessTypeError.textContent = '';
    emailError.textContent = '';
    locationError.textContent = '';
    passwordError.textContent = '';

    let fullName = signUpForm.buyerFullName.value.trim();
    let businessName = signUpForm.buyerBusinessName.value.trim();
    let businessType = signUpForm.querySelector('input[name="buyerBusinessType"]:checked');
    let email = signUpForm.buyerEmail.value.trim().toLowerCase();
    let location = signUpForm.buyerLocation.value.trim();
    let password = signUpForm.buyerPassword.value;
    let terms = document.getElementById('buyerTerms');

    let fullNamePattern = /^[a-zA-Z][a-zA-Z ]{1,49}$/;
    let businessNamePattern = /^[a-zA-Z0-9 '&.-]{2,60}$/;
    let emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let locationPattern = /^[a-zA-Z0-9 ,.'-]{2,60}$/;
    let passwordPattern = /^.{6,}$/;
    let valid = true;

    if (!fullNamePattern.test(fullName)) {
        fullNameError.textContent = 'Enter your full name';
        valid = false;
    }
    if (!businessNamePattern.test(businessName)) {
        businessNameError.textContent = 'Enter a valid business name';
        valid = false;
    }
    if (!businessType) {
        businessTypeError.textContent = 'Select a business type';
        valid = false;
    }
    if (!emailPattern.test(email)) {
        emailError.textContent = 'Enter a valid email address';
        valid = false;
    }
    if (!locationPattern.test(location)) {
        locationError.textContent = 'Enter your business location';
        valid = false;
    }
    if (!passwordPattern.test(password)) {
        passwordError.textContent = 'Password must contain at least 6 characters';
        valid = false;
    }
    if (terms && !terms.checked) {
        businessTypeError.textContent = 'Please accept the terms and conditions';
        valid = false;
    }

    if (!valid) return;

    let allFarmers = getSavedData('Farmers', []);
    if (!Array.isArray(allFarmers)) allFarmers = [];

    let emailExists = allBuyers.some((buyer) =>
        String(buyer.email || '').trim().toLowerCase() === email
    ) || allFarmers.some((farmer) =>
        String(farmer.email || '').trim().toLowerCase() === email
    );

    if (emailExists) {
        emailError.textContent = 'An account with this email already exists';
        return;
    }

    let buyerId = Date.now();

    while (allBuyers.some((existingBuyer) =>
        String(existingBuyer.id) === String(buyerId)
    )) {
        buyerId++;
    }

    let buyer = {
    id: buyerId,
        name: fullName,
        businessName: businessName,
        businessType: businessType.value,
        email: email,
        location: location,
        password: password
    };

    allBuyers.push(buyer);
    localStorage.setItem('BuyerS', JSON.stringify(allBuyers));
    signUpForm.reset();
    alert('Your buyer account has been created. You can now log in.');
    window.location.href = 'loginpage.html';
});
