// Respect reduced motion and smooth scrolling options
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const smoothOptions = reduced ? { behavior: 'auto' } : { behavior: 'smooth' };

// Utilities
const safe = (selector) => document.querySelector(selector);
const safeAll = (selector) => Array.from(document.querySelectorAll(selector));

// >>> REPLACE top anchor handlers with a single delegated handler (works on mobile) <<<<
/* Smooth scrolling for nav links (works for both .nav and #navbar)
safeAll('#navbar a, .nav a, a[href^="#"]').forEach(link => {
  link.addEventListener('click', (e) => {
    const href = link.getAttribute('href') || '';
    if (!href.startsWith('#')) return; // allow external links
    e.preventDefault();
    const target = document.querySelector(href);
    if (target) target.scrollIntoView(smoothOptions);

    // close mobile nav if open
    const nav = safe('#navbar') || safe('.nav');
    if (nav) {
      nav.classList.remove('open');
      nav.classList.remove('active'); // legacy compatibility
    }
    const menuBtn = safe('#menu-btn');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  }, { passive: true });
}); */

// remove the older per-link handlers and contactBtn handler
// add delegated handler:
(function () {
  const header = safe('.site-header');
  const headerOffset = () => (header ? Math.round(header.getBoundingClientRect().height) + 8 : 80);

  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;

    ev.preventDefault();

    // close mobile nav if open
    const navEl = safe('#navbar') || safe('.nav');
    const menuBtnEl = safe('#menu-btn');
    if (navEl && (navEl.classList.contains('open') || navEl.classList.contains('active'))) {
      navEl.classList.remove('open');
      navEl.classList.remove('active');
      if (menuBtnEl) menuBtnEl.setAttribute('aria-expanded', 'false');
    }

    // scroll with header offset so the target isn't covered
    const top = target.getBoundingClientRect().top + window.pageYOffset - headerOffset();
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }, { passive: false });
})();

// Mobile menu toggle with aria and compatibility (open + active)
const menuBtn = safe('#menu-btn');
const nav = safe('#navbar') || safe('.nav');
if (menuBtn && nav) {
  menuBtn.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    // also keep legacy 'active' for older CSS references
    nav.classList.toggle('active', isOpen);
    menuBtn.setAttribute('aria-expanded', String(!!isOpen));
    if (isOpen) {
      const first = nav.querySelector('a');
      if (first) first.focus();
    }
  });
}

// Close menu on Escape and clicking outside
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (nav && (nav.classList.contains('open') || nav.classList.contains('active'))) {
      nav.classList.remove('open'); nav.classList.remove('active');
      if (menuBtn) { menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); }
    }
    // also close chat if open
    const chatPanel = safe('.chat-panel');
    const chatToggle = safe('#chat-toggle');
    if (chatPanel && chatPanel.classList.contains('open')) {
      chatPanel.classList.remove('open');
      if (chatToggle) chatToggle.setAttribute('aria-expanded', 'false');
      chatPanel.setAttribute('aria-hidden', 'true');
    }
  }
});

document.addEventListener('click', (e) => {
  const target = e.target;
  // click outside nav closes it on small screens
  if (nav && menuBtn && (nav.classList.contains('open') || nav.classList.contains('active'))) {
    if (!nav.contains(target) && !menuBtn.contains(target)) {
      nav.classList.remove('open'); nav.classList.remove('active');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  }
});

// Theme toggle (dark / light) with persistence
const themeToggle = safe('#theme-toggle');
const applyTheme = (isDark) => {
  if (isDark) {
    document.body.classList.add('dark');
  } else {
    document.body.classList.remove('dark');
  }
  try { localStorage.setItem('theme', isDark ? 'dark' : 'light'); } catch (e) {}
  // swap icons if present
  if (themeToggle) {
    const sun = themeToggle.querySelector('.icon-sun');
    const moon = themeToggle.querySelector('.icon-moon');
    if (sun) sun.style.display = isDark ? 'none' : 'inline';
    if (moon) moon.style.display = isDark ? 'inline' : 'none';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeToggle.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  }
};

// Initialize theme from localStorage or system preference
(() => {
  const stored = (() => { try { return localStorage.getItem('theme'); } catch (e) { return null; } })();
  let useDark = false;
  if (stored === 'dark') useDark = true;
  else if (stored === 'light') useDark = false;
  else useDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(useDark);
})();

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark');
    applyTheme(isDark);
  });
}

// Chat widget: open/close, send, simple bot reply
const chatToggle = safe('#chat-toggle');
const chatPanel = safe('.chat-panel');
const chatClose = safe('#chat-close');
const chatForm = safe('#chat-form');
const chatInput = safe('#chat-input');
const chatBody = safe('#chat-body');

