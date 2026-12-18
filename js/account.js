import { supabase, money, dateTime, requireUser, showMessage, escapeHTML } from "./supabase.js";

const user = await requireUser();
if (user) {
  const profileResult = await supabase.from("profiles").select("*").eq("id",user.id).single();
  const profile = profileResult.data || {};
  document.querySelector("#profile-name").value = profile.full_name || user.user_metadata?.full_name || "";
  document.querySelector("#profile-phone").value = profile.phone || user.user_metadata?.phone || "";
  document.querySelector("#profile-email").value = user.email || "";

  document.querySelector("#profile-form").addEventListener("submit", async event => {
    event.preventDefault();
    const { error } = await supabase.from("profiles").update({
      full_name: document.querySelector("#profile-name").value.trim(),
      phone: document.querySelector("#profile-phone").value.trim()
    }).eq("id",user.id);
    showMessage(document.querySelector("#profile-message"), error?.message || "Dados atualizados.", error ? "error" : "success");
  });

  document.querySelector("#signout").addEventListener("click", async () => {
    await supabase.auth.signOut();
    location.href = "index.html";
  });

  const params = new URLSearchParams(location.search);
  if (params.get("reserva") === "solicitada") showMessage(document.querySelector("#account-message"), "Solicitação de reserva enviada! A equipe poderá confirmar os detalhes com você.", "success");
  if (params.get("saida")) {
    const departureId = params.get("saida");
    const { error } = await supabase.from("bookings").insert({ departure_id: departureId, user_id: user.id, seats: Math.min(8, Math.max(1, Number(params.get("lugares") || 1))), status: "pending" });
    if (error) showMessage(document.querySelector("#account-message"), error.message, "error");
    else showMessage(document.querySelector("#account-message"), "Solicitação de reserva enviada!", "success");
    history.replaceState({}, "", "conta.html");
  }

  const { data: bookings, error } = await supabase.from("bookings")
    .select("id,seats,status,created_at,departures(departure_at,return_at,price,meeting_point,trips(title,destination))")
    .eq("user_id",user.id).order("created_at",{ascending:false});
  const list = document.querySelector("#booking-list");
  if (error) list.innerHTML = '<p class="no-departure">Não foi possível carregar suas reservas.</p>';
  else if (!bookings?.length) list.innerHTML = '<p class="no-departure">Você ainda não tem reservas. Confira as próximas excursões no site.</p>';
  else list.innerHTML = bookings.map(item => `
    <article class="booking-card">
      <div><span class="trip-destination">${escapeHTML(item.departures?.trips?.destination || "")}</span><h3>${escapeHTML(item.departures?.trips?.title || "Viagem M&V")}</h3>
      <p>${item.departures?.departure_at ? dateTime(item.departures.departure_at) : ""} · ${item.seats} pessoa(s)</p>
      <strong>${money(item.departures?.price * item.seats)}</strong></div>
      <div class="booking-actions"><span class="status-pill ${item.status}">${({pending:"Aguardando confirmação",confirmed:"Confirmada",cancelled:"Cancelada"})[item.status]}</span>
      ${item.status === "pending" ? `<button class="text-button cancel-booking" data-id="${item.id}">Cancelar solicitação</button>` : ""}</div>
    </article>`).join("");
  list.querySelectorAll(".cancel-booking").forEach(button => button.addEventListener("click", async () => {
    if (!confirm("Deseja cancelar esta solicitação?")) return;
    const { error } = await supabase.from("bookings").update({status:"cancelled"}).eq("id",button.dataset.id);
    if (error) alert(error.message); else location.reload();
  }));
}
