import { supabase, money, dateTime, escapeHTML } from "./supabase.js";

const grid = document.querySelector("#trips-grid");
const empty = document.querySelector("#trips-empty");
const status = document.querySelector("#trips-status");

function renderTrip(trip, user) {
  const images = [...(trip.trip_images || [])].sort((a,b) => a.position - b.position);
  const image = images[0]?.storage_path
    ? supabase.storage.from("trip-media").getPublicUrl(images[0].storage_path).data.publicUrl
    : trip.cover_image_url;
  const departures = [...(trip.departures || [])]
    .filter(item => item.status === "open" && new Date(item.departure_at) > new Date())
    .sort((a,b) => new Date(a.departure_at) - new Date(b.departure_at));
  const departureMarkup = departures.map(item => `
    <div class="trip-departure">
      <div><strong>${dateTime(item.departure_at)}</strong><small>${escapeHTML(item.meeting_point || "Consulte o embarque")}</small></div>
      <div class="trip-price"><strong>${money(item.price)}</strong><small>por pessoa</small></div>
      <label class="reserve-quantity"><span>Vagas</span><select class="reserve-seats" aria-label="Quantidade de vagas">${Array.from({length:8},(_,index)=>`<option value="${index+1}">${index+1}</option>`).join("")}</select></label><button class="button button-dark reserve-button" data-departure="${item.id}">Reservar</button>
    </div>`).join("");
  return `
    <article class="trip-card">
      <div class="trip-cover" ${image ? `style="background-image:url('${escapeHTML(image)}')"` : ""}>
        <span>${trip.category === "excursao" ? "EXCURSÃO" : trip.category.toUpperCase()}</span>
      </div>
      <div class="trip-card-body">
        <span class="trip-destination">${escapeHTML(trip.destination)}</span>
        <h3>${escapeHTML(trip.title)}</h3>
        <p>${escapeHTML(trip.description || "Confira os detalhes desta experiência com a M&V Turismo.")}</p>
        ${trip.duration_label ? `<small class="trip-duration">${escapeHTML(trip.duration_label)}</small>` : ""}
        <div class="trip-departures">${departureMarkup || '<p class="no-departure">Novas datas em breve. Consulte nossa equipe.</p>'}</div>
      </div>
    </article>`;
}

async function loadTrips() {
  const [{ data: { user } }, { data, error }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("trips").select("*, departures(*), trip_images(*)").eq("status","published").order("created_at",{ascending:false})
  ]);
  if (error) {
    status.textContent = "Não foi possível carregar as excursões agora.";
    console.error(error);
    return;
  }
  status.hidden = true;
  grid.innerHTML = (data || []).map(trip => renderTrip(trip,user)).join("");
  empty.hidden = Boolean(data?.length);
  if (user) {
    const link = document.querySelector("[data-account-link]");
    if (link) { link.textContent = "Minha conta"; link.href = "conta.html"; }
  }
  grid.querySelectorAll(".reserve-button").forEach(button => {
    button.addEventListener("click", async () => {
      button.disabled = true;
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        location.href = "login.html?next=" + encodeURIComponent("conta.html?saida=" + button.dataset.departure + "&lugares=" + button.parentElement.querySelector(".reserve-seats").value);
        return;
      }
      const { error: bookingError } = await supabase.from("bookings").insert({
        departure_id: button.dataset.departure, user_id: currentUser.id, seats: Number(button.parentElement.querySelector(".reserve-seats").value), status: "pending"
      });
      if (bookingError) {
        alert(bookingError.message.includes("vagas") ? "Não há vagas suficientes nesta saída." : "Não foi possível solicitar a reserva. " + bookingError.message);
        button.disabled = false;
        return;
      }
      location.href = "conta.html?reserva=solicitada";
    });
  });
}
loadTrips();
