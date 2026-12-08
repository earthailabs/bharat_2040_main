(function () {
  const form = document.getElementById('join-form');
  const err = document.getElementById('err');
  const ok = document.getElementById('ok');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const name = form.name.value.trim();
    const phone = form.phone.value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    const conditions = [...form.querySelectorAll('input[name=condition]:checked')].map((x) => x.value);

    if (!name) return fail('Please write your name.', form.name);
    if (!/^[6-9]\d{9}$/.test(phone)) return fail('Please write a 10 digit mobile number.', form.phone);
    if (!conditions.length) return fail('Please choose at least one option. You can choose "Not sure".');

    const entry = { name, phone, conditions, submittedAt: new Date().toISOString() };
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
      if (!res.ok) throw new Error(String(res.status));
      const saved = await res.json();
      if (saved.ok !== true) throw new Error('not saved');
      document.getElementById('ok-name').textContent = name;
      form.hidden = true;
      ok.classList.add('show');
      ok.scrollIntoView({ block: 'center' });
    } catch (_) {
      fail('Sorry, we could not save this right now. Please call us on 93500 19794.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Register';
    }
  });

  function fail(msg, field) {
    err.textContent = msg;
    if (field) field.focus();
  }
})();
