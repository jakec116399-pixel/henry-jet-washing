// main.js — Henry's Exterior Cleaning

// Mobile menu: open/close the nav, and close it after a link is tapped
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector("#site-nav");

if (menuToggle && siteNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    siteNav.classList.toggle("is-open", !isOpen);
  });

  siteNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      siteNav.classList.remove("is-open");
    });
  });
}

// Swipeable rows (Our Work gallery, reviews): arrows move one screen at a time,
// and the counter counts screens (e.g. 1 / 6 on phones, 1 / 2 on desktop)
document.querySelectorAll("[data-carousel]").forEach((carousel) => {
  const track = carousel.querySelector("[data-carousel-track]");
  const items = track.children;
  const current = carousel.querySelector("[data-carousel-current]");
  const total = carousel.querySelector("[data-carousel-total]");
  const [prevBtn, nextBtn] = carousel.querySelectorAll(".work-arrow");

  const itemStep = () => items[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap);
  const perView = () => Math.max(1, Math.round((track.clientWidth + 1) / itemStep()));

  const update = () => {
    const pages = Math.ceil(items.length / perView());
    const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    const page = Math.round(track.scrollLeft / (itemStep() * perView())) + 1;
    total.textContent = pages;
    current.textContent = atEnd ? pages : Math.min(page, pages);
    prevBtn.disabled = track.scrollLeft <= 2;
    nextBtn.disabled = atEnd;
  };

  [prevBtn, nextBtn].forEach((btn) => {
    btn.addEventListener("click", () => {
      const left = itemStep() * perView() * Number(btn.dataset.dir);
      track.scrollBy({ left, behavior: "smooth" });
    });
  });

  track.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
});

// Cookie consent and Google Analytics.
// Analytics only loads after the visitor taps Accept. The choice is remembered on their device,
// and "Cookie settings" in the footer reopens the banner.
const GA_ID = "G-SVM5MWSPHV";
const CONSENT_KEY = "hec-cookie-consent";
const cookieBanner = document.querySelector("#cookie-banner");

const readConsent = () => {
  try {
    return localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;
  }
};

const saveConsent = (value) => {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // Storage blocked: the choice still applies for this visit
  }
};

const loadAnalytics = () => {
  window[`ga-disable-${GA_ID}`] = false;
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
};

const removeAnalytics = () => {
  window[`ga-disable-${GA_ID}`] = true;
  const host = location.hostname.replace(/^www\./, "");
  document.cookie.split(";").forEach((cookie) => {
    const name = cookie.split("=")[0].trim();
    if (name.startsWith("_ga")) {
      [host, `.${host}`, ""].forEach((domain) => {
        document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
      });
    }
  });
};

if (cookieBanner) {
  const consent = readConsent();
  if (consent === "granted") loadAnalytics();
  if (!consent) cookieBanner.hidden = false;

  cookieBanner.querySelectorAll("[data-consent]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.dataset.consent;
      saveConsent(choice);
      if (choice === "granted") loadAnalytics();
      else removeAnalytics();
      cookieBanner.hidden = true;
    });
  });

  document.querySelectorAll("[data-cookie-settings]").forEach((link) => {
    link.addEventListener("click", () => {
      cookieBanner.hidden = false;
      cookieBanner.querySelector("[data-consent]").focus();
    });
  });
}

// Quote form: send to Formspree in the background, then go to our own thank-you page.
// Without JavaScript the form still posts straight to Formspree as before.
const quoteForm = document.querySelector("#quote-form");

if (quoteForm) {
  const submitBtn = quoteForm.querySelector('button[type="submit"]');
  const errorMsg = document.querySelector("#form-error");

  const serviceError = document.querySelector("#service-error");
  const chosenServices = () =>
    [...quoteForm.querySelectorAll('input[name="service"]:checked')].map((box) => box.value);

  // "What needs cleaning?" dropdown: show the choices in the field, close on Done,
  // on a tap outside it, or with Escape
  const serviceSelect = document.querySelector("#service-select");
  const serviceValue = serviceSelect.querySelector(".multi-select-value");

  const serviceMore = serviceSelect.querySelector(".multi-select-more");

  // One or two choices: show their names. Three or more: the first name, then "+2 more" etc.
  const showChosen = () => {
    const chosen = chosenServices();
    const shown = chosen.length > 2 ? 1 : chosen.length;
    serviceValue.textContent = chosen.length
      ? chosen.slice(0, shown).join(", ")
      : serviceValue.dataset.placeholder;
    serviceValue.classList.toggle("is-empty", !chosen.length);
    serviceMore.hidden = chosen.length <= 2;
    serviceMore.textContent = `+${chosen.length - shown} more`;
  };

  const closeServiceSelect = () => {
    if (serviceSelect.open) {
      serviceSelect.open = false;
      serviceSelect.querySelector("summary").focus();
    }
  };

  // Hide the phone Call/WhatsApp bar while the list is open, so it can't cover the last options
  serviceSelect.addEventListener("toggle", () => {
    document.body.classList.toggle("is-picking-services", serviceSelect.open);
  });

  serviceSelect.querySelector(".multi-select-done").addEventListener("click", closeServiceSelect);
  serviceSelect.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeServiceSelect();
  });
  document.addEventListener("click", (event) => {
    if (serviceSelect.open && !serviceSelect.contains(event.target)) serviceSelect.open = false;
  });

  quoteForm.addEventListener("change", (event) => {
    if (event.target.name !== "service") return;
    showChosen();
    if (chosenServices().length) serviceError.hidden = true;
  });
  showChosen();

  quoteForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorMsg.hidden = true;

    // At least one "What needs cleaning?" box must be ticked
    const services = chosenServices().join(", ");
    if (!services) {
      serviceError.hidden = false;
      serviceSelect.open = true;
      quoteForm.querySelector('input[name="service"]').focus();
      return;
    }
    submitBtn.disabled = true;
    const label = submitBtn.textContent;
    submitBtn.textContent = "Sending…";

    try {
      // Send the ticked services as one line, e.g. "Window cleaning, Gutter cleaning"
      const data = new FormData(quoteForm);
      data.delete("service");
      data.set("service", services);
      const response = await fetch(quoteForm.action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(`Formspree returned ${response.status}`);
      try {
        // Lets the thank-you page count the lead once, and only after a real submission
        sessionStorage.setItem("hec-lead", services);
      } catch {
        // Storage blocked: the visitor still sees the thank-you page
      }
      window.location.href = "thank-you.html";
    } catch {
      errorMsg.hidden = false;
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  });
}

// Thank-you page: record a generate_lead event in Google Analytics (for Google Ads conversions).
// Only fires after a real submission, once per submission, and only if the visitor accepted cookies.
if (document.querySelector(".thanks")) {
  let service = null;
  try {
    service = sessionStorage.getItem("hec-lead");
    sessionStorage.removeItem("hec-lead");
  } catch {
    service = null;
  }
  if (service !== null && window.gtag) {
    window.gtag("event", "generate_lead", { form_name: "quote_request", service });
  }
}

// Keep the footer year current
const year = document.querySelector("#year");
if (year) {
  year.textContent = new Date().getFullYear();
}
