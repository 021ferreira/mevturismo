import { supabase, money, dateTime, requireAdmin, showMessage, escapeHTML } from "./supabase.js";

const user = await requireAdmin();
if (user) {
  const superAdminPanel = document.querySelector("#admin-management-panel");
  if (user.app_metadata?.role === "super_admin" && superAdminPanel) {
    superAdminPanel.hidden = false;
    const adminAddForm = document.querySelector("#admin-add-form");
    const adminManagementMessage = document.querySelector("#admin-management-message");
    adminAddForm.addEventListener("submit", async event => {
      event.preventDefault();
      const submitButton = adminAddForm.querySelector('[type="submit"]');
      submitButton.disabled = true;
      adminManagementMessage.hidden = true;
      const email = adminAddForm.elements.namedItem("email").value.trim().toLowerCase();
      const { data, error } = await supabase.functions.invoke("add-admin", { body: { email } });
      if (error) {
        let detail = error.message || "Não foi possível adicionar o administrador.";
        try {
          const payload = await error.context?.json();
          if (payload?.error) detail = payload.error;
        } catch {}
        showMessage(adminManagementMessage, detail, "error");
      } else if (data?.success) {
        showMessage(adminManagementMessage, data.message || "Administrador adicionado.", "success");
        adminAddForm.reset();
      } else {
        showMessage(adminManagementMessage, data?.error || "Não foi possível adicionar o administrador.", "error");
      }
      submitButton.disabled = false;
    });
  }

  const form = document.querySelector("#trip-form");
  const field = name => form.elements.namedItem(name);
  const message = document.querySelector("#admin-message");
  let editingId = null;
  const list = document.querySelector("#admin-trip-list");

  async function loadAdminData() {
    const [{data: trips,error: tripError},{data: bookings,error: bookingError}] = await Promise.all([
      supabase.from("trips").select("*,departures(*),trip_images(*)").order("created_at",{ascending:false}),
      supabase.from("bookings").select("id,seats,status,created_at,profiles!bookings_user_profile_fkey(full_name,phone),departures(departure_at,price,trips(title,destination))").order("created_at",{ascending:false})
    ]);
    if (tripError) showMessage(message,tripError.message,"error");
    if (bookingError) showMessage(message,bookingError.message,"error");
    list.innerHTML = (trips || []).map(trip => `
      <article class="admin-trip-row">
        <div><span class="trip-destination">${escapeHTML(trip.category)} · ${escapeHTML(trip.destination)}</span><h3>${escapeHTML(trip.title)}</h3>
        <small>${trip.departures?.length || 0} saída(s) · ${({draft:"Rascunho",published:"Publicado",archived:"Arquivado"})[trip.status]}</small></div>
        <div class="admin-row-actions"><button class="text-button edit-trip" data-id="${trip.id}">Editar</button><button class="text-button toggle-trip" data-id="${trip.id}" data-status="${trip.status}">${trip.status === "published" ? "Arquivar" : "Publicar"}</button></div>
      </article>`).join("") || '<p class="no-departure">Nenhuma viagem cadastrada.</p>';

    list.querySelectorAll(".edit-trip").forEach(button => button.addEventListener("click", () => {
      const trip = trips.find(item => item.id === button.dataset.id);
      editingId = trip.id;
      field("title").value = trip.title;
      field("slug").value = trip.slug;
      field("category").value = trip.category;
      field("destination").value = trip.destination;
      field("description").value = trip.description || "";
      field("duration_label").value = trip.duration_label || "";
      field("cover_image_url").value = trip.cover_image_url || "";
      field("status").value = trip.status;
      field("departure_at").value = trip.departures?.[0]?.departure_at ? new Date(new Date(trip.departures[0].departure_at).getTime()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16) : "";
      field("return_at").value = trip.departures?.[0]?.return_at ? new Date(new Date(trip.departures[0].return_at).getTime()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16) : "";
      field("meeting_point").value = trip.departures?.[0]?.meeting_point || "";
      field("price").value = trip.departures?.[0]?.price ?? "";
      field("capacity").value = trip.departures?.[0]?.capacity ?? 1;
      field("departure_id").value = trip.departures?.[0]?.id || "";
      document.querySelector("#trip-form-title").textContent = "Editar viagem";
      window.scrollTo({top:0,behavior:"smooth"});
    }));
    list.querySelectorAll(".toggle-trip").forEach(button => button.addEventListener("click", async () => {
      const status = button.dataset.status === "published" ? "archived" : "published";
      const {error} = await supabase.from("trips").update({status}).eq("id",button.dataset.id);
      if (error) alert(error.message); else loadAdminData();
    }));

    const bookingList = document.querySelector("#admin-booking-list");
    bookingList.innerHTML = (bookings || []).map(item => `
      <article class="admin-trip-row">
        <div><span class="trip-destination">${escapeHTML(item.profiles?.full_name || "Cliente")} · ${escapeHTML(item.profiles?.phone || "Sem telefone")}</span>
        <h3>${escapeHTML(item.departures?.trips?.title || "Viagem")} — ${escapeHTML(item.departures?.trips?.destination || "")}</h3>
        <small>${item.departures?.departure_at ? dateTime(item.departures.departure_at) : ""} · ${item.seats} vaga(s) · ${money(item.departures?.price * item.seats)}</small></div>
        <div class="admin-row-actions"><span class="status-pill ${item.status}">${({pending:"Pendente",confirmed:"Confirmada",cancelled:"Cancelada"})[item.status]}</span>
        ${item.status === "pending" ? `<button class="text-button confirm-booking" data-id="${item.id}">Confirmar</button>` : ""}</div>
      </article>`).join("") || '<p class="no-departure">Nenhuma reserva recebida.</p>';
    bookingList.querySelectorAll(".confirm-booking").forEach(button => button.addEventListener("click", async () => {
      const {error} = await supabase.from("bookings").update({status:"confirmed"}).eq("id",button.dataset.id);
      if (error) alert(error.message); else loadAdminData();
    }));
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    message.hidden = true;
    message.className = "form-message";
    button.disabled = true;
    const tripPayload = {
      title:field("title").value.trim(), slug:field("slug").value.trim() || field("title").value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),
      category:field("category").value,destination:field("destination").value.trim(),description:field("description").value.trim(),
      duration_label:field("duration_label").value.trim(),cover_image_url:field("cover_image_url").value.trim() || null,
      status:field("status").value,created_by:user.id
    };
    let tripId = editingId;
    let result = editingId
      ? await supabase.from("trips").update(tripPayload).eq("id",editingId).select("id").single()
      : await supabase.from("trips").insert(tripPayload).select("id").single();
    if (result.error) { showMessage(message,result.error.message,"error"); button.disabled=false; return; }
    tripId = result.data.id;

    const departurePayload = {
      trip_id:tripId,departure_at:new Date(field("departure_at").value).toISOString(),
      return_at:field("return_at").value ? new Date(field("return_at").value).toISOString() : null,
      meeting_point:field("meeting_point").value.trim(),price:Number(field("price").value),capacity:Number(field("capacity").value),status:"open"
    };
    const departureId = field("departure_id").value;
    const departureResult = departureId
      ? await supabase.from("departures").update(departurePayload).eq("id",departureId)
      : await supabase.from("departures").insert(departurePayload);
    if (departureResult.error) { showMessage(message,"Viagem salva, mas houve um erro na saída: "+departureResult.error.message,"error"); button.disabled=false; return; }

    const file = field("cover_file").files[0];
    if (file) {
      const ext = file.name.split(".").pop().toLowerCase();
      const path = tripId + "/" + crypto.randomUUID() + "." + ext;
      const {error:uploadError} = await supabase.storage.from("trip-media").upload(path,file,{upsert:false,contentType:file.type});
      if (uploadError) showMessage(message,"Viagem salva, mas a imagem não foi enviada: "+uploadError.message,"error");
      else {
        const {error:imageError} = await supabase.from("trip_images").insert({trip_id:tripId,storage_path:path,alt_text:tripPayload.title,position:0});
        if (imageError) showMessage(message,"Imagem enviada, mas não foi vinculada: "+imageError.message,"error");
      }
    }
    if (!message.classList.contains("error")) showMessage(message,editingId ? "Viagem atualizada." : "Viagem cadastrada.","success");
    form.reset(); editingId=null; field("departure_id").value="";
    document.querySelector("#trip-form-title").textContent="Cadastrar nova viagem";
    button.disabled=false;
    loadAdminData();
  });

  document.querySelector("#reset-trip-form").addEventListener("click", () => {
    form.reset(); editingId=null; field("departure_id").value="";
    document.querySelector("#trip-form-title").textContent="Cadastrar nova viagem";
  });
  document.querySelector("#admin-signout").addEventListener("click", async()=>{await supabase.auth.signOut();location.href=new URL("../index.html",location.href).href;});
  loadAdminData();
}
