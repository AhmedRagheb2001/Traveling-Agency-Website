const body = document.body;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const themeToggle = document.getElementById("themeToggle");
const menuToggle = document.getElementById("menuToggle");
const siteNav = document.getElementById("siteNav");
const siteHeader = document.querySelector(".site-header");

const AUTH_STORAGE_KEY = "wandervistaAuth";
const PUBLIC_PAGES = new Set(["signup.html", "login.html"]);

function getCurrentPage() {
  const path = window.location.pathname.split("/").pop();
  return path || "index.html";
}

function getAuthState() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.email || !parsed.token) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function isAuthenticated() {
  return Boolean(getAuthState());
}

function setAuthState(email) {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      email,
      token: `wv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    })
  );
}

function clearAuthState() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

function initAuthGate() {
  const currentPage = getCurrentPage();
  const authenticated = isAuthenticated();
  const isPublicPage = PUBLIC_PAGES.has(currentPage);

  if (!authenticated && !isPublicPage) {
    window.location.replace("signup.html");
    return;
  }

  if (authenticated && isPublicPage) {
    window.location.replace("index.html");
  }
}

if (localStorage.getItem("theme") === "dark") {
  body.classList.add("dark");
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    body.classList.toggle("dark");
    const isDark = body.classList.contains("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
  });
}

if (menuToggle && siteNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("show");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
  menuToggle.setAttribute("aria-expanded", "false");
}

document.querySelectorAll('.site-nav a[href^="#"], .site-nav a[href$=".html"]').forEach((link) => {
  link.addEventListener("click", () => {
    if (siteNav) {
      siteNav.classList.remove("show");
    }
    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });
});

function initScrollProgress() {
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.prepend(bar);

  const update = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
    bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
  };

  window.addEventListener("scroll", update, { passive: true });
  update();
}

function initHeaderScrollState() {
  if (!siteHeader) {
    return;
  }

  const update = () => {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 10);
  };

  window.addEventListener("scroll", update, { passive: true });
  update();
}

function initBackToTop() {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "back-to-top";
  btn.textContent = "↑";
  btn.setAttribute("aria-label", "Back to top");
  document.body.append(btn);

  const toggle = () => {
    btn.classList.toggle("is-visible", window.scrollY > 400);
  };

  window.addEventListener("scroll", toggle, { passive: true });
  toggle();

  btn.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion.matches ? "auto" : "smooth"
    });
  });
}

function initRevealOnScroll() {
  const reveals = document.querySelectorAll(".reveal");

  if (!reveals.length) {
    return;
  }

  if (prefersReducedMotion.matches) {
    reveals.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
  );

  reveals.forEach((el) => observer.observe(el));
}

function animateCountTo(element, target, duration) {
  const startValue = 0;
  const startTime = performance.now();

  const tick = (now) => {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / duration);
    const eased = 1 - (1 - t) ** 3;
    element.textContent = String(Math.round(startValue + (target - startValue) * eased));
    if (t < 1) {
      requestAnimationFrame(tick);
    }
  };

  requestAnimationFrame(tick);
}

function initStatCounters() {
  const statsBar = document.querySelector(".stats-bar");
  if (!statsBar) {
    return;
  }

  const values = statsBar.querySelectorAll(".stat-value[data-count]");
  if (!values.length) {
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) {
        return;
      }

      values.forEach((el) => {
        const target = Number.parseInt(el.getAttribute("data-count"), 10);
        if (Number.isNaN(target)) {
          return;
        }

        if (prefersReducedMotion.matches) {
          el.textContent = String(target);
        } else {
          animateCountTo(el, target, 1400);
        }
      });

      observer.disconnect();
    },
    { threshold: 0.35 }
  );

  observer.observe(statsBar);
}

const slides = document.querySelectorAll(".slide");
let currentSlide = 0;
const sliderDotsHost = document.getElementById("sliderDots");
const gallerySlider = document.getElementById("gallerySlider");
let autoplayId = null;

function updateDotStates() {
  if (!sliderDotsHost) {
    return;
  }

  sliderDotsHost.querySelectorAll(".slider-dot").forEach((dot, index) => {
    dot.setAttribute("aria-selected", String(index === currentSlide));
  });
}

function showSlide(index) {
  if (!slides.length) {
    return;
  }

  currentSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, slideIndex) => {
    slide.classList.toggle("active", slideIndex === currentSlide);
  });
  updateDotStates();
}

function clearSliderAutoplay() {
  if (autoplayId) {
    window.clearInterval(autoplayId);
    autoplayId = null;
  }
}

function startSliderAutoplay() {
  clearSliderAutoplay();

  if (!gallerySlider || !slides.length || prefersReducedMotion.matches) {
    return;
  }

  autoplayId = window.setInterval(() => {
    showSlide(currentSlide + 1);
  }, 5500);
}

function restartSliderAutoplay() {
  clearSliderAutoplay();
  startSliderAutoplay();
}

if (sliderDotsHost && slides.length) {
  slides.forEach((_, slideIndex) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "slider-dot";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", `Show image ${slideIndex + 1}`);
    dot.setAttribute("aria-selected", slideIndex === 0 ? "true" : "false");
    dot.addEventListener("click", () => {
      showSlide(slideIndex);
      restartSliderAutoplay();
    });
    sliderDotsHost.appendChild(dot);
  });
}

const nextSlideBtn = document.getElementById("nextSlide");
const prevSlideBtn = document.getElementById("prevSlide");

if (nextSlideBtn && prevSlideBtn && slides.length) {
  nextSlideBtn.addEventListener("click", () => {
    showSlide(currentSlide + 1);
    restartSliderAutoplay();
  });

  prevSlideBtn.addEventListener("click", () => {
    showSlide(currentSlide - 1);
    restartSliderAutoplay();
  });
}

if (gallerySlider && slides.length) {
  gallerySlider.addEventListener("mouseenter", clearSliderAutoplay);
  gallerySlider.addEventListener("mouseleave", startSliderAutoplay);
  startSliderAutoplay();
}

updateDotStates();

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderStars(count) {
  const full = "★".repeat(count);
  const empty = "☆".repeat(Math.max(0, 5 - count));
  return `${full}${empty}`;
}

function initTestimonials() {
  const mount = document.getElementById("testimonialsRoot");
  const data = window.WanderVistaSiteData;

  if (!mount || !data || !Array.isArray(data.testimonials)) {
    return;
  }

  mount.innerHTML = data.testimonials
    .map((item) => {
      const rating = Number(item.rating) || 5;
      const avatarUrl =
        item.avatar ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}&background=0c7cdb&color=ffffff&bold=true`;
      return `
        <article class="testimonial-card">
          <div class="testimonial-head">
            <img class="testimonial-avatar" src="${avatarUrl}" alt="${escapeHtml(item.name)} profile thumbnail" loading="lazy">
            <div class="testimonial-stars" aria-label="${rating} out of 5 stars">${renderStars(rating)}</div>
          </div>
          <p class="testimonial-quote">“${escapeHtml(item.quote)}”</p>
          <p class="testimonial-meta"><strong>${escapeHtml(item.name)}</strong> · ${escapeHtml(item.trip)}</p>
        </article>
      `;
    })
    .join("");
}

