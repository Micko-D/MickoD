(function () {
    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const EMAIL = 'mickodomingo16@gmail.com';

    // =========================================================
    // Theme
    // =========================================================
    const themeBtn = document.getElementById('theme-toggle');

    function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }

    function toggleTheme() {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem('theme', next); } catch (e) {}
        return next;
    }

    applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    themeBtn.addEventListener('click', toggleTheme);

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
        let saved = null;
        try { saved = localStorage.getItem('theme'); } catch (err) {}
        if (!saved) applyTheme(e.matches ? 'dark' : 'light');
    });

    // =========================================================
    // Toast + clipboard
    // =========================================================
    const toast = document.getElementById('toast');
    let toastTimer;

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 2200);
    }

    function copyEmail() {
        const done = function () { showToast('Email copied'); };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(EMAIL).then(done, fallbackCopy);
        } else {
            fallbackCopy();
        }
        function fallbackCopy() {
            const ta = document.createElement('textarea');
            ta.value = EMAIL;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            let ok = false;
            try { ok = document.execCommand('copy'); } catch (e) {}
            ta.remove();
            showToast(ok ? 'Email copied' : EMAIL);
        }
    }

    document.querySelectorAll('[data-copy]').forEach(function (btn) {
        btn.addEventListener('click', copyEmail);
    });

    // =========================================================
    // Resume as PDF
    // =========================================================
    function printResume() { window.print(); }
    document.getElementById('print-resume').addEventListener('click', printResume);

    // =========================================================
    // Smooth jump to a section (respects reduced motion)
    // =========================================================
    function goTo(id) {
        const el = document.getElementById(id);
        if (!el) return;
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', '#' + id);
    }

    // =========================================================
    // Command menu (Ctrl/Cmd + K)
    // =========================================================
    const palette = document.getElementById('palette');
    const input = document.getElementById('palette-input');
    const list = document.getElementById('palette-list');
    const empty = document.getElementById('palette-empty');
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    document.getElementById('mod-key').textContent = isMac ? '⌘' : 'Ctrl';

    const commands = [
        { group: 'Go to', label: 'Selected work', hint: 'Section', run: function () { goTo('work'); } },
        { group: 'Go to', label: 'What I do', hint: 'Section', run: function () { goTo('services'); } },
        { group: 'Go to', label: 'Experience', hint: 'Section', run: function () { goTo('experience'); } },
        { group: 'Go to', label: 'Contact', hint: 'Section', run: function () { goTo('contact'); } },
        { group: 'Actions', label: 'Copy email address', hint: EMAIL, run: copyEmail },
        { group: 'Actions', label: 'Send an email', hint: 'Opens mail app', run: function () { location.href = 'mailto:' + EMAIL; } },
        { group: 'Actions', label: 'Save resume as PDF', hint: 'Print', run: printResume },
        { group: 'Actions', label: 'Toggle light / dark mode', hint: 'Theme', run: function () { showToast(toggleTheme() === 'dark' ? 'Dark mode on' : 'Light mode on'); } },
        { group: 'Links', label: 'LinkedIn', hint: 'linkedin.com/in/mickod16', run: function () { window.open('https://www.linkedin.com/in/mickod16/', '_blank', 'noopener'); } },
        { group: 'Links', label: 'GitHub', hint: 'github.com/Micko-D', run: function () { window.open('https://github.com/Micko-D', '_blank', 'noopener'); } }
    ];

    let visible = commands;
    let active = 0;

    function render() {
        const q = input.value.trim().toLowerCase();
        visible = commands.filter(function (c) {
            return !q || (c.label + ' ' + c.group + ' ' + c.hint).toLowerCase().includes(q);
        });
        if (active >= visible.length) active = Math.max(0, visible.length - 1);

        list.innerHTML = '';
        let lastGroup = null;
        visible.forEach(function (c, i) {
            if (c.group !== lastGroup) {
                const g = document.createElement('li');
                g.className = 'palette-group';
                g.setAttribute('role', 'presentation');
                g.textContent = c.group;
                list.appendChild(g);
                lastGroup = c.group;
            }
            const li = document.createElement('li');
            li.className = 'palette-item';
            li.id = 'cmd-' + i;
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', i === active ? 'true' : 'false');
            li.innerHTML = '<span></span><span></span>';
            li.firstChild.textContent = c.label;
            li.lastChild.textContent = c.hint;
            li.addEventListener('mousemove', function () { if (active !== i) { active = i; render(); } });
            li.addEventListener('click', function () { runCommand(i); });
            list.appendChild(li);
        });
        empty.hidden = visible.length > 0;
        input.setAttribute('aria-activedescendant', visible.length ? 'cmd-' + active : '');
        const sel = document.getElementById('cmd-' + active);
        if (sel) sel.scrollIntoView({ block: 'nearest' });
    }

    function openPalette() {
        if (palette.open) return;
        input.value = '';
        active = 0;
        render();
        palette.showModal();
        input.focus();
    }

    function closePalette() { if (palette.open) palette.close(); }

    function runCommand(i) {
        const cmd = visible[i];
        if (!cmd) return;
        closePalette();
        cmd.run();
    }

    document.getElementById('palette-open').addEventListener('click', openPalette);

    document.addEventListener('keydown', function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            palette.open ? closePalette() : openPalette();
        }
    });

    input.addEventListener('input', function () { active = 0; render(); });
    input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % Math.max(visible.length, 1); render(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + visible.length) % Math.max(visible.length, 1); render(); }
        else if (e.key === 'Enter') { e.preventDefault(); runCommand(active); }
    });

    // Click on the backdrop closes the menu.
    palette.addEventListener('click', function (e) { if (e.target === palette) closePalette(); });

    // =========================================================
    // Work filters
    // =========================================================
    const filters = document.querySelectorAll('.filter');
    const cards = document.querySelectorAll('#bento .case');

    filters.forEach(function (btn) {
        btn.addEventListener('click', function () {
            const f = btn.dataset.filter;
            filters.forEach(function (b) {
                const on = b === btn;
                b.classList.toggle('is-active', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            cards.forEach(function (card) {
                const show = f === 'all' || card.dataset.type === f;
                const wasHidden = card.classList.contains('is-hidden');
                card.classList.toggle('is-hidden', !show);
                if (show && wasHidden && !reduced) {
                    card.classList.add('is-entering');
                    requestAnimationFrame(function () {
                        requestAnimationFrame(function () { card.classList.remove('is-entering'); });
                    });
                }
            });
        });
    });

    // =========================================================
    // Pointer spotlight on work cards
    // =========================================================
    if (window.matchMedia('(hover: hover)').matches) {
        cards.forEach(function (card) {
            card.addEventListener('pointermove', function (e) {
                const r = card.getBoundingClientRect();
                card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
                card.style.setProperty('--my', (e.clientY - r.top) + 'px');
            });
        });
    }

    // =========================================================
    // Count-up on the proof numbers
    // =========================================================
    const counters = document.querySelectorAll('.proof-grid dd');

    function countUp(dd) {
        const node = dd.firstChild;                 // the text node before any <span>
        if (!node || node.nodeType !== 3) return;
        const match = node.textContent.match(/^(\d+)(.*)$/);
        if (!match) return;
        const target = parseInt(match[1], 10);
        const suffix = match[2];
        const start = performance.now();
        const dur = 900;
        (function tick(now) {
            const t = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - t, 3);
            node.textContent = Math.round(target * eased) + suffix;
            if (t < 1) requestAnimationFrame(tick);
        })(start);
    }

    if (!reduced && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    countUp(entry.target);
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.6 });
        counters.forEach(function (dd) { io.observe(dd); });
    }

    // =========================================================
    // Highlight the nav link for the section on screen
    // =========================================================
    const navLinks = document.querySelectorAll('.nav a');
    const sections = Array.prototype.map.call(navLinks, function (a) {
        return document.querySelector(a.getAttribute('href'));
    }).filter(Boolean);

    if ('IntersectionObserver' in window) {
        const navIO = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                navLinks.forEach(function (a) {
                    const on = a.getAttribute('href') === '#' + entry.target.id;
                    a.classList.toggle('is-current', on);
                    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        sections.forEach(function (s) { navIO.observe(s); });
    }

    // =========================================================
    // Local time in the Philippines
    // =========================================================
    const timeEl = document.getElementById('local-time');
    if (timeEl && window.Intl) {
        const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
        function updateTime() {
            timeEl.textContent = 'Local time in Pangasinan: ' + fmt.format(new Date()) + ' (UTC+8)';
        }
        updateTime();
        timeEl.hidden = false;
        setInterval(updateTime, 30000);
    }

    // =========================================================
    // Systems panel: jump to a project card and flash it
    // =========================================================
    document.querySelectorAll('[data-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const card = document.getElementById(btn.dataset.jump);
            if (!card) return;
            // Make sure an active filter isn't hiding the card.
            if (card.classList.contains('is-hidden')) {
                const all = document.querySelector('.filter[data-filter="all"]');
                if (all) all.click();
            }
            card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
            card.classList.remove('is-flash');
            void card.offsetWidth;          // restart the animation
            card.classList.add('is-flash');
        });
    });

    // =========================================================
    // Footer year
    // =========================================================
    document.getElementById('year').textContent = new Date().getFullYear();
})();
