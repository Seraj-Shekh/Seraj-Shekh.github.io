(function () {
    'use strict';

    /* ---------- Mobile navigation ---------- */
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('nav-menu');
    var iconUse = toggle.querySelector('use');

    function setMenu(open) {
        menu.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        iconUse.setAttribute('href', open ? '#i-close' : '#i-menu');
    }
    toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); toggle.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setMenu(false); });

    /* ---------- Active section in nav ---------- */
    var links = Array.prototype.slice.call(menu.querySelectorAll('a[href^="#"]'));
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var sections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));

    function updateActive() {
        var y = window.scrollY + window.innerHeight * 0.35;
        var current = sections[0].id;
        sections.forEach(function (s) { if (s.offsetTop <= y) current = s.id; });
        if ((window.innerHeight + window.scrollY) >= document.body.scrollHeight - 4) current = 'contact';
        links.forEach(function (a) {
            var on = a === map[current];
            a.classList.toggle('active', on);
            if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
    }
    var ticking = false;
    window.addEventListener('scroll', function () {
        if (!ticking) { window.requestAnimationFrame(function () { updateActive(); ticking = false; }); ticking = true; }
    }, { passive: true });
    updateActive();

    /* ---------- Reveal on scroll ---------- */
    var reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
            });
        }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });
        reveals.forEach(function (el) { io.observe(el); });
    } else {
        reveals.forEach(function (el) { el.classList.add('is-visible'); });
    }

    /* ---------- Footer year ---------- */
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    /* ---------- Contact form (Web3Forms) ---------- */
    var form = document.getElementById('contact-form');
    if (!form || !window.fetch) return; // without JS/fetch the form posts normally

    var status = document.getElementById('form-status');
    var button = form.querySelector('button[type="submit"]');
    var label = button.querySelector('.btn-label');
    var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var rules = {
        name: function (v) { return v.trim().length >= 2 ? '' : 'Please enter your name.'; },
        email: function (v) { return emailRe.test(v.trim()) ? '' : 'Please enter a valid email address.'; },
        subject: function (v) { return v.trim().length >= 2 ? '' : 'Please add a subject.'; },
        message: function (v) { return v.trim().length >= 10 ? '' : 'Please write a message (at least 10 characters).'; }
    };

    function validateField(el) {
        var msg = rules[el.name] ? rules[el.name](el.value) : '';
        var err = document.getElementById(el.id + '-err');
        el.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (msg) el.setAttribute('aria-describedby', el.id + '-err'); else el.removeAttribute('aria-describedby');
        if (err) err.textContent = msg;
        return !msg;
    }

    Object.keys(rules).forEach(function (name) {
        var el = form.elements[name];
        el.addEventListener('blur', function () { if (el.value) validateField(el); });
        el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') validateField(el); });
    });

    function setStatus(msg, type) {
        status.textContent = msg;
        status.className = 'form-status' + (type ? ' is-' + type : '');
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        setStatus('', '');

        var firstInvalid = null;
        Object.keys(rules).forEach(function (name) {
            var el = form.elements[name];
            if (!validateField(el) && !firstInvalid) firstInvalid = el;
        });
        if (firstInvalid) { firstInvalid.focus(); return; }

        // Honeypot: silently succeed for bots without sending
        if (form.elements.botcheck.checked) { form.reset(); setStatus('Thanks! Your message has been sent.', 'success'); return; }

        var data = new FormData(form);
        data.delete('botcheck');

        button.classList.add('is-loading');
        button.disabled = true;
        label.textContent = 'Sending…';

        fetch(form.action, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: data
        })
            .then(function (res) { return res.json().then(function (json) { return { ok: res.ok, json: json }; }); })
            .then(function (r) {
                if (r.ok && r.json.success) {
                    form.reset();
                    Object.keys(rules).forEach(function (n) { form.elements[n].removeAttribute('aria-invalid'); });
                    setStatus("Thanks! Your message has been sent — I'll get back to you soon.", 'success');
                } else {
                    throw new Error((r.json && r.json.message) || 'Request failed');
                }
            })
            .catch(function () {
                setStatus('Sorry, the message could not be sent. Please try again or email me at shekhseraj1436@gmail.com.', 'error');
            })
            .finally(function () {
                button.classList.remove('is-loading');
                button.disabled = false;
                label.textContent = 'Send message';
            });
    });
})();
