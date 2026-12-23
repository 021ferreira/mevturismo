const WHATSAPP_NUMBER = "5521997944651";
const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".nav");

menuButton?.addEventListener("click", () => {
  const opened = navigation.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(opened));
  menuButton.setAttribute("aria-label", opened ? "Fechar menu" : "Abrir menu");
});
navigation?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  navigation.classList.remove("open");
  menuButton?.setAttribute("aria-expanded", "false");
  menuButton?.setAttribute("aria-label", "Abrir menu");
}));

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
