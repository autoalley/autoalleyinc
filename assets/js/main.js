(function () {
  // Active nav
  const path = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  document.querySelectorAll("[data-nav]").forEach(a => {
    const href = (a.getAttribute("href") || "").toLowerCase();
    if (href === path) a.classList.add("active");
  });

  // Year
  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  // Prefill schedule from query params
  const params = new URLSearchParams(location.search);
  const loc = params.get("location");
  const svc = params.get("service");

  const locEl = document.getElementById("location");
  const svcEl = document.getElementById("service");
  if (locEl && loc) locEl.value = loc;
  if (svcEl && svc) svcEl.value = svc;

  // FAQ accordion
  document.querySelectorAll(".faq-q").forEach(btn => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      if (!item) return;
      item.classList.toggle("open");
    });
  });

  // Gallery lightbox
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  const lbTitle = document.getElementById("lightboxTitle");
  let lbItems = [];
  let lbIndex = 0;

  function openLb(index) {
    if (!lb || !lbImg) return;
    lbIndex = index;
    const it = lbItems[lbIndex];
    if (!it) return;
    lbImg.src = it.src;
    if (lbTitle) lbTitle.textContent = it.title || "";
    lb.classList.add("open");
  }
  function closeLb() {
    if (!lb) return;
    lb.classList.remove("open");
  }
  function nextLb(step) {
    if (!lbItems.length) return;
    lbIndex = (lbIndex + step + lbItems.length) % lbItems.length;
    openLb(lbIndex);
  }

  document.querySelectorAll("[data-gallery]").forEach((g) => {
    const thumbs = g.querySelectorAll("[data-full]");
    thumbs.forEach((t, i) => {
      t.addEventListener("click", () => {
        lbItems = Array.from(thumbs).map(el => ({
          src: el.getAttribute("data-full"),
          title: el.getAttribute("data-title") || ""
        }));
        openLb(i);
      });
    });
  });

  if (lb) {
    lb.addEventListener("click", (e) => {
      if (e.target === lb) closeLb();
    });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowRight") nextLb(1);
      if (e.key === "ArrowLeft") nextLb(-1);
    });
    const prev = document.getElementById("lbPrev");
    const next = document.getElementById("lbNext");
    const close = document.getElementById("lbClose");
    prev && prev.addEventListener("click", () => nextLb(-1));
    next && next.addEventListener("click", () => nextLb(1));
    close && close.addEventListener("click", closeLb);
  }

  // Animated stats count-up
  const stats = document.querySelectorAll("[data-count]");
  if (stats.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const to = parseInt(el.getAttribute("data-count"), 10) || 0;
        const suffix = el.getAttribute("data-suffix") || "";
        const dur = 900; // ms
        const start = performance.now();

        function tick(now) {
          const t = Math.min(1, (now - start) / dur);
          const cur = Math.floor(to * (0.2 + 0.8 * t));
          el.textContent = cur.toLocaleString() + suffix;
          if (t < 1) requestAnimationFrame(tick);
          else el.textContent = to.toLocaleString() + suffix;
        }

        requestAnimationFrame(tick);
        io.unobserve(el);
      });
    }, { threshold: 0.35 });

    stats.forEach(s => io.observe(s));
  }
})();

/* =========================
   Mobile Menu (MOBILE ONLY)
   Works with:
   .menu-btn
   #mobileMenu.mobile-menu
   .menu-close
   [data-menu-close] (overlay + close button)
   .mobile-nav a
   Uses CSS class: .is-open
   ========================= */
