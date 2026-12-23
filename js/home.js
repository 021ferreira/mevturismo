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
        <p>${escapeHTML(trip.description || "Consulte as informações deste passeio com a MEV Turismo.")}</p>
        ${trip.duration_label ? `<small class="trip-duration">${escapeHTML(trip.duration_label)}</small>` : ""}
        <div class="trip-departures">${departureMarkup || '<p class="no-departure">Novas datas em breve. Consulte a equipe.</p>'}</div>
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
        alert(bookingError.message.includes("vagas") ? "Não há vagas suficientes para esta saída." : "Não foi possível solicitar a reserva. " + bookingError.message);
        button.disabled = false;
        return;
      }
      location.href = "conta.html?reserva=solicitada";
    });
  });
}
loadTrips();


const testimonialsGrid = document.querySelector("#testimonials-grid");
const testimonialsStatus = document.querySelector("#testimonials-status");
const testimonialsEmpty = document.querySelector("#testimonials-empty");
const testimonialForm = document.querySelector("#testimonial-form");
const testimonialLoginPrompt = document.querySelector("#testimonial-login-prompt");
const testimonialFormMessage = document.querySelector("#testimonial-form-message");

function renderTestimonial(item) {
  const photo = item.photo_url
    ? `<img class="testimonial-photo" src="${escapeHTML(item.photo_url)}" alt="Foto enviada por ${escapeHTML(item.customer_name)}" loading="lazy">`
    : "";
  return `
    <article class="testimonial-card">
      <div class="testimonial-stars" aria-label="${item.rating} de 5 estrelas">${"★".repeat(item.rating)}<span>${"☆".repeat(5-item.rating)}</span></div>
      <p class="testimonial-content">“${escapeHTML(item.content)}”</p>
      <div class="testimonial-author">${photo}<strong>${escapeHTML(item.customer_name)}</strong></div>
    </article>`;
}

async function loadTestimonials() {
  if (!testimonialsGrid || !testimonialsStatus || !testimonialsEmpty) return;
  const [{data: {user}}, {data, error}] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("testimonials").select("id,customer_name,content,rating,photo_url,created_at").eq("status","approved").order("created_at",{ascending:false})
  ]);
  if (error) {
    testimonialsStatus.textContent = "Não foi possível carregar os relatos agora.";
    console.error(error);
    return;
  }
  testimonialsStatus.hidden = true;
  testimonialsGrid.innerHTML = (data || []).map(renderTestimonial).join("");
  testimonialsEmpty.hidden = Boolean(data?.length);
  testimonialLoginPrompt.hidden = Boolean(user);
  testimonialForm.hidden = !user;
  if (user) {
    const {data: profile} = await supabase.from("profiles").select("full_name").eq("id",user.id).maybeSingle();
    if (profile?.full_name && !testimonialForm.elements.namedItem("customer_name").value) {
      testimonialForm.elements.namedItem("customer_name").value = profile.full_name;
    }
  }
}

testimonialForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const button = testimonialForm.querySelector('[type="submit"]');
  const formValue = name => testimonialForm.elements.namedItem(name);
  const {data: {user}} = await supabase.auth.getUser();
  if (!user) {
    testimonialLoginPrompt.hidden = false;
    testimonialForm.hidden = true;
    return;
  }
  button.disabled = true;
  testimonialFormMessage.hidden = true;
  let photoUrl = null;
  const photo = formValue("photo").files[0];
  if (photo) {
    if (photo.size > 5 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(photo.type)) {
      showTestimonialMessage("Envie uma imagem JPG, PNG ou WEBP de até 5 MB.", "error");
      button.disabled = false;
      return;
    }
    const extension = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
    const path = user.id + "/" + crypto.randomUUID() + "." + extension;
    const {error: uploadError} = await supabase.storage.from("relato-media").upload(path,photo,{upsert:false,contentType:photo.type});
    if (uploadError) {
      showTestimonialMessage("Não foi possível enviar a foto: " + uploadError.message, "error");
      button.disabled = false;
      return;
    }
    photoUrl = supabase.storage.from("relato-media").getPublicUrl(path).data.publicUrl;
  }
  const {error} = await supabase.from("testimonials").insert({
    user_id:user.id,
    customer_name:formValue("customer_name").value.trim(),
    content:formValue("content").value.trim(),
    rating:Number(formValue("rating").value),
    photo_url:photoUrl,
    status:"pending",
    created_by_admin:false
  });
  if (error) showTestimonialMessage("Não foi possível enviar o relato. " + error.message, "error");
  else {
    testimonialForm.reset();
    showTestimonialMessage("Relato enviado. Ele aparecerá no site depois da aprovação da equipe.", "success");
    const {data: profile} = await supabase.from("profiles").select("full_name").eq("id",user.id).maybeSingle();
    if (profile?.full_name) formValue("customer_name").value = profile.full_name;
  }
  button.disabled = false;
});

function showTestimonialMessage(message, type) {
  testimonialFormMessage.textContent = message;
  testimonialFormMessage.className = "form-message " + type;
  testimonialFormMessage.hidden = false;
}
loadTestimonials();
