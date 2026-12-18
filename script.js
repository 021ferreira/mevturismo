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

document.querySelector("#year").textContent = new Date().getFullYear();

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    document.querySelectorAll(".filter").forEach(item => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    document.querySelectorAll(".destination-card").forEach(card => {
      card.hidden = filter !== "todos" && card.dataset.region !== filter;
    });
  });
});

const destinationInput = document.querySelector('.contact-form [name="destino"]');
document.querySelectorAll("[data-destination]").forEach(link => {
  link.addEventListener("click", () => {
    destinationInput.value = link.dataset.destination;
  });
});

const openWhatsApp = message => {
  const url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  window.open(url, "_blank", "noopener,noreferrer");
};
const formatDate = value => value ? value.split("-").reverse().join("/") : "";

document.querySelector("#quick-quote").addEventListener("submit", event => {
  event.preventDefault();
  const destination = document.querySelector("#quick-destination").value || "quero sugestões de destino";
  const date = formatDate(document.querySelector("#quick-date").value);
  const people = document.querySelector("#quick-people").value || "2";
  openWhatsApp("Olá, M&V Turismo! Gostaria de solicitar um orçamento. Destino: " + destination + (date ? ". Data prevista: " + date : "") + ". Viajantes: " + people + ".");
});

document.querySelector("#contact-form").addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const name = data.get("nome").trim();
  const destination = data.get("destino").trim();
  const message = data.get("mensagem").trim();
  openWhatsApp("Olá, M&V Turismo! Meu nome é " + name + "." + (destination ? " Tenho interesse em: " + destination + "." : "") + (message ? " " + message : ""));
});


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
    themeButton.querySelector(".theme-label").textContent = dark ? "Modo claro" : "Modo escuro";
  }
};
applyTheme(initialTheme);
themeButton?.addEventListener("click", () => {
  const next = document.body.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("mev-theme", next);
  applyTheme(next);
});
