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

// Quote form: four steps, one at a time. Sends to Formspree in the background, then goes
// to our own thank-you page. Without JavaScript all steps show and it posts to Formspree.
const quoteForm = document.querySelector("#quote-form");

if (quoteForm) {
  const steps = [...quoteForm.querySelectorAll("[data-step]")];
  const stepCurrent = quoteForm.querySelector("[data-step-current]");
  const stepBar = quoteForm.querySelector("[data-step-bar]");
  const windowExtra = quoteForm.querySelector('[data-show-for="Window cleaning"]');
  const submitBtn = quoteForm.querySelector('button[type="submit"]');
  const errorMsg = document.querySelector("#form-error");
  let current = 0;

  quoteForm.classList.add("is-stepped");
  quoteForm.noValidate = true;

  const chosenServices = () =>
    [...quoteForm.querySelectorAll('input[name="service"]:checked')].map((box) => box.value);

  // Only ask "one-off or regular?" when window cleaning is ticked
  const updateExtras = () => {
    const show = chosenServices().includes("Window cleaning");
    windowExtra.hidden = !show;
    windowExtra.querySelectorAll("input").forEach((input) => {
      input.disabled = !show;
    });
  };

  const showStep = (index, moveFocus) => {
    current = index;
    steps.forEach((step, i) => step.classList.toggle("is-active", i === index));
    stepCurrent.textContent = index + 1;
    stepBar.style.width = `${((index + 1) / steps.length) * 100}%`;
    if (moveFocus) {
      const top = quoteForm.getBoundingClientRect().top;
      if (top < 0) quoteForm.scrollIntoView({ behavior: "smooth", block: "start" });
      steps[index].querySelector("legend").focus({ preventScroll: true });
    }
  };

  // Check the visible step before moving on
  const stepIsValid = (step) => {
    const error = step.querySelector(".step-error");
    let ok = true;
    if (step.querySelector('input[name="service"]')) {
      ok = chosenServices().length > 0;
    } else {
      const firstBad = [...step.querySelectorAll("input, textarea")].find(
        (field) => !field.disabled && !field.checkValidity()
      );
      ok = !firstBad;
      if (firstBad && firstBad.type !== "radio") firstBad.focus();
    }
    error.hidden = ok;
    return ok;
  };

  quoteForm.addEventListener("change", (event) => {
    if (event.target.name === "service") updateExtras();
    const error = steps[current].querySelector(".step-error");
    if (!error.hidden) stepIsValid(steps[current]);
  });

  quoteForm.querySelectorAll("[data-step-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (stepIsValid(steps[current])) showStep(current + 1, true);
    });
  });

  quoteForm.querySelectorAll("[data-step-back]").forEach((btn) => {
    btn.addEventListener("click", () => showStep(current - 1, true));
  });

  quoteForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    // Pressing Enter on an earlier step moves to the next step instead of sending
    if (current < steps.length - 1) {
      if (stepIsValid(steps[current])) showStep(current + 1, true);
      return;
    }
    if (!stepIsValid(steps[current])) return;

    errorMsg.hidden = true;
    submitBtn.disabled = true;
    const label = submitBtn.textContent;
    submitBtn.textContent = "Sending…";

    // Send the ticked services as one line, e.g. "Window cleaning, Gutter cleaning"
    const services = chosenServices().join(", ");
    const data = new FormData(quoteForm);
    data.delete("service");
    data.set("service", services);

    try {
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

  updateExtras();
  showStep(0, false);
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