function initTravelPulse() {
  const mount = document.getElementById("travelPulseRoot");
  const data = window.WanderVistaSiteData;

  if (!mount || !data || !Array.isArray(data.travelPulse)) {
    return;
  }

  const rows = data.travelPulse
    .map(
      (row) => `
      <tr>
        <td>${escapeHtml(row.region)}</td>
        <td>${escapeHtml(row.trend)}</td>
        <td>${escapeHtml(row.demand)}</td>
      </tr>
    `
    )
    .join("");

  mount.innerHTML = `
    <table class="wide-table">
      <thead>
        <tr>
          <th scope="col">Region</th>
          <th scope="col">Trend note</th>
          <th scope="col">Demand signal</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function initReservationPrefill() {
  const select = document.getElementById("resPackage");
  if (!select) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const preset = params.get("package");
  const allowed = new Set(["beach", "city", "mountain", "custom"]);

  if (preset && allowed.has(preset)) {
    select.value = preset;
  }
}

function normalizeCardNumber(value) {
  return value.replace(/\s+/g, "").replace(/-/g, "");
}

function initReservationForm() {
  const form = document.getElementById("reservationForm");
  const message = document.getElementById("reservationMessage");

  if (!form || !message) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const pkg = document.getElementById("resPackage").value;
    const tier = document.getElementById("resTier").value;
    const start = document.getElementById("resStart").value;
    const end = document.getElementById("resEnd").value;
    const adults = Number(document.getElementById("resAdults").value);
    const notes = document.getElementById("resNotes").value.trim();
    const first = document.getElementById("resFirst").value.trim();
    const last = document.getElementById("resLast").value.trim();
    const email = document.getElementById("resEmail").value.trim();
    const phone = document.getElementById("resPhone").value.trim();
    const cardName = document.getElementById("resCardName").value.trim();
    const card = normalizeCardNumber(document.getElementById("resCard").value);
    const expiry = document.getElementById("resExpiry").value.trim();
    const cvc = document.getElementById("resCvc").value.trim();
    const terms = document.getElementById("resTerms").checked;

    const stop = (text) => {
      message.textContent = text;
      message.style.color = "#ef4444";
    };

    if (!pkg || !tier) {
      stop("Please choose a package and tier.");
      return;
    }

    if (!start || !end) {
      stop("Start and end dates are required.");
      return;
    }

    if (new Date(end) <= new Date(start)) {
      stop("End date must be after the start date.");
      return;
    }

    if (!Number.isFinite(adults) || adults < 1) {
      stop("At least one adult traveler is required.");
      return;
    }

    if (notes.length < 10) {
      stop("Special requests should be at least 10 characters.");
      return;
    }

    if (first.length < 2 || last.length < 2) {
      stop("Please enter your full legal name.");
      return;
    }

    if (!email.includes("@")) {
      stop("Enter a valid email address.");
      return;
    }

    if (!/^[0-9]{10,15}$/.test(phone)) {
      stop("Phone must be 10–15 digits.");
      return;
    }

    if (cardName.length < 3) {
      stop("Name on card looks too short.");
      return;
    }

    if (!/^\d{16}$/.test(card)) {
      stop("Card number must be 16 digits (demo). Try 4242424242424242.");
      return;
    }

    if (card !== "4242424242424242") {
      stop('Demo mode accepts only the test card 4242424242424242.');
      return;
    }

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) {
      stop("Expiry must be MM/YY.");
      return;
    }

    if (!/^\d{3,4}$/.test(cvc)) {
      stop("CVC must be 3 or 4 digits.");
      return;
    }

    if (!terms) {
      stop("Please accept the terms to continue.");
      return;
    }

    message.textContent =
      "Reservation captured locally — in production this would POST to a secure payments API. Reference #: WV-DEMO-" +
      String(Date.now()).slice(-6);
    message.style.color = "#16a34a";
    form.reset();
  });
}

function initLoginForm() {
  const form = document.getElementById("loginForm");
  const message = document.getElementById("loginMessage");

  if (!form || !message) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email.includes("@")) {
      message.textContent = "Use a valid-looking email.";
      message.style.color = "#ef4444";
      return;
    }

    if (password.length < 8) {
      message.textContent = "Password should be at least 8 characters.";
      message.style.color = "#ef4444";
      return;
    }

    setAuthState(email);
    message.textContent = "Authentication successful. Redirecting to home...";
    message.style.color = "#16a34a";
    window.setTimeout(() => {
      window.location.href = "index.html";
    }, 650);
  });
}

function initSignupForm() {
  const form = document.getElementById("signupForm");
  const message = document.getElementById("signupMessage");

  if (!form || !message) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const password2 = document.getElementById("signupPassword2").value;
    const terms = document.getElementById("signupTerms").checked;

    const stop = (text) => {
      message.textContent = text;
      message.style.color = "#ef4444";
    };

    if (name.length < 3) {
      stop("Full name must be at least 3 characters.");
      return;
    }

    if (!email.includes("@")) {
      stop("Enter a valid email address.");
      return;
    }

    if (!/(?=.*[A-Za-z])(?=.*\d)/.test(password)) {
      stop("Password needs both letters and numbers.");
      return;
    }

    if (password.length < 8) {
      stop("Password must be at least 8 characters.");
      return;
    }

    if (password !== password2) {
      stop("Passwords do not match.");
      return;
    }

    if (!terms) {
      stop("Please accept the demo terms.");
      return;
    }

    localStorage.setItem(
      "wandervistaRegisteredUser",
      JSON.stringify({
        name,
        email
      })
    );
    message.textContent = "Account created. Redirecting to login for authentication...";
    message.style.color = "#16a34a";
    window.setTimeout(() => {
      window.location.href = "login.html";
    }, 800);
  });
}

const faqButtons = document.querySelectorAll(".faq-question");
faqButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const faqItem = button.closest(".faq-item");
    if (!faqItem) {
      return;
    }

    const willClose = faqItem.classList.contains("active");
    document.querySelectorAll(".faq-item").forEach((item) => {
      item.classList.remove("active");
      const q = item.querySelector(".faq-question");
      if (q) {
        q.setAttribute("aria-expanded", "false");
      }
    });

    if (!willClose) {
      faqItem.classList.add("active");
      button.setAttribute("aria-expanded", "true");
    }
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") {
    return;
  }

  if (siteNav) {
    siteNav.classList.remove("show");
  }

  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", "false");
  }
});

const contactForm = document.getElementById("contactForm");
const formMessage = document.getElementById("formMessage");

if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const message = document.getElementById("message").value.trim();
    const phoneRegex = /^[0-9]{10,15}$/;

    if (name.length < 3) {
      formMessage.textContent = "Name must be at least 3 characters.";
      formMessage.style.color = "#ef4444";
      return;
    }

    if (!email.includes("@")) {
      formMessage.textContent = "Please enter a valid email address.";
      formMessage.style.color = "#ef4444";
      return;
    }

    if (!phoneRegex.test(phone)) {
      formMessage.textContent = "Phone number must be 10 to 15 digits.";
      formMessage.style.color = "#ef4444";
      return;
    }

    if (message.length < 10) {
      formMessage.textContent = "Message must be at least 10 characters.";
      formMessage.style.color = "#ef4444";
      return;
    }

    formMessage.textContent = "Thank you! Your message has been sent successfully.";
    formMessage.style.color = "#16a34a";
    contactForm.reset();
  });
}

initAuthGate();
initScrollProgress();
initHeaderScrollState();
initBackToTop();
initRevealOnScroll();
initStatCounters();
initTestimonials();
initTravelPulse();
initReservationPrefill();
initReservationForm();
initLoginForm();
initSignupForm();
