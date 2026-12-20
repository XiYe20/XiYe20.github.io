(() => {
  const THEME_KEY = "xilog-theme";
  const LANG_KEY = "xilog-lang";
  const root = document.documentElement;

  /* ---------- Theme Toggle (Light / Dark) ---------- */
  const applyTheme = (theme) => {
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  };

  const savedTheme = (() => {
    try {
      return window.localStorage.getItem(THEME_KEY);
    } catch {
      return null;
    }
  })();

  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark");
  }

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = root.classList.contains("dark") ? "light" : "dark";
      applyTheme(next);
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage errors in restricted contexts.
      }
    });
  });

  /* ---------- Bilingual Toggle (EN / 中文) ---------- */
  const getInitialLang = () => {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    if (urlLang === "en" || urlLang === "zh") return urlLang;

    try {
      const stored = window.localStorage.getItem(LANG_KEY);
      if (stored === "en" || stored === "zh") return stored;
    } catch {
      // Ignore storage errors.
    }
    return "en";
  };

  const updatePageTitle = (lang) => {
    const titleEn = document.body.dataset.titleEn;
    const titleZh = document.body.dataset.titleZh;
    if (lang === "zh" && titleZh) {
      document.title = titleZh;
    } else if (lang === "en" && titleEn) {
      document.title = titleEn;
    }
  };

  const syncInternalLinks = (lang) => {
    document.querySelectorAll("a[data-keep-lang]").forEach((link) => {
      const base = link.dataset.baseHref || link.getAttribute("href").split("?")[0];
      link.dataset.baseHref = base;
      link.setAttribute("href", `${base}?lang=${lang}`);
    });
  };

  const applyLang = (lang, persist = true) => {
    const normalized = lang === "zh" ? "zh" : "en";
    root.setAttribute("data-active-lang", normalized);
    root.setAttribute("lang", normalized === "zh" ? "zh-CN" : "en");

    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      const isActive = btn.dataset.setLang === normalized;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    updatePageTitle(normalized);
    syncInternalLinks(normalized);

    if (persist) {
      try {
        window.localStorage.setItem(LANG_KEY, normalized);
      } catch {
        // Ignore storage errors.
      }
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", normalized);
        window.history.replaceState({}, "", url.toString());
      } catch {
        // Ignore history errors on file:// origins.
      }
    }
  };

  /* ---------- KaTeX Auto-Render ---------- */
  const renderMath = () => {
    if (typeof window.renderMathInElement !== "function") return;
    window.renderMathInElement(document.body, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false },
      ],
      throwOnError: false,
      strict: "ignore",
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
    });
  };

  // Render math across both EN and ZH subtrees before hiding inactive language
  // so every equation is pre-typeset and language switches are instantaneous.
  renderMath();
  applyLang(getInitialLang(), false);

  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetLang = btn.dataset.setLang;
      applyLang(targetLang, true);
    });
  });

  /* ---------- Copy Code / BibTeX Buttons ---------- */
  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      const text = target.textContent.trim();
      const orig = btn.textContent;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        const lang = root.getAttribute("data-active-lang");
        btn.textContent = lang === "zh" ? "已复制" : "Copied";
        window.setTimeout(() => {
          btn.textContent = orig;
        }, 1800);
      } catch {
        btn.textContent = "Error";
        window.setTimeout(() => {
          btn.textContent = orig;
        }, 1800);
      }
    });
  });

  /* ---------- Scroll to Top ---------- */
  const topBtn = document.getElementById("top-link");
  if (topBtn) {
    const onScroll = () => {
      topBtn.classList.toggle("is-visible", window.scrollY > 420);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    topBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
})();
