(() => {
  const form = document.getElementById('contact-form');
  const {email, subject, message} = form.elements;
  message.addEventListener('input', () => message.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!message.value.trim()) {
      message.setCustomValidity('Tuliskan pesan Anda terlebih dahulu.');
      message.reportValidity();
      return;
    }
    const body = 'Email untuk balasan: ' + email.value + '\r\n\r\n' +
      message.value.trim().replace(/\r?\n/g, '\r\n');
    const draft = form.action + '?subject=' + encodeURIComponent(subject.value) +
      '&body=' + encodeURIComponent(body);
    window.location.href = draft;
  });
})();
