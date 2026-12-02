/* ============================================================
   Sidhant Ravi - Portfolio Script  (v3 - bugfix pass)
   Fixes vs v2:
   - Theme toggle button actually wired (click + Enter/Space)
   - Effective-theme logic handles system preference + stored override
   - Orb delay capped at 8s so background appears quickly
   - Pointer glow delegated to ALL cards/buttons, not just tilt cards
   ============================================================ */

class PortfolioApp {
  constructor() {
    this.roles = [
      "Computer Science Undergraduate",
      "System Performance Engineer",
      "Graphics Programming Enthusiast",
      "Performance Optimization Researcher",
    ];

    this.currentRoleIndex = 0;
    this.currentCharIndex = 0;
    this.isDeleting = false;
    this.typingSpeed = 100;
    this.deletingSpeed = 50;
    this.pauseTime = 2000;


    this.prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    this.init();
  }


  /* ---------------- Scroll-freeze experiment (d) ---------------- */
  setupScrollFreeze() {
    if (this.prefersReducedMotion) return;
    // Touch devices: freezing orbs mid-flight during slow continuous
    // touch-scrolling looks like the bubbles dying - keep them alive.
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let scrollTimer = null;
    window.addEventListener(
      "scroll",
      () => {
        document.documentElement.classList.add("is-scrolling");
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(
          () => document.documentElement.classList.remove("is-scrolling"),
          120
        );
      },
      { passive: true }
    );
  }

