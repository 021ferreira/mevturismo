const WHATSAPP_NUMBER = "5521997944651";
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".nav");

function setMenuOpen(open) {
  if (!menuButton || !navigation) return;

  navigation.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
}

menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  setMenuOpen(!isOpen);
});

navigation?.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => setMenuOpen(false));
});

document.addEventListener("click", event => {
  if (!navigation?.classList.contains("open")) return;
  if (navigation.contains(event.target) || menuButton?.contains(event.target)) return;
  setMenuOpen(false);
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") setMenuOpen(false);
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 1050) setMenuOpen(false);
});

const yearElement = document.querySelector("#year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

const openWhatsApp = message => {
  const url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  window.open(url, "_blank", "noopener,noreferrer");
};

// Alternância de tema com preferência salva neste navegador.
const themeButton = document.querySelector(".theme-toggle");
const savedTheme = localStorage.getItem("mev-theme");
const initialTheme = savedTheme === "dark" || savedTheme === "light"
  ? savedTheme
  : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const applyTheme = theme => {
  document.body.dataset.theme = theme;
  const dark = theme === "dark";
  themeButton?.setAttribute("aria-pressed", String(dark));
  themeButton?.setAttribute("aria-label", dark ? "Ativar modo claro" : "Ativar modo escuro");
  if (themeButton) {
    themeButton.querySelector(".theme-icon").textContent = dark ? "☀" : "☾";
    
  }
};
applyTheme(initialTheme);
themeButton?.addEventListener("click", () => {
  const next = document.body.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("mev-theme", next);
  applyTheme(next);
});
