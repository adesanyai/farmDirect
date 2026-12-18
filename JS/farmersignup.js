let allFarmers = getSavedData('Farmers', []);
if (!Array.isArray(allFarmers)) allFarmers = [];

let allBuyers = getSavedData('BuyerS', []);
if (!Array.isArray(allBuyers)) allBuyers = [];

let signUpForm = document.querySelector('form');
let fullNameError = document.querySelector('.fullNameError');
let farmNameError = document.querySelector('.farmNameError');
let emailError = document.querySelector('.emailError');
let locationError = document.querySelector('.locationError');
let passwordError = document.querySelector('.passwordError');
let termsError = document.querySelector('.farmersTermsError');

signUpForm.addEventListener('submit', (e) => {
    e.preventDefault();

    fullNameError.textContent = '';
    farmNameError.textContent = '';
    emailError.textContent = '';
    locationError.textContent = '';
    passwordError.textContent = '';
    if (termsError) termsError.textContent = '';

    let fullName = signUpForm.farmersFullName.value.trim();
    let farmName = signUpForm.farmersFarmName.value.trim();
    let email = signUpForm.FarmersEmail.value.trim().toLowerCase();
    let location = signUpForm.farmersLocation.value.trim();
    let password = signUpForm.FarmersPassword.value;
    let terms = document.getElementById('farmersTerms');

    let fullNamePattern = /^[a-zA-Z][a-zA-Z ]{1,49}$/;
    let farmNamePattern = /^[a-zA-Z0-9 '&.-]{2,60}$/;
    let emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let locationPattern = /^[a-zA-Z0-9 ,.'-]{2,60}$/;
    let passwordPattern = /^.{6,}$/;
    let valid = true;

    if (!fullNamePattern.test(fullName)) {
        fullNameError.textContent = 'Enter your full name';
        valid = false;
    }
    if (!farmNamePattern.test(farmName)) {
        farmNameError.textContent = 'Enter a valid farm name';
        valid = false;
    }
    if (!emailPattern.test(email)) {
        emailError.textContent = 'Enter a valid email address';
        valid = false;
    }
    if (!locationPattern.test(location)) {
        locationError.textContent = 'Enter where your farm is situated';
        valid = false;
    }
    if (!passwordPattern.test(password)) {
        passwordError.textContent = 'Password must contain at least 6 characters';
        valid = false;
    }
    if (terms && !terms.checked) {
        termsError.textContent = 'Please accept the terms and conditions';
        valid = false;
    }

    if (!valid) return;

    let emailExists = allFarmers.some((farmer) =>
        String(farmer.email || '').trim().toLowerCase() === email
    ) || allBuyers.some((buyer) =>
        String(buyer.email || '').trim().toLowerCase() === email
    );

    if (emailExists) {
        emailError.textContent = 'An account with this email already exists';
        return;
    }

let farmerId = Date.now();

while (allFarmers.some((existingFarmer) => String(existingFarmer.id) === String(farmerId))) {
    farmerId++;
}

let farmer = {
    id: farmerId,
        name: fullName,
        farmName: farmName,
        email: email,
        location: location,
        password: password
    };

    allFarmers.push(farmer);
    localStorage.setItem('Farmers', JSON.stringify(allFarmers));
    signUpForm.reset();
    alert('Your farmer account has been created. You can now log in.');
    window.location.href = 'loginpage.html';
});