  /* ---------------- Section pre-render (kill entry spikes) ---------------- */
  setupSectionPrerender() {
    const sections = document.querySelectorAll(".section");
    if (!("IntersectionObserver" in window) || !sections.length) return;

    // Fire ~one viewport BEFORE the section is reachable: the paint
    // burst then happens offscreen, so visible frames stay flat.
    const early = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-near");
            early.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "100% 0px 100% 0px" }
    );

    sections.forEach((s) => early.observe(s));
  }
  /* ---------------- Accurate hash landing (cross-page anchors) ----------------
     Arriving at /#projects from a subpage: the browser anchors the jump
     before content-visibility sections have real sizes (offscreen ones
     are 900px placeholders), so every offset below them is wrong and
     the visitor lands mid-section. Fix: render ALL sections first, then
     re-anchor once layout is real. */
  setupHashLanding() {
    if (!location.hash || location.hash.length < 2) return;
    const target = document.querySelector(location.hash);
    if (!target) return;

    document
      .querySelectorAll(".section")
      .forEach((s) => s.classList.add("is-near"));

    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const headerHeight =
          document.querySelector(".header")?.offsetHeight || 0;
        window.scrollTo(0, Math.max(0, target.offsetTop - headerHeight - 20));
        // Landing complete: clean the address bar back to the bare
        // domain - arriving via /#about should leave no trace.
        history.replaceState(null, "", location.pathname);
      })
    );
  }

  init() {
    this.setupTheme();
    this.setupThemeToggle();
    this.setupMobileNav();
    this.setupKeyboardShortcuts();
    this.createFloatingOrbs();
    this.startTypingAnimation();
    this.setupButtonHandlers();
    this.setupPointerGlow();
    this.setupTiltCards();
    this.setupSmoothScrolling();
    this.setupScrollAnimations();
    this.setupParallaxEffects();
    this.setupScrollHeaderEffect();
    this.setupLogoInteraction();
    this.setupActiveNavHighlight();
    this.setupTitleParallax();
    this.setupHeroIntro();
    this.setupAccessibilityExtras();
    this.setupPerformanceGuards();
    this.setupScrollFreeze();
    this.setupSectionPrerender();
    this.setupHashLanding();
  }

  /* ---------------- Theme engine ---------------- */

  getEffectiveTheme() {
    const attr = document.documentElement.getAttribute("data-color-scheme");
    if (attr === "light" || attr === "dark") return attr;
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }

  setupTheme() {
    // Restore a stored manual preference (anti-flash script also does
    // this before CSS paints, this is a safety net).
    const stored = this.getStoredTheme();
    if (stored) {
      document.documentElement.setAttribute("data-color-scheme", stored);
    } else {
      // First visit: follow the OS preference so light-OS users
      // get light mode instead of falling into dark defaults.
      const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
      document.documentElement.setAttribute("data-color-scheme", prefersLight ? "light" : "dark");
    }

    // If the visitor never picked a theme manually, follow the OS and
    // clear any stale attribute so the CSS media query drives it.
    const mediaQuery = window.matchMedia("(prefers-color-scheme: light)");
    const applySystemTheme = () => {
      if (!this.getStoredTheme()) {
        document.documentElement.setAttribute(
          "data-color-scheme",
          mediaQuery.matches ? "light" : "dark"
        );
      }
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", applySystemTheme);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(applySystemTheme);
    }
  }

  getStoredTheme() {
    try {
      return localStorage.getItem("sr-theme");
    } catch {
      return null;
    }
  }

  toggleTheme() {
    const next = this.getEffectiveTheme() === "light" ? "dark" : "light";

    document.documentElement.setAttribute("data-color-scheme", next);
    try {
      localStorage.setItem("sr-theme", next);
    } catch {
      /* storage unavailable - session-only theme */
    }

    // Feedback pulse on the toggle button
    const themeToggle = document.getElementById("themeToggle");
    if (themeToggle) {
      themeToggle.style.transform = "scale(1.15)";
      setTimeout(() => (themeToggle.style.transform = ""), 200);
    }
  }

  setupThemeToggle() {
    const themeToggle = document.getElementById("themeToggle");
    if (!themeToggle) return;

    themeToggle.addEventListener("click", () => this.toggleTheme());

    themeToggle.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.toggleTheme();
      }
    });
  }

  /* ---------------- Mobile navigation ---------------- */

  setupMobileNav() {
    const toggle = document.querySelector(".nav__toggle");
    const menu = document.querySelector(".nav__menu");
    if (!toggle || !menu) return;

    const closeMenu = () => {
      toggle.setAttribute("aria-expanded", "false");
      menu.classList.remove("is-open");
    };

    toggle.addEventListener("click", () => {
      const isOpen = menu.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    menu.addEventListener("click", (e) => {
      if (e.target.closest(".nav__link")) closeMenu();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
  }

  /* ---------------- Keyboard shortcuts & toast ---------------- */

setupKeyboardShortcuts() {
    document.addEventListener("keydown", (e) => {
      const isTypingTarget =
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.isContentEditable;

      // "T" toggles theme
      if (
        e.key.toLowerCase() === "t" &&
        !e.ctrlKey && !e.metaKey && !e.altKey &&
        !isTypingTarget
      ) {
        e.preventDefault();
        this.toggleTheme();
        return;
      }

      // Ctrl/Cmd + D toggles theme
      if (e.key.toLowerCase() === "d" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.toggleTheme();
      }
    });
  }

  /* ---------------- Floating glass orbs ---------------- */

  createFloatingOrbs() {
    if (this.prefersReducedMotion) return;

    const layer1 = document.getElementById("orbsLayer1");
    const layer2 = document.getElementById("orbsLayer2");
    if (!layer1 || !layer2) return;

    layer1.replaceChildren();
    layer2.replaceChildren();

    this.createOrbLayer(layer1, 10, "orb");
    this.createOrbLayer(layer2, 7, "orb orb-secondary");
  }

  createOrbLayer(container, count, className) {
    // Steady-stream scheduling: each orb launches at (i / count) of the
    // cycle, so the population is spread evenly across time and the
    // stream never gaps. Only size/position/drift stay random.
    const duration = 24; // seconds for one full rise
    const stagger = duration / count;

    for (let i = 0; i < count; i++) {
      const orb = document.createElement("div");
      orb.className = className;

      // Bias toward medium/large: sqrt curve pushes draws up the range,
      // so small orbs become the minority instead of uniform-frequency.
      const size = 34 + Math.pow(Math.random(), 0.68) * 86;
      orb.style.width = `${size}px`;
      orb.style.height = `${size}px`;
      orb.style.left = `${Math.random() * 100}%`;

      orb.style.animationDelay = `${(i * stagger).toFixed(2)}s`;
      orb.style.animationDuration = `${duration}s`;
      orb.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 90}px`);

      container.appendChild(orb);
    }
  }

  /* ---------------- Typing animation ---------------- */

  startTypingAnimation() {
    const typingElement = document.getElementById("typingText");
    if (!typingElement) return;

    if (this.prefersReducedMotion) {
      typingElement.textContent = this.roles[0];
      return;
    }

    const typeText = () => {
      const currentRole = this.roles[this.currentRoleIndex];

      if (this.isDeleting) {
        typingElement.textContent = currentRole.substring(
          0,
          this.currentCharIndex - 1
        );
        this.currentCharIndex--;

        if (this.currentCharIndex === 0) {
          this.isDeleting = false;
          this.currentRoleIndex =
            (this.currentRoleIndex + 1) % this.roles.length;
          setTimeout(typeText, this.typingSpeed);
        } else {
          setTimeout(typeText, this.deletingSpeed);
        }
      } else {
        typingElement.textContent = currentRole.substring(
          0,
          this.currentCharIndex + 1
        );
        this.currentCharIndex++;

        if (this.currentCharIndex === currentRole.length) {
          this.isDeleting = true;
          setTimeout(typeText, this.pauseTime);
        } else {
          setTimeout(typeText, this.typingSpeed);
        }
      }
    };

    setTimeout(typeText, 1000);
  }

  /* ---------------- Hero buttons ---------------- */

  setupButtonHandlers() {
    document.querySelector(".btn--primary")
      ?.addEventListener("click", () => this.smoothScrollTo("#projects"));
    document.querySelector(".btn--secondary")
      ?.addEventListener("click", () => this.smoothScrollTo("#contact"));
  }

  /* ---------------- Pointer glow (all cards + buttons) ---------------- */

  static get GLOW_TARGETS() {
    return ".card, .mini-project, .pointer-glow-btn, .social-link";
  }

  setupPointerGlow() {
    const targets = PortfolioApp.GLOW_TARGETS;

    document.addEventListener("pointermove", (e) => {
      const host = e.target.closest?.(targets);
      if (!host) return;

      const rect = host.getBoundingClientRect();
      const xPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const yPercent = ((e.clientY - rect.top) / rect.height) * 100;

      host.style.setProperty("--glow-x", `${xPercent}%`);
      host.style.setProperty("--glow-y", `${yPercent}%`);
      host.style.setProperty("--glow-opacity", "0.45");
    });

    // Fade the glare out when the pointer leaves the element entirely
    document.addEventListener("pointerout", (e) => {
      const host = e.target.closest?.(targets);
      if (host && !host.contains(e.relatedTarget)) {
        host.style.setProperty("--glow-opacity", "0");
      }
    });
  }

  /* ---------------- Steam-style tilt (PROJECTS ONLY) ---------------- */

  setupTiltCards() {
    // Touch devices have no hover: skip tilt/glare wiring.
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    if (this.prefersReducedMotion) return;

    document.querySelectorAll(".tilt-card").forEach((card) => {
      const MAX_TILT = 12; // corners full tilt, edge midpoints half, center none
      let rect = null;     // cached on enter: re-measuring mid-tilt caused oscillation
      let raf = null;
      let targetX = 0, targetY = 0, curX = 0, curY = 0;

      const applyFrame = () => {
        curX += (targetX - curX) * 0.2;
        curY += (targetY - curY) * 0.2;

        card.style.setProperty("--tilt-x", curX.toFixed(2) + "deg");
        card.style.setProperty("--tilt-y", curY.toFixed(2) + "deg");

        if (Math.abs(targetX - curX) + Math.abs(targetY - curY) > 0.02) {
          raf = requestAnimationFrame(applyFrame);
        } else {
          raf = null;
        }
      };

      card.addEventListener("pointerenter", () => {
        rect = card.getBoundingClientRect();
        card.classList.add("is-tilting");
        card.style.setProperty("--tilt-scale", "1.03");
      });

      card.addEventListener("pointermove", (e) => {
        if (!rect) rect = card.getBoundingClientRect();

        // clamp to 0..1 so edges of a rotated card cannot overshoot
        const px = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
        const py = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);

        targetY = (px - 0.5) * 2 * MAX_TILT;
        targetX = -(py - 0.5) * 2 * MAX_TILT;

        if (!raf) raf = requestAnimationFrame(applyFrame);
      });

      card.addEventListener("pointerleave", () => {
        rect = null;
        targetX = 0;
        targetY = 0;
        card.style.setProperty("--tilt-scale", "1");
        if (!raf) raf = requestAnimationFrame(applyFrame);
      });
    });
  }
  /* ---------------- Smooth scrolling ---------------- */

  smoothScrollTo(selector) {
    const target = document.querySelector(selector);
    if (!target) return;

    if (this.prefersReducedMotion) {
      target.scrollIntoView();
      return;
    }

    // Touch devices: browser-native smooth scroll runs on the compositor
    // and glides at the display's refresh rate; a JS rAF animation does
    // not. Falls through to the custom easing only on pointer devices.
    if (window.matchMedia("(pointer: coarse)").matches) {
      this._autoScrolling = true;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => {
        this._autoScrolling = false;
        window.dispatchEvent(new Event("scroll"));
      }, 700);
      return;
    }

    const headerHeight = document.querySelector(".header")?.offsetHeight || 0;
    const targetPosition = target.offsetTop - headerHeight - 20;
    const startPosition = window.pageYOffset;
    const distance = targetPosition - startPosition;
    const duration = Math.abs(distance) > 1000 ? 1200 : 800;
    let start = null;

    const easeInOutQuart = (t) =>
      t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t;

    this._autoScrolling = true;
    const step = (now) => {
      if (start === null) start = now;
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      window.scrollTo(0, startPosition + distance * easeInOutQuart(progress));
      if (elapsed < duration) {
        requestAnimationFrame(step);
      } else {
        this._autoScrolling = false;
        window.dispatchEvent(new Event("scroll"));
      }
    };

    requestAnimationFrame(step);
  }

  setupSmoothScrolling() {
    // Wire EVERY same-page anchor (nav links, hero buttons, contact links).
    // Links that navigate to other pages are left completely alone.
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href") || "";
        if (href.length < 2) return;
        e.preventDefault();
        this.smoothScrollTo(href === "#home" ? "body" : href);
        // Keep the address bar clean: same-page anchors never belong in it.
        history.replaceState(null, "", location.pathname);
      });
    });
  }

  /* ---------------- Scroll-driven effects ---------------- */

  setupScrollAnimations() {
    const animated = document.querySelectorAll(
      ".animate-slide-up, .animate-fade-up, .animate-zoom-in, .animate-stagger-up"
    );

    if (!("IntersectionObserver" in window)) {
      animated.forEach((el) => el.classList.add("animate-in"));
      return;
    }

    const delayFor = (el) => {
      if (el.classList.contains("animate-slide-up")) return 150;
      if (el.classList.contains("animate-zoom-in")) return 350;
      if (el.classList.contains("animate-fade-up")) return 250;
      if (el.classList.contains("animate-stagger-up")) return 400;
      return 0;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          setTimeout(() => el.classList.add("animate-in"), delayFor(el));
          observer.unobserve(el);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
    );

    animated.forEach((el) => observer.observe(el));
  }

  setupParallaxEffects() {
    if (this.prefersReducedMotion) return;
    // Touch devices: screen-fixed orbs; parallax drift against touch
    // scrolling reads as downward sinking, especially in the hero.
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const layer1 = document.getElementById("orbsLayer1");
    const layer2 = document.getElementById("orbsLayer2");
    if (!layer1 || !layer2) return;

    // Cache offsets once (scrollHeight queries force layout; never call
    // them inside the scroll callback). Use visualViewport for accurate
    // reading without triggering style/layout synchronously.
    let ticking = false;
    let lastScrolled = -1;
    const parallax = () => {
      const scrolled = window.pageYOffset;
      if (scrolled === lastScrolled) { ticking = false; return; }
      lastScrolled = scrolled;
      // Pure transform writes: compositor-only, no layout/paint invalidation
      layer1.style.transform = `translate3d(0, ${(scrolled * -0.25).toFixed(1)}px, 0)`;
      layer2.style.transform = `translate3d(0, ${(scrolled * -0.08).toFixed(1)}px, 0)`;
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(parallax);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  setupScrollHeaderEffect() {
    const header = document.querySelector(".header");
    if (!header) return;

    let ticking = false;
    const update = () => {
      header.classList.toggle("is-scrolled", window.pageYOffset > 10);
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  setupActiveNavHighlight() {
    const links = document.querySelectorAll(".nav__link");
    const sections = Array.from(document.querySelectorAll("main[id], section[id]"));
    if (!links.length || !sections.length) return;

    // Cross-page links: underline whichever page the visitor is on
    const page = (location.pathname.split("/").pop() || "").replace(/\.html$/, "") || "index";
    links.forEach((l) => {
      const href = l.getAttribute("href") || "";
      if (href && !href.includes("#")) {
        const clean = href.replace(/^\/+/, "").replace(/\.html$/, "");
        l.classList.toggle("nav__link--active", clean === page);
      }
    });

    // Same-page anchors get scroll-spy; subpages have none, so stop here
    if (![...links].some((l) => (l.getAttribute("href") || "").startsWith("#"))) return;

    const pick = () => {
      // While an automated smooth-scroll is in flight the viewport sweeps
      // past intermediate sections - do not underline them mid-flight.
      if (this._autoScrolling) return;
      const probe = window.pageYOffset + window.innerHeight * 0.35;
      let currentId = sections[0].id;

      for (const s of sections) {
        if (s.offsetTop <= probe) currentId = s.id;
      }

      const atBottom =
        window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4;
      if (atBottom) currentId = sections[sections.length - 1].id;

      links.forEach((l) => {
        l.classList.toggle("nav__link--active", l.getAttribute("href") === "#" + currentId);
      });
    };

    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick, { passive: true });
    pick();
  }

  setupTitleParallax() {
    if (this.prefersReducedMotion) return;

    const titles = Array.from(document.querySelectorAll(".section__title"));
    if (!titles.length) return;

    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      titles.forEach((t) => {
        const r = t.getBoundingClientRect();
        // -0.5..0.5 as the title crosses the viewport; 0 = centered
        const progress = (r.top + r.height / 2 - vh / 2) / vh;
        t.style.setProperty("--title-parallax", (progress * -14).toFixed(2) + "px");
      });
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          requestAnimationFrame(update);
          ticking = true;
        }
      },
      { passive: true }
    );
    update();
  }

  setupHeroIntro() {
    if (this.prefersReducedMotion) return;
    document.body.classList.add("pre-intro");
    // double rAF guarantees the pre-intro styles paint before boot
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.body.classList.remove("pre-intro");
        document.body.classList.add("is-booted");
      })
    );
  }
  /* ---------------- Logo ---------------- */

  setupLogoInteraction() {
    const logo = document.querySelector(".logo-text");
    if (!logo) return;

    logo.addEventListener("click", (e) => {
      const href = logo.closest("a")?.getAttribute("href") || "";
      const page = (location.pathname.split("/").pop() || "").replace(/\.html$/, "") || "index";

      if (href === "index.html" && page === "index.html") {
        e.preventDefault();
        logo.style.transform = "scale(0.92)";
        setTimeout(() => (logo.style.transform = ""), 150);
        this.smoothScrollTo("body");
      }
    });
  }

  /* ---------------- Accessibility ---------------- */

  setupAccessibilityExtras() {
    const skipLink = document.createElement("a");
    skipLink.href = "#home";
    skipLink.textContent = "Skip to main content";
    skipLink.className = "skip-link";
    document.body.insertBefore(skipLink, document.body.firstChild);

    const liveRegion = document.createElement("div");
    liveRegion.id = "live-region";
    liveRegion.className = "sr-only";
    liveRegion.setAttribute("aria-live", "polite");
    liveRegion.setAttribute("aria-atomic", "true");
    document.body.appendChild(liveRegion);

    if (!("IntersectionObserver" in window)) return;

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.intersectionRatio < 0.5) return;
          const title = entry.target.querySelector(".section__title");
          if (title) liveRegion.textContent = `Entered ${title.textContent} section`;
        });
      },
      { threshold: 0.5 }
    );

    document.querySelectorAll(".section").forEach((s) =>
      sectionObserver.observe(s)
    );
  }

  /* ---------------- Performance guards ---------------- */

  setupPerformanceGuards() {
    // Only rebuild orbs on real resizes (orientation change / window resize).
    // Mobile browsers fire "resize" whenever the URL bar hides/shows during
    // scrolling; rebuilding orbs then restarts every animation mid-scroll.
    let resizeTimer;
    let lastWidth = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth === lastWidth) return; // height-only change: URL bar
      lastWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this.createFloatingOrbs(), 250);
    });

    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) {
      document.documentElement.style.setProperty("--duration-normal", "150ms");
      document.documentElement.style.setProperty("--duration-fast", "100ms");
    }
  }
}

/* ---------------- Bootstrap ---------------- */

let portfolioApp;

document.addEventListener("DOMContentLoaded", () => {
  portfolioApp = new PortfolioApp();

  if ("ontouchstart" in window) {
    document.body.classList.add("touch-device");
  }
});

// Double-tap focus guard on touch devices
let lastTapTime = 0;
document.addEventListener(
  "touchend",
  (e) => {
    const now = Date.now();
    if (now - lastTapTime > 0 && now - lastTapTime < 500) {
      e.target.blur?.();
    }
    lastTapTime = now;
  },
  { passive: true }
);

