/* ============ AGRISENSE AI — Auth logic (demo) ============ */

(function () {
  document.addEventListener('DOMContentLoaded', function () {
    refreshIcons();

    const loginForm = document.getElementById('loginForm');
    const email = document.getElementById('loginEmail');
    const password = document.getElementById('loginPassword');

    if (getSessionUser()) {
      window.location.href = 'dashboard.html';
      return;
    }

    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const emailValue = email.value.trim();
      const passwordValue = password.value;
      let ok = setInvalid(email, emailValue.length === 0);
      ok = setInvalid(password, passwordValue.length === 0) && ok;
      if (!ok) {
        toast('Please enter an email and password', 'error');
        return;
      }

      const namePart = emailValue.split('@')[0].replace(/[._-]+/g, ' ').trim();
      const name = namePart || 'Farmer';
      AS.set('session', {
        id: 'u-' + Date.now(),
        name: name,
        email: emailValue,
        location: '',
        phone: ''
      });
      toast('Welcome, ' + name + '!');
      setTimeout(function () { window.location.href = 'dashboard.html'; }, 500);
    });

    document.querySelectorAll('.auth-form input').forEach(function (input) {
      input.addEventListener('input', function () { setInvalid(input, false); });
    });
  });
})();
