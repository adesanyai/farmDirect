// JavaScript for the homepage contact form.

function setupContactForm() {
    let contactForm = document.querySelector('.contact_form');
    if (!contactForm) return;

    contactForm.addEventListener('submit', (event) => {
        event.preventDefault();

        let name = document.getElementById('contactName').value.trim();
        let email = document.getElementById('contactEmail').value.trim();
        let subject = document.getElementById('contactSubject').value;
        let message = document.getElementById('contactMessage').value.trim();
        let valid = true;

        document.querySelector('.contactNameError').textContent = '';
        document.querySelector('.contactEmailError').textContent = '';
        document.querySelector('.contactSubjectError').textContent = '';
        document.querySelector('.contactMessageError').textContent = '';
        document.querySelector('.contactSuccess').textContent = '';

        if (name.length < 2) {
            document.querySelector('.contactNameError').textContent = 'Please enter your name';
            valid = false;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            document.querySelector('.contactEmailError').textContent = 'Please enter a valid email';
            valid = false;
        }
        if (!subject) {
            document.querySelector('.contactSubjectError').textContent = 'Please choose a topic';
            valid = false;
        }
        if (message.length < 5) {
            document.querySelector('.contactMessageError').textContent = 'Please enter a message';
            valid = false;
        }

        if (!valid) return;

        let messages = getSavedData('contactMessages', []);
        if (!Array.isArray(messages)) messages = [];
        messages.push({
            id: Date.now(),
            name: name,
            email: email,
            subject: subject,
            message: message,
            createdAt: new Date().toISOString()
        });

        if (saveData('contactMessages', messages)) {
            contactForm.reset();
            document.querySelector('.contactSuccess').textContent = 'Your message has been saved. This demo does not send emails.';
        }
        else {
            document.querySelector('.contactSuccess').textContent = 'Could not save your message in this browser.';
        }
    });
}

document.addEventListener('DOMContentLoaded', setupContactForm);
