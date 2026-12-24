// =========================================================
// LUSTRO Detailing — skrypt strony (demo)
// Każdy blok poniżej robi jedną rzecz. Komentarze mówią, co.
// =========================================================

// 1) FORMULARZ: wklej tutaj klucz z https://web3forms.com (darmowy),
//    a zapytania będą przychodzić na e-mail. Pusty klucz = tryb demo (nic nie jest wysyłane).
//    Ten klucz jest publiczny z założenia (Web3Forms tak działa), więc może być w kodzie.
const WEB3FORMS_KEY = "";

// Klasa "js" włącza animacje w CSS. Bez JS treść jest po prostu widoczna.
document.documentElement.classList.add("js");

// 2) MENU NA TELEFONIE: przycisk "burger" otwiera i zamyka listę linków
const burger = document.querySelector(".burger");
const nav = document.getElementById("nav");

function setMenu(open) {
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
  nav.classList.toggle("is-open", open);
}
burger.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));

// 3) NAGŁÓWEK: po przewinięciu strony dostaje ciemniejsze tło i linię
const header = document.querySelector(".header");
const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 10);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// 4) ANIMACJE: elementy z klasą "reveal" pojawiają się, gdy wjadą na ekran
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

// 5) SUWAK PRZED/PO: pozycja suwaka (0–100) zapisuje się do zmiennej CSS --pos
document.querySelectorAll(".ba").forEach((ba) => {
  const range = ba.querySelector(".ba__range");
  const update = () => ba.style.setProperty("--pos", range.value + "%");
  range.addEventListener("input", update);
  update();
});

// 6) GALERIA: kliknięcie w zdjęcie otwiera je w dużym oknie
const lightbox = document.querySelector(".lightbox");
const lbImg = lightbox.querySelector("img");
const lbClose = lightbox.querySelector(".lightbox__close");
let lastFocused = null;

document.querySelectorAll(".gallery__item").forEach((item) => {
  item.addEventListener("click", () => {
    lastFocused = item;
    lbImg.src = item.dataset.full;
    lbImg.alt = item.querySelector("img").alt;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden"; // blokuje przewijanie strony pod oknem
    lbClose.focus();
  });
});

function closeLightbox() {
  lightbox.hidden = true;
  lbImg.removeAttribute("src");
  document.body.style.overflow = "";
  if (lastFocused) lastFocused.focus();
}
lbClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
});

// 7) FORMULARZ
const form = document.getElementById("contact-form");
const field = (name) => form.querySelector(`[name="${name}"]`);
const statusEl = form.querySelector(".form__status");

// Przyciski "Wybieram" w cenniku od razu wybierają pakiet w formularzu
document.querySelectorAll("[data-service]").forEach((btn) => {
  btn.addEventListener("click", () => { field("service").value = btn.dataset.service; });
});

// Nie można wybrać daty z przeszłości
const now = new Date();
now.setMinutes(now.getMinutes() - now.getTimezoneOffset()); // poprawka na strefę czasową
field("date").min = now.toISOString().slice(0, 10);

// Pokazuje lub czyści komunikat błędu pod polem
function setError(input, message = "") {
  const wrap = input.closest(".field, .check");
  let err = wrap.querySelector(".field__error");
  if (!err) {
    err = document.createElement("small");
    err.className = "field__error";
    wrap.appendChild(err);
  }
  err.textContent = message;
  wrap.classList.toggle("is-invalid", Boolean(message));
  input.setAttribute("aria-invalid", message ? "true" : "false");
}

// Polski numer: 9 cyfr, opcjonalnie +48 na początku. Spacje i myślniki są ignorowane.
const PHONE_RE = /^(\+?48)?\d{9}$/;

function validate() {
  let ok = true;
  const name = field("name");
  const phone = field("phone");
  const consent = field("consent");

  if (name.value.trim().length < 2) { setError(name, "Podaj imię."); ok = false; }
  else setError(name);

  const digits = phone.value.replace(/[\s\-()]/g, "");
  if (!PHONE_RE.test(digits)) { setError(phone, "Podaj poprawny numer, np. 600 123 456."); ok = false; }
  else setError(phone);

  if (!consent.checked) { setError(consent, "Zaznacz zgodę, abyśmy mogli oddzwonić."); ok = false; }
  else setError(consent);

  return ok;
}

// Po pierwszej próbie wysłania błędy znikają na bieżąco, gdy użytkownik poprawia pola
let triedSubmit = false;
form.addEventListener("input", () => { if (triedSubmit) validate(); });
form.addEventListener("change", () => { if (triedSubmit) validate(); });

form.addEventListener("submit", async (e) => {
  e.preventDefault(); // nie przeładowuj strony
  triedSubmit = true;
  statusEl.className = "form__status";
  statusEl.textContent = "";

  if (!validate()) {
    form.querySelector('[aria-invalid="true"]').focus();
    return;
  }
  if (field("botcheck").checked) return; // pole-pułapka zaznaczone = bot

  const button = form.querySelector('button[type="submit"]');
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Wysyłanie…";

  try {
    if (WEB3FORMS_KEY) {
      // Prawdziwa wysyłka: Web3Forms przekazuje dane na Twój e-mail
      const data = new FormData(form);
      data.append("access_key", WEB3FORMS_KEY);
      data.append("subject", "Nowe zapytanie ze strony — LUSTRO Detailing");
      const res = await fetch("https://api.web3forms.com/submit", { method: "POST", body: data });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Błąd wysyłki");
    } else {
      // Tryb demo: udajemy wysyłkę, nic nie opuszcza przeglądarki
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    form.reset();
    triedSubmit = false;
    statusEl.classList.add("is-success");
    statusEl.textContent = WEB3FORMS_KEY
      ? "Dziękujemy! Oddzwonimy w ciągu godziny (pn–sob)."
      : "Dziękujemy! (Tryb demo — wiadomość nie została wysłana.)";
  } catch (err) {
    statusEl.classList.add("is-error");
    statusEl.textContent = "Nie udało się wysłać. Zadzwoń: +48 48 000 00 00.";
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
});

// 8) Aktualny rok w stopce
document.getElementById("year").textContent = new Date().getFullYear();
