import { supabase, escapeHTML } from "./supabase.js";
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
  const accountLink = document.querySelector("[data-account-link]");
  if (user && accountLink) { accountLink.textContent = "Minha conta"; accountLink.href = "/conta.html"; }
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
