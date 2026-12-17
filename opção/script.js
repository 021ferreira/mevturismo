// Troque pelo número real da agência (formato: 55 + DDD + número, só dígitos).
const WHATS = "5521997944651";

const DEST = [
  {n:"Cristo e Pão de Açúcar",r:"rio",d:"Dia inteiro com trem do Corcovado e bondinho.",a:"#106078",b:"#2f9e7a"},
  {n:"Ilha Grande",r:"rio",d:"Travessia de barco, trilhas e praias.",a:"#0b7a8f",b:"#4fb0cc"},
  {n:"Porto de Galinhas",r:"nordeste",d:"Piscinas naturais e praias de Pernambuco.",a:"#e8a317",b:"#106078"},
  {n:"Jericoacoara",r:"nordeste",d:"Dunas, lagoas e pôr do sol no Ceará.",a:"#d98a12",b:"#0a3340"},
  {n:"Gramado e Canela",r:"sul",d:"Serra gaúcha, chocolate e clima de montanha.",a:"#3b6f5a",b:"#0a3340"},
  {n:"Florianópolis",r:"sul",d:"Praias, trilhas e gastronomia na ilha.",a:"#106078",b:"#7fc4b0"},
  {n:"Buenos Aires",r:"internacional",d:"Tango, cafés e compras a poucas horas do Rio.",a:"#4f6d9a",b:"#0a3340"},
  {n:"Lisboa e Porto",r:"internacional",d:"Roteiro de cidades históricas em Portugal.",a:"#e8a317",b:"#a6481f"}
];
const $ = s => document.querySelector(s);
const cards = $("#cards"), sel = $("#q-dest");

cards.innerHTML = DEST.map(x => `
  <article class="card" data-r="${x.r}">
    <div class="ph" style="--a:${x.a};--b:${x.b}"><span>${x.n}</span></div>
    <div class="body"><h3>${x.n}</h3><p>${x.d}</p>
      <a class="go" href="#contato" data-pick="${x.n}">Pedir orçamento</a></div>
  </article>`).join("");
sel.innerHTML = '<option value="">Ainda não sei, quero sugestões</option>' + DEST.map(x => `<option>${x.n}</option>`).join("");

document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".tabs button").forEach(o => o.setAttribute("aria-pressed", o === b));
  document.querySelectorAll(".card").forEach(c => c.hidden = b.dataset.f !== "todos" && c.dataset.r !== b.dataset.f);
}));

cards.addEventListener("click", e => {
  const a = e.target.closest("[data-pick]");
  if (a) document.querySelector('#full [name="dest"]').value = a.dataset.pick;
});

const open = text => window.open(`https://wa.me/${WHATS}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
const fmt = d => d ? d.split("-").reverse().join("/") : "";

$("#quick").addEventListener("submit", e => {
  e.preventDefault();
  const dest = sel.value || "ainda não defini o destino";
  const data = fmt($("#q-data").value);
  open(`Olá, M&V Turismo! Quero um orçamento: ${dest}${data ? ", ida em " + data : ""}, para ${$("#q-pax").value} pessoa(s).`);
});

$("#full").addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target);
  open(`Olá, M&V Turismo! Meu nome é ${f.get("nome")}. ${f.get("dest") ? "Tenho interesse em: " + f.get("dest") + ". " : ""}${f.get("msg") || ""}`.trim());
});
