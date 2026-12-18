let form = document.querySelector('form');
let emailError = document.querySelector('.yourEmailError');
let passwordError = document.querySelector('.yourPasswordError');
let rememberMe = document.getElementById('rememberMe');

if (localStorage.getItem('rememberedEmail')) {
    form.yourEmail.value = localStorage.getItem('rememberedEmail');
    if (rememberMe) rememberMe.checked = true;
}

let forgotPassword = document.querySelector('a[href="#"]');
if (forgotPassword) {
    forgotPassword.addEventListener('click', (event) => {
        event.preventDefault();
        passwordError.textContent = 'Password recovery is not available in this local demo. Please contact the project administrator.';
    });
}

form.addEventListener('submit', (e) => {
    e.preventDefault();

    emailError.textContent = '';
    passwordError.textContent = '';

    let email = form.yourEmail.value.trim().toLowerCase();
    let password = form.yourPassword.value;

    if (rememberMe && rememberMe.checked) {
        localStorage.setItem('rememberedEmail', email);
    }
    else {
        localStorage.removeItem('rememberedEmail');
    }

    let getFarmers = getSavedData('Farmers', []);
    let getBuyers = getSavedData('BuyerS', []);
    if (!Array.isArray(getFarmers)) getFarmers = [];
    if (!Array.isArray(getBuyers)) getBuyers = [];

    let foundFarmer = getFarmers.find((farmer) => {
        return String(farmer.email || '').trim().toLowerCase() === email &&
            farmer.password === password;
    });

    let foundBuyer = getBuyers.find((buyer) => {
        return String(buyer.email || '').trim().toLowerCase() === email &&
            buyer.password === password;
    });

    if (foundFarmer) {
        localStorage.setItem('foundFarmer', JSON.stringify(foundFarmer));
        localStorage.setItem('activeUser', JSON.stringify({
            role: 'farmer',
            id: foundFarmer.id,
            email: foundFarmer.email
        }));
        window.location.href = 'farmersdash.html';
    }
    else if (foundBuyer) {
        localStorage.setItem('foundBuyer', JSON.stringify(foundBuyer));
        localStorage.setItem('activeUser', JSON.stringify({
            role: 'buyer',
            id: foundBuyer.id,
            email: foundBuyer.email
        }));
        window.location.href = 'buyersdash.html';
    }
    else {
        emailError.textContent = 'Check your email address';
        passwordError.textContent = 'Invalid login details. Please try again.';
    }
});
