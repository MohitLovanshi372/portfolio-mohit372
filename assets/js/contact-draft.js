/* GitHub Pages does not execute PHP. Prepare a real email draft, not a fake success message. */
(() => {
  const form = document.getElementById('portfolio-contact-form');
  if (!form) return;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const status = document.getElementById('contact-form-status');
    const email = document.getElementById('portfolio-contact-email')?.textContent.trim();
    if (!email || !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)) {
      status.textContent = 'Contact email is unavailable. Use the social links.';
      return;
    }
    const data = new FormData(form);
    const body = `Name: ${data.get('name')}\nEmail: ${data.get('email')}\n\n${data.get('message')}`;
    status.textContent = 'Email draft requested. Review it and press Send in your email app.';
    location.href = 'mailto:' + email + '?subject=' + encodeURIComponent(data.get('subject')) + '&body=' + encodeURIComponent(body);
  });
})();
