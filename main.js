// Shared navigation, scroll reveals, review controls, and local form feedback.
document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#primary-nav");
  const header = document.querySelector(".header-inner");
  const translations = window.brightPathSpanish;
  const getPreference = (key) => {
    try { return localStorage.getItem(key); }
    catch (error) { console.warn("Could not read saved preferences:", error); return null; }
  };
  const savePreference = (key, value) => {
    try { localStorage.setItem(key, value); }
    catch (error) { console.warn("Could not save preferences:", error); }
  };
  let language = getPreference("brightpath-language") === "es" ? "es" : "en";
  let theme = getPreference("brightpath-theme") === "dark" ? "dark" : "light";
  const translate = (text) => language === "es" ? (translations[text] || text) : text;

  document.querySelectorAll("option:not([value])").forEach((option) => {
    option.value = option.textContent;
  });
  const textEntries = [];
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const original = node.nodeValue;
    const text = original.trim();
    if (translations[text] && !node.parentElement.closest("script, style")) {
      textEntries.push({ node, original, text });
    }
  }
  const attributeEntries = [];
  document.querySelectorAll("[alt], [placeholder], [aria-label], meta[name='description']").forEach((element) => {
    ["alt", "placeholder", "aria-label", "content"].forEach((attribute) => {
      const original = element.getAttribute(attribute);
      if (original && translations[original] && element !== menuButton) {
        attributeEntries.push({ element, attribute, original });
      }
    });
  });

  const controls = document.createElement("div");
  controls.className = "display-controls";
  controls.innerHTML = '<button class="theme-toggle" type="button"><span aria-hidden="true"></span></button><div class="language-switch" role="group"><button type="button" data-language="en" lang="en">EN</button><button type="button" data-language="es" lang="es">ES</button></div>';
  if (header) header.insertBefore(controls, header.querySelector(".header-cta"));
  const themeButton = controls.querySelector(".theme-toggle");
  const languageGroup = controls.querySelector(".language-switch");
  const logo = header?.querySelector(".brand img");

  const updateMenuLabel = () => {
    if (menuButton) {
      menuButton.setAttribute("aria-label", translate(menuButton.getAttribute("aria-expanded") === "true" ? "Close menu" : "Open menu"));
    }
  };
  const renderPreferences = () => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = theme;
    textEntries.forEach(({ node, original, text }) => {
      node.nodeValue = original.replace(text, translate(text));
    });
    attributeEntries.forEach(({ element, attribute, original }) => {
      element.setAttribute(attribute, translate(original));
    });
    document.querySelectorAll("[data-status-message]").forEach((status) => {
      status.textContent = translate(status.dataset.statusMessage);
    });
    controls.querySelectorAll("[data-language]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.language === language));
    });
    languageGroup.setAttribute("aria-label", language === "es" ? "Idioma" : "Language");
    themeButton.setAttribute("aria-label", language === "es"
      ? (theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro")
      : (theme === "dark" ? "Switch to light mode" : "Switch to dark mode"));
    themeButton.setAttribute("aria-pressed", String(theme === "dark"));
    themeButton.querySelector("span").textContent = theme === "dark" ? "☀" : "☾";
    if (logo) logo.src = theme === "dark" ? "assets/brand-logo-footer.svg" : "assets/brand-logo.svg";
    updateMenuLabel();
  };
  controls.querySelectorAll("[data-language]").forEach((button) => {
    button.addEventListener("click", () => {
      language = button.dataset.language;
      savePreference("brightpath-language", language);
      renderPreferences();
    });
  });
  themeButton.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    savePreference("brightpath-theme", theme);
    renderPreferences();
  });
  renderPreferences();

  // Keep the mobile menu's visual and accessible states in sync.
  if (menuButton && navigation) {
    const closeMenu = () => {
      menuButton.setAttribute("aria-expanded", "false");
      updateMenuLabel();
      navigation.classList.remove("is-open");
    };

    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      updateMenuLabel();
      navigation.classList.toggle("is-open", !isOpen);
    });

    navigation.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a")) closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) closeMenu();
    });
  }

  // Framer-style fade and rise as sections enter view; content stays visible without motion support.
  const revealItems = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("motion-ready");
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  // Keep the reviews draggable on touch and provide arrow controls on larger screens.
  const reviewTrack = document.querySelector("[data-review-track]");
  const firstReview = reviewTrack?.querySelector(".review-card");
  const previousReview = document.querySelector("[data-slider-prev]");
  const nextReview = document.querySelector("[data-slider-next]");
  if (reviewTrack && firstReview && previousReview && nextReview) {
    const getStep = () => firstReview.getBoundingClientRect().width + 24;
    previousReview.addEventListener("click", () => reviewTrack.scrollBy({ left: -getStep(), behavior: "smooth" }));
    nextReview.addEventListener("click", () => reviewTrack.scrollBy({ left: getStep(), behavior: "smooth" }));
  }

  // The contact form is a prototype: validate it and explain that no data is transmitted.
  const contactForm = document.querySelector("[data-contact-form]");
  if (contactForm instanceof HTMLFormElement) {
    const status = contactForm.querySelector(".form-status");
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;
      if (status) {
        status.dataset.statusMessage = "Thanks. Your request is ready; connect a form service to receive it.";
        status.textContent = translate(status.dataset.statusMessage);
      }
      contactForm.reset();
    });
  }

  // Newsletter submission is also local-only until an email provider is connected.
  document.querySelectorAll("[data-newsletter]").forEach((form) => {
    if (!(form instanceof HTMLFormElement)) return;
    const status = form.querySelector(".newsletter-status");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      if (status) {
        status.dataset.statusMessage = "Demo only — no subscription was sent.";
        status.textContent = translate(status.dataset.statusMessage);
      }
      form.reset();
    });
  });

  document.querySelectorAll("[data-year]").forEach((year) => {
    year.textContent = String(new Date().getFullYear());
  });
});