const appendMessage = (text, sender = 'bot') => {
  if (!chatBody) return;
  const el = document.createElement('div');
  el.className = 'msg ' + (sender === 'user' ? 'user' : 'bot');
  el.textContent = text;
  chatBody.appendChild(el);
  // scroll to bottom
  chatBody.scrollTop = chatBody.scrollHeight;
};

const openChat = () => {
  if (!chatPanel) return;
  chatPanel.classList.add('open');
  chatPanel.setAttribute('aria-hidden', 'false');
  if (chatToggle) chatToggle.setAttribute('aria-expanded', 'true');
  // focus input
  setTimeout(() => { if (chatInput) chatInput.focus(); }, 120);
};

const closeChat = () => {
  if (!chatPanel) return;
  chatPanel.classList.remove('open');
  chatPanel.setAttribute('aria-hidden', 'true');
  if (chatToggle) chatToggle.setAttribute('aria-expanded', 'false');
  if (chatToggle) chatToggle.focus();
};

if (chatToggle && chatPanel) {
  chatToggle.addEventListener('click', () => {
    const opened = chatPanel.classList.toggle('open');
    chatPanel.setAttribute('aria-hidden', String(!opened));
    chatToggle.setAttribute('aria-expanded', String(opened));
    if (opened) {
      setTimeout(() => { if (chatInput) chatInput.focus(); }, 120);
    }
  });
}
if (chatClose) chatClose.addEventListener('click', closeChat);

// Simple chat send handler with simulated response
if (chatForm && chatInput && chatBody) {
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    appendMessage(text, 'user');
    chatInput.value = '';
    // simulate typing indicator
    const typing = document.createElement('div');
    typing.className = 'msg bot';
    typing.textContent = '...';
    chatBody.appendChild(typing);
    chatBody.scrollTop = chatBody.scrollHeight;

    // Simulate a reply after a short delay
    setTimeout(() => {
      typing.remove();
      // simple canned response logic
      const lower = text.toLowerCase();
      let reply = "Thanks—I'll get back to you on that.";
      if (lower.includes('hello') || lower.includes('hi')) reply = 'Hi there! How can I help with your project?';
      else if (lower.includes('project') || lower.includes('portfolio')) reply = 'I build portfolios using HTML, CSS, and JS. Which project would you like to discuss?';
      else if (lower.includes('weather')) reply = 'The Weather App uses a public API and caches results to improve performance.';
      else if (lower.includes('demo') || lower.includes('live')) reply = 'You can open the Live Demo link on each project card to see it in action.';
      appendMessage(reply, 'bot');
    }, 700 + (Math.random() * 600));
  });
}

// Set current year in footer if element exists
const yearEl = safe('#year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

// Animate skill bars (reads data-percent)
safeAll('.skill-fill').forEach(el => {
  const pct = el.getAttribute('data-percent') || el.dataset.percent || '0';
  // small delay so it animates after load
  setTimeout(() => { el.style.width = pct.endsWith('%') ? pct : pct + '%'; }, 250);
});

// Close mobile nav when viewport becomes wide (avoid stuck open after rotate)
(function () {
  const BREAKPOINT = 900;
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    // only act when crossing the breakpoint threshold
    if (lastWidth <= BREAKPOINT && w > BREAKPOINT) {
      const navEl = safe('#navbar') || safe('.nav');
      if (navEl) {
        navEl.classList.remove('open');
        navEl.classList.remove('active');
      }
      const menuBtnEl = safe('#menu-btn');
      if (menuBtnEl) menuBtnEl.setAttribute('aria-expanded', 'false');
    }
    lastWidth = w;
  }, { passive: true });
})();

/* Reveal-on-scroll using IntersectionObserver */
(function () {
  // Respect reduced motion — if user prefers reduced motion, reveal all immediately
  if (reduced) {
    safeAll('.reveal').forEach(el => el.classList.add('is-visible'));
    return;
  }

  const reveals = safeAll('.reveal');
  if (!reveals.length) return;

  // Options: trigger slightly before element fully in view
  const ioOptions = {
    root: null,
    rootMargin: '0px 0px -12% 0px',
    threshold: 0.12
  };

  // Observer callback: add is-visible when entering; remove when leaving to allow slide-out
  const io = ('IntersectionObserver' in window) ? new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const el = entry.target;
      if (entry.isIntersecting) {
        el.classList.add('is-visible');
        // optional: keep visible permanently by unobserving
        // io.unobserve(el);
      } else {
        // slide out when leaving top of viewport; keep this behavior for subtle exit
        el.classList.remove('is-visible');
      }
    });
  }, ioOptions) : null;

  if (io) {
    reveals.forEach((el, idx) => {
      // optional stagger support via data-delay attr
      const delay = idx % 3;
      if (!el.hasAttribute('data-delay')) el.setAttribute('data-delay', String(delay));
      io.observe(el);
    });
  } else {
    // fallback: no IO support - reveal all
    reveals.forEach(el => el.classList.add('is-visible'));
  }
})();
