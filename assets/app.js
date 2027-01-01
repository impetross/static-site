// ==========================================================================
//  صفحه‌ی شخصی مهدی — تعامل‌های سبک و بدون کتابخانه
// ==========================================================================
(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ------------------------------------------------------------------------
  // ۱) تم روشن / تیره
  // ------------------------------------------------------------------------
  const themeToggle = document.getElementById("themeToggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const THEME_COLORS = { light: "#FDF8FF", dark: "#131118" };

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeMeta) themeMeta.setAttribute("content", THEME_COLORS[theme] || THEME_COLORS.light);
    if (themeToggle) themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  }

  let currentTheme = root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  applyTheme(currentTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      currentTheme = currentTheme === "dark" ? "light" : "dark";
      applyTheme(currentTheme);
      try {
        localStorage.setItem("theme", currentTheme);
      } catch (e) {
        /* ignore */
      }
    });
  }

  // اگر کاربر تم را دستی انتخاب نکرده، تغییر تم سیستم را دنبال کن
  if (window.matchMedia) {
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = function (e) {
      let saved = null;
      try {
        saved = localStorage.getItem("theme");
      } catch (err) {}
      if (!saved) {
        currentTheme = e.matches ? "dark" : "light";
        applyTheme(currentTheme);
      }
    };
    if (systemDark.addEventListener) systemDark.addEventListener("change", onSystemChange);
    else if (systemDark.addListener) systemDark.addListener(onSystemChange);
  }

  // ------------------------------------------------------------------------
  // ۲) نوار پیشرفت اسکرول
  // ------------------------------------------------------------------------
  const progressBar = document.querySelector(".scroll-progress");

  // ------------------------------------------------------------------------
  // ۳) پارالاکس عناصر تزئینی و تصویر هیرو
  // ------------------------------------------------------------------------
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));

  // ------------------------------------------------------------------------
  // ۴) حرکت افقی کارت‌های شبکه‌های اجتماعی با اسکرول
  // ------------------------------------------------------------------------
  const strip = document.getElementById("socialStrip");
  const track = document.getElementById("socialTrack");
  const socialIcons = track ? Array.from(track.querySelectorAll(".social-icon")) : [];

  // ------------------------------------------------------------------------
  // ۵) ظاهر شدن نرم عناصر (Reveal)
  // ------------------------------------------------------------------------
  const revealEls = Array.from(document.querySelectorAll(".reveal"));

  function initReveal() {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) {
        el.classList.add("in");
      });
      return;
    }

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealEls.forEach(function (el) {
      io.observe(el);
    });
  }

  // ------------------------------------------------------------------------
  // ۶) فعال کردن لینک ناوبری مربوط به بخشی که در دید است
  // ------------------------------------------------------------------------
  const navLinks = Array.from(document.querySelectorAll(".nav a"));
  const navSections = navLinks
    .map(function (link) {
      const id = link.getAttribute("href");
      if (!id || id.charAt(0) !== "#") return null;
      const section = document.querySelector(id);
      return section ? { link: link, section: section } : null;
    })
    .filter(Boolean);

  function updateNavSpy() {
    if (navSections.length === 0) return;
    const marker = (window.scrollY || 0) + (window.innerHeight || 1) * 0.35;
    let active = null;
    navSections.forEach(function (item) {
      const top = item.section.getBoundingClientRect().top + (window.scrollY || 0);
      if (top <= marker) active = item;
    });
    navSections.forEach(function (item) {
      item.link.classList.toggle("active", active !== null && item.section === active.section);
    });
  }

  // ------------------------------------------------------------------------
  // حلقه‌ی اصلی اسکرول (با requestAnimationFrame برای روان بودن)
  // ------------------------------------------------------------------------
  let ticking = false;

  function updateOnScroll() {
    ticking = false;
    const vh = window.innerHeight || 1;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

    // نوار پیشرفت
    if (progressBar) {
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBar.style.transform = "scaleX(" + progress + ")";
    }

    updateNavSpy();

    if (reduceMotion.matches) return;

    // پارالاکس
    parallaxEls.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      const speed = parseFloat(el.getAttribute("data-parallax")) || 0;
      const offsetFromCenter = rect.top + rect.height / 2 - vh / 2;
      const shift = -offsetFromCenter * speed;
      el.style.setProperty("--py", shift.toFixed(2) + "px");
    });

    // کارت‌های شبکه‌های اجتماعی: با اسکرول در طول صفحه افقی جابه‌جا می‌شن
    if (strip && track) {
      const rect = strip.getBoundingClientRect();
      const total = rect.height + vh;
      // ۰ وقتی نوار تازه از پایین وارد شده، ۱ وقتی از بالا خارج شده
      const p = Math.min(1, Math.max(0, (vh - rect.top) / total));
      const maxShift = Math.max(0, track.scrollWidth - strip.clientWidth);
      const x = -p * maxShift;
      track.style.transform = "translate3d(" + x.toFixed(2) + "px, 0, 0)";

      // چرخش خیلی ملایم آیکون‌ها هم‌زمان با اسکرول
      const spin = (p - 0.5) * 16; // حدود ۸- تا ۸+ درجه
      socialIcons.forEach(function (icon, i) {
        const dir = i % 2 === 0 ? 1 : -1;
        icon.style.setProperty("--spin", (spin * dir).toFixed(2));
      });
    }
  }

  function requestScrollUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);

  initReveal();
  updateOnScroll();
})();