document.addEventListener("DOMContentLoaded", () => {
  const btn = document.querySelector(".menu-btn");
  const menu = document.getElementById("mobileMenu");
  if (!btn || !menu) return;

  const closeTriggers = menu.querySelectorAll("[data-menu-close], .menu-close");
  const navLinks = menu.querySelectorAll(".mobile-nav a[href]");

  // Only allow menu behavior when hamburger is actually visible (mobile breakpoint)
  const isMobileUI = () => window.getComputedStyle(btn).display !== "none";

  const openMenu = () => {
    if (!isMobileUI()) return; // don't affect desktop
    menu.classList.add("is-open");
    btn.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-hidden", "false");
    document.body.classList.add("menu-open");
  };

  const closeMenu = () => {
    menu.classList.remove("is-open");
    btn.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    document.body.classList.remove("menu-open");
  };

  btn.addEventListener("click", () => {
    const expanded = btn.getAttribute("aria-expanded") === "true";
    expanded ? closeMenu() : openMenu();
  });

  closeTriggers.forEach(el => el.addEventListener("click", closeMenu));
  navLinks.forEach(a => a.addEventListener("click", closeMenu));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });

  // Safety: if someone rotates to desktop while menu open, close it
  window.addEventListener("resize", () => {
    if (!isMobileUI()) closeMenu();
  });
});

// =========================
// Call dropdowns (supports header + mobilebar)
// remembers selection + auto-highlight
// =========================
document.addEventListener("DOMContentLoaded", () => {
  const wraps = Array.from(document.querySelectorAll(".call-dropdown"));
  if (!wraps.length) return;

  const getGuess = (wrap) => {
    const saved = localStorage.getItem("aa_call_loc");
    const pageDefault = wrap.dataset.default || "arcade";
    const url = (location.pathname + location.search).toLowerCase();
    let guess = pageDefault;
    if (url.includes("marilla")) guess = "marilla";
    if (url.includes("arcade")) guess = "arcade";
    return saved || guess;
  };

  const closeAll = () => {
    wraps.forEach(w => {
      w.classList.remove("open");
      const b = w.querySelector(".call-toggle");
      b && b.setAttribute("aria-expanded", "false");
    });
  };

  wraps.forEach((wrap) => {
    const btn = wrap.querySelector(".call-toggle");
    const items = Array.from(wrap.querySelectorAll(".call-item"));
    if (!btn || !items.length) return;

    const setPrimary = (loc) => {
      items.forEach(a => a.classList.toggle("is-primary", a.dataset.loc === loc));
    };

    setPrimary(getGuess(wrap));

    const open = () => {
      closeAll();
      wrap.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
    };

    const close = () => {
      wrap.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    };

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      wrap.classList.contains("open") ? close() : open();
    });

    items.forEach(a => {
      a.addEventListener("click", () => {
        const loc = a.dataset.loc;
        if (loc) localStorage.setItem("aa_call_loc", loc);
        wraps.forEach(w => {
          const its = Array.from(w.querySelectorAll(".call-item"));
          its.forEach(x => x.classList.toggle("is-primary", x.dataset.loc === loc));
        });
        closeAll();
      });
    });
  });

  document.addEventListener("click", () => closeAll());
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAll();
  });
  window.addEventListener("resize", () => closeAll());
});





// Scroll reveal animation
const revealEls = document.querySelectorAll(".reveal");

const revealObserver = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting){
      entry.target.classList.add("show");
      revealObserver.unobserve(entry.target);
    }
  });
},{threshold:0.2});

revealEls.forEach(el=>revealObserver.observe(el));




// =========================
// Smooth page transitions
// =========================
(function(){
  // Fade-in on load
  document.addEventListener("DOMContentLoaded", () => {
    document.body.classList.remove("is-leaving");
  });

  // Fade-out on internal nav clicks
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;

    const href = a.getAttribute("href");
    if (!href) return;

    // ignore anchors, tel, mail, new tabs, external links
    const isAnchor = href.startsWith("#");
    const isSpecial = href.startsWith("tel:") || href.startsWith("mailto:");
    const newTab = a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

    if (isAnchor || isSpecial || newTab) return;

    // if it's an absolute URL, only fade if same-origin
    let url;
    try { url = new URL(href, location.href); } catch { return; }
    const sameOrigin = url.origin === location.origin;
    if (!sameOrigin) return;

    e.preventDefault();
    document.body.classList.add("is-leaving");

    setTimeout(() => {
      location.href = url.href;
    }, 160);
  });
})();



