import { supabase, money, dateTime, requireAdmin, showMessage, escapeHTML } from "./supabase.js";

const user = await requireAdmin();
if (user) {
  const pageMap = {"/":"dashboard","/dashboardadm":"dashboard","/viagensadm":"viagens","/reservasadm":"reservas","/relatosadm":"relatos","/galeriaadm":"galeria","/configuracoesadm":"configuracoes"};
  const currentPage = pageMap[location.pathname] || "dashboard";
  document.querySelectorAll("[data-admin-page]").forEach(section => { section.hidden = section.dataset.adminPage !== currentPage; });
  document.querySelectorAll("[data-page-link]").forEach(link => link.classList.toggle("is-active", link.dataset.pageLink === currentPage));
  const pageTitles = {dashboard:"Visão geral",viagens:"Viagens",reservas:"Reservas",relatos:"Relatos de clientes",galeria:"Galeria",configuracoes:"Configurações"};
  const heading = document.querySelector("#admin-page-heading");
  if (heading) heading.textContent = pageTitles[currentPage] || "Visão geral";
  const themeButton = document.querySelector("#admin-theme-toggle");
  const savedTheme = localStorage.getItem("mev-admin-theme");
  if (savedTheme === "dark") document.body.dataset.theme = "dark";
  themeButton?.addEventListener("click", () => {
    const nextTheme = document.body.dataset.theme === "dark" ? "light" : "dark";
    document.body.dataset.theme = nextTheme;
    localStorage.setItem("mev-admin-theme", nextTheme);
  });

  const superAdminPanel = document.querySelector("#admin-management-panel");
  const isSuperAdmin = user.app_metadata?.role === "super_admin";
  const settingsLink = document.querySelector('[data-page-link="configuracoes"]');
  if (!isSuperAdmin) {
    settingsLink?.remove();
    if (currentPage === "configuracoes") {
      location.replace("/dashboardadm");
    }
  }
  if (superAdminPanel) superAdminPanel.hidden = !isSuperAdmin || currentPage !== "configuracoes";
  if (isSuperAdmin && superAdminPanel) {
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

  const artButton = document.querySelector("#generate-trip-art");
  const artPreviews = document.querySelector("#trip-art-previews");
  const artMessage = document.querySelector("#trip-art-message");

  function loadArtImage(src, crossOrigin = false) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      if (crossOrigin) image.crossOrigin = "anonymous";
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Não foi possível carregar a imagem selecionada."));
      image.src = src;
    });
  }

  function drawCover(ctx, image, width, height) {
    if (!image) {
      const fallback = ctx.createLinearGradient(0, 0, width, height);
      fallback.addColorStop(0, "#17677a");
      fallback.addColorStop(1, "#092a35");
      ctx.fillStyle = fallback;
      ctx.fillRect(0, 0, width, height);
      return;
    }
    const scale = Math.max(width / image.width, height / image.height);
    const sw = width / scale;
    const sh = height / scale;
    const sx = (image.width - sw) / 2;
    const sy = (image.height - sh) / 2;
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
  }

  function drawWrapped(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const candidate = line ? line + " " + word : word;
      if (line && ctx.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = candidate;
    }
    if (line) lines.push(line);
    const visible = lines.slice(0, maxLines);
    if (lines.length > maxLines) {
      let last = visible[maxLines - 1];
      while (last && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
      visible[maxLines - 1] = last.trimEnd() + "…";
    }
    visible.forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
    return y + visible.length * lineHeight;
  }

  function drawTripArtwork(canvas, format, cover, logo, details) {
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    drawCover(ctx, cover, width, height);

    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, "rgba(4, 23, 31, .10)");
    shade.addColorStop(.35, "rgba(4, 23, 31, .10)");
    shade.addColorStop(.62, "rgba(4, 23, 31, .55)");
    shade.addColorStop(1, "rgba(4, 23, 31, .94)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);

    const margin = format === "story" ? 86 : 78;
    const topY = format === "story" ? 250 : 190;
    ctx.textBaseline = "alphabetic";

    // A marca fica no topo da arte, centralizada e com respiro.
    if (logo) {
      const logoWidth = format === "story" ? 330 : 300;
      const logoHeight = logoWidth * (logo.height / logo.width);
      const logoTop = format === "story" ? 62 : 38;
      ctx.drawImage(logo, (width - logoWidth) / 2, logoTop, logoWidth, logoHeight);
    }

    ctx.fillStyle = "rgba(255,255,255,.13)";
    ctx.strokeStyle = "rgba(255,255,255,.34)";
    ctx.lineWidth = 2;
    const pillText = "MEV TURISMO  ·  VIAGENS & EXPERIÊNCIAS";
    ctx.font = "700 23px Figtree, Arial, sans-serif";
    const pillWidth = ctx.measureText(pillText).width + 48;
    ctx.beginPath();
    ctx.roundRect(margin, topY - 48, pillWidth, 64, 32);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillText(pillText, margin + 24, topY - 7);

    const contentY = format === "story" ? 1180 : 790;
    ctx.textAlign = "left";
    ctx.fillStyle = "#f0bd59";
    ctx.font = "800 27px Figtree, Arial, sans-serif";
    ctx.fillText((details.category || "EXCURSÃO").toUpperCase(), margin, contentY);

    let y = contentY + 76;
    ctx.fillStyle = "#fff";
    ctx.font = `800 ${format === "story" ? 82 : 76}px "Bricolage Grotesque", Figtree, Arial, sans-serif`;
    y = drawWrapped(ctx, details.title || "Sua próxima viagem", margin, y, width - margin * 2, format === "story" ? 94 : 88, 3);

    y += 30;
    ctx.fillStyle = "#f0bd59";
    ctx.font = "800 42px Figtree, Arial, sans-serif";
    y = drawWrapped(ctx, (details.destination || "DESTINO").toUpperCase(), margin, y, width - margin * 2, 52, 2);

    y += 34;
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.font = "600 30px Figtree, Arial, sans-serif";
    if (details.date) {
      y = drawWrapped(ctx, "IDA: " + details.date, margin, y, width - margin * 2, 42, 1);
      y += 14;
    }
    if (details.returnDate) {
      ctx.fillStyle = "#f0bd59";
      ctx.font = "700 27px Figtree, Arial, sans-serif";
      y = drawWrapped(ctx, "VOLTA: " + details.returnDate, margin, y, width - margin * 2, 38, 1);
      y += 16;
      ctx.fillStyle = "rgba(255,255,255,.78)";
      ctx.font = "500 25px Figtree, Arial, sans-serif";
    }
    if (details.meetingPoint) {
      ctx.fillStyle = "rgba(255,255,255,.78)";
      ctx.font = "500 25px Figtree, Arial, sans-serif";
      y = drawWrapped(ctx, "EMBARQUE: " + details.meetingPoint, margin, y, width - margin * 2, 36, 2);
    }

    const footerY = height - (format === "story" ? 170 : 125);
    ctx.fillStyle = "rgba(255,255,255,.72)";
    ctx.font = "600 20px Figtree, Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("RESERVE SUA VAGA", width - margin, footerY - 10);
    ctx.textAlign = "left";
    ctx.fillStyle = "#f0bd59";
    ctx.fillRect(margin, height - 48, width - margin * 2, 3);
  }

  function downloadCanvas(canvas, filename) {
    canvas.toBlob(blob => {
      if (!blob) {
        showMessage(artMessage, "Não foi possível exportar a imagem. Tente usar uma foto de capa enviada pelo computador.", "error");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  artButton.addEventListener("click", async () => {
    artButton.disabled = true;
    artMessage.hidden = true;
    try {
      const selectedFile = field("cover_file").files[0];
      const coverUrl = field("cover_image_url").value.trim();
      if (!selectedFile && !coverUrl) {
        throw new Error("Selecione uma foto de capa ou informe a URL da imagem antes de criar as artes.");
      }
      let cover;
      let objectUrl = null;
      if (selectedFile) {
        objectUrl = URL.createObjectURL(selectedFile);
        cover = await loadArtImage(objectUrl);
      } else {
        cover = await loadArtImage(coverUrl, true);
      }

      const logoPath = location.pathname.includes("/admin/") ? "../branding/logow3.png" : "branding/logow3.png";
      const logo = await loadArtImage(logoPath);
      const formatTripDate = value => value
        ? new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(value))
        : "";
      const date = formatTripDate(field("departure_at").value);
      const returnDate = formatTripDate(field("return_at").value);
      const details = {
        title: field("title").value.trim(),
        category: field("category").selectedOptions[0]?.textContent || "Excursão",
        destination: field("destination").value.trim(),
        date: date ? date.charAt(0).toUpperCase() + date.slice(1) : "",
        returnDate: returnDate ? returnDate.charAt(0).toUpperCase() + returnDate.slice(1) : "",
        meetingPoint: field("meeting_point").value.trim()
      };

      drawTripArtwork(document.querySelector("#trip-art-feed"), "feed", cover, logo, details);
      drawTripArtwork(document.querySelector("#trip-art-story"), "story", cover, logo, details);
      artPreviews.hidden = false;
      showMessage(artMessage, "Artes criadas! Confira as prévias e baixe os arquivos em PNG.", "success");
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    } catch (error) {
      showMessage(artMessage, error.message || "Não foi possível criar as artes.", "error");
    } finally {
      artButton.disabled = false;
    }
  });

  document.querySelector("#download-trip-art-feed").addEventListener("click", () => {
    const name = (field("slug").value || field("title").value || "excursao").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    downloadCanvas(document.querySelector("#trip-art-feed"), name + "-feed.png");
  });
  document.querySelector("#download-trip-art-story").addEventListener("click", () => {
    const name = (field("slug").value || field("title").value || "excursao").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    downloadCanvas(document.querySelector("#trip-art-story"), name + "-story.png");
  });


  async function loadAdminData() {
    const [{data: trips,error: tripError},{data: bookings,error: bookingError}] = await Promise.all([
      supabase.from("trips").select("*,departures(*),trip_images(*)").order("created_at",{ascending:false}),
      supabase.from("bookings").select("id,seats,status,created_at,profiles!bookings_user_profile_fkey(full_name,phone),departures(departure_at,price,trips(title,destination))").order("created_at",{ascending:false})
    ]);
    if (tripError) showMessage(message,tripError.message,"error");
    if (bookingError) showMessage(message,bookingError.message,"error");
    const tripCount = document.querySelector("#dashboard-trip-count");
    const bookingCount = document.querySelector("#dashboard-booking-count");
    const pendingCount = document.querySelector("#dashboard-pending-count");
    if (tripCount) tripCount.textContent = String(trips?.length || 0);
    if (bookingCount) bookingCount.textContent = String(bookings?.length || 0);
    if (pendingCount) pendingCount.textContent = String((bookings || []).filter(item => item.status === "pending").length);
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

  const testimonialAdminForm = document.querySelector("#admin-testimonial-form");
  const testimonialAdminList = document.querySelector("#admin-testimonial-list");
  const testimonialAdminMessage = document.querySelector("#admin-testimonial-message");
  const testimonialAdminField = name => testimonialAdminForm.elements.namedItem(name);

  async function loadAdminTestimonials() {
    const {data, error} = await supabase.from("testimonials").select("*").order("created_at",{ascending:false});
    if (error) {
      testimonialAdminList.textContent = "Não foi possível carregar os relatos: " + error.message;
      return;
    }
    testimonialAdminList.innerHTML = (data || []).map(item => `
      <article class="admin-trip-row testimonial-admin-row">
        <div class="testimonial-admin-copy">
          <span class="trip-destination">${escapeHTML(item.customer_name)} · ${item.created_by_admin ? "Cadastrado pela equipe" : "Enviado pelo cliente"}</span>
          <h3>${"★".repeat(item.rating)} <span class="testimonial-admin-status">${({pending:"Aguardando aprovação",approved:"Aprovado",rejected:"Não aprovado"})[item.status]}</span></h3>
          <p>${escapeHTML(item.content)}</p>
          ${item.photo_url ? `<a href="${escapeHTML(item.photo_url)}" target="_blank" rel="noopener">Ver foto enviada</a>` : ""}
        </div>
        <div class="admin-row-actions">
          <button class="text-button testimonial-edit" data-id="${item.id}">Editar</button>
          ${item.status !== "approved" ? `<button class="text-button testimonial-status" data-id="${item.id}" data-status="approved">Aprovar</button>` : ""}
          ${item.status !== "rejected" ? `<button class="text-button testimonial-status" data-id="${item.id}" data-status="rejected">Não aprovar</button>` : ""}
          <button class="text-button testimonial-delete" data-id="${item.id}">Excluir</button>
        </div>
      </article>`).join("") || '<p class="no-departure">Nenhum relato recebido até agora.</p>';

    testimonialAdminList.querySelectorAll(".testimonial-edit").forEach(button => button.addEventListener("click", () => {
      const item = data.find(row => row.id === button.dataset.id);
      testimonialAdminField("testimonial_id").value = item.id;
      testimonialAdminField("customer_name").value = item.customer_name;
      testimonialAdminField("rating").value = String(item.rating);
      testimonialAdminField("status").value = item.status;
      testimonialAdminField("content").value = item.content;
      testimonialAdminForm.scrollIntoView({behavior:"smooth",block:"center"});
    }));
    testimonialAdminList.querySelectorAll(".testimonial-status").forEach(button => button.addEventListener("click", async () => {
      const {error:updateError} = await supabase.from("testimonials").update({status:button.dataset.status}).eq("id",button.dataset.id);
      if (updateError) showMessage(testimonialAdminMessage,updateError.message,"error");
      else loadAdminTestimonials();
    }));
    testimonialAdminList.querySelectorAll(".testimonial-delete").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("Excluir este relato?")) return;
      const {error:deleteError} = await supabase.from("testimonials").delete().eq("id",button.dataset.id);
      if (deleteError) showMessage(testimonialAdminMessage,deleteError.message,"error");
      else loadAdminTestimonials();
    }));
  }

  testimonialAdminForm.addEventListener("submit", async event => {
    event.preventDefault();
    const submitButton = testimonialAdminForm.querySelector('[type="submit"]');
    submitButton.disabled = true;
    testimonialAdminMessage.hidden = true;
    const id = testimonialAdminField("testimonial_id").value;
    const file = testimonialAdminField("photo").files[0];
    let photoUrl = null;
    if (file) {
      if (file.size > 5 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(file.type)) {
        showMessage(testimonialAdminMessage,"Envie uma imagem JPG, PNG ou WEBP de até 5 MB.","error");
        submitButton.disabled = false;
        return;
      }
      const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = "admin/" + crypto.randomUUID() + "." + extension;
      const {error:uploadError} = await supabase.storage.from("relato-media").upload(path,file,{upsert:false,contentType:file.type});
      if (uploadError) {
        showMessage(testimonialAdminMessage,"Não foi possível enviar a foto: " + uploadError.message,"error");
        submitButton.disabled = false;
        return;
      }
      photoUrl = supabase.storage.from("relato-media").getPublicUrl(path).data.publicUrl;
    }
    const payload = {
      customer_name:testimonialAdminField("customer_name").value.trim(),
      rating:Number(testimonialAdminField("rating").value),
      content:testimonialAdminField("content").value.trim(),
      status:testimonialAdminField("status").value,
      created_by_admin:true,
      ...(photoUrl ? {photo_url:photoUrl} : {})
    };
    const result = id
      ? await supabase.from("testimonials").update(payload).eq("id",id)
      : await supabase.from("testimonials").insert(payload);
    if (result.error) showMessage(testimonialAdminMessage,result.error.message,"error");
    else {
      showMessage(testimonialAdminMessage,id ? "Relato atualizado." : "Relato cadastrado.","success");
      testimonialAdminForm.reset();
      testimonialAdminField("testimonial_id").value = "";
      loadAdminTestimonials();
    }
    submitButton.disabled = false;
  });
  document.querySelector("#reset-testimonial-form").addEventListener("click", () => {
    testimonialAdminForm.reset();
    testimonialAdminField("testimonial_id").value = "";
  });
  loadAdminTestimonials();


  const galleryForm = document.querySelector("#gallery-admin-form");
  const galleryList = document.querySelector("#admin-gallery-list");
  const galleryMessage = document.querySelector("#gallery-admin-message");
  const galleryField = name => galleryForm.elements.namedItem(name);
  async function loadAdminGallery() {
    const {data, error} = await supabase.from("gallery_photos").select("*").order("position",{ascending:true}).order("created_at",{ascending:false});
    if (error) { galleryList.textContent = "Não foi possível carregar as fotos: " + error.message; return; }
    galleryList.innerHTML = (data || []).map(item => {
      const url = supabase.storage.from("gallery-media").getPublicUrl(item.storage_path).data.publicUrl;
      return `<article class="admin-trip-row gallery-admin-row">
        <img src="${escapeHTML(url)}" alt="" class="gallery-admin-thumb">
        <div class="gallery-admin-copy"><strong>${escapeHTML(item.caption || "Sem legenda")}</strong><small>${item.is_published ? "Publicada" : "Rascunho"} · Ordem ${item.position}</small></div>
        <div class="admin-row-actions"><button class="text-button gallery-edit" data-id="${item.id}">Editar legenda</button><button class="text-button gallery-toggle" data-id="${item.id}" data-published="${item.is_published}">${item.is_published ? "Ocultar" : "Publicar"}</button><button class="text-button gallery-delete" data-id="${item.id}">Excluir</button></div>
      </article>`;
    }).join("") || '<p class="no-departure">Nenhuma foto cadastrada.</p>';
    galleryList.querySelectorAll(".gallery-edit").forEach(button => button.addEventListener("click", () => {
      const item = data.find(row => row.id === button.dataset.id);
      galleryField("photo_id").value = item.id;
      galleryField("caption").value = item.caption || "";
      galleryField("position").value = item.position || 0;
      galleryField("is_published").value = String(item.is_published);
      galleryField("photo").required = false;
      galleryForm.querySelector('[type="submit"]').textContent = "Salvar alterações";
      galleryForm.scrollIntoView({behavior:"smooth",block:"center"});
    }));
    galleryList.querySelectorAll(".gallery-toggle").forEach(button => button.addEventListener("click", async () => {
      const {error:updateError} = await supabase.from("gallery_photos").update({is_published:button.dataset.published !== "true"}).eq("id",button.dataset.id);
      if (updateError) showMessage(galleryMessage,updateError.message,"error"); else loadAdminGallery();
    }));
    galleryList.querySelectorAll(".gallery-delete").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("Excluir esta foto da galeria?")) return;
      const item = data.find(row => row.id === button.dataset.id);
      const {error:deleteError} = await supabase.from("gallery_photos").delete().eq("id",item.id);
      if (deleteError) showMessage(galleryMessage,deleteError.message,"error");
      else { await supabase.storage.from("gallery-media").remove([item.storage_path]); loadAdminGallery(); }
    }));
  }
  galleryForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = galleryForm.querySelector('[type="submit"]');
    button.disabled = true;
    galleryMessage.hidden = true;
    const id = galleryField("photo_id").value;
    const file = galleryField("photo").files[0];
    let storagePath = null;
    if (!id && !file) { showMessage(galleryMessage,"Selecione uma foto para continuar.","error"); button.disabled=false; return; }
    if (file) {
      if (file.size > 10 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(file.type)) {
        showMessage(galleryMessage,"Envie uma imagem JPG, PNG ou WEBP de até 10 MB.","error"); button.disabled=false; return;
      }
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      storagePath = crypto.randomUUID() + "." + ext;
      const {error:uploadError} = await supabase.storage.from("gallery-media").upload(storagePath,file,{upsert:false,contentType:file.type});
      if (uploadError) { showMessage(galleryMessage,"Não foi possível enviar a foto: " + uploadError.message,"error"); button.disabled=false; return; }
    }
    const payload = {caption:galleryField("caption").value.trim(),position:Number(galleryField("position").value || 0),is_published:galleryField("is_published").value === "true"};
    const result = id
      ? await supabase.from("gallery_photos").update(payload).eq("id",id)
      : await supabase.from("gallery_photos").insert({...payload,storage_path:storagePath,created_by:user.id});
    if (result.error) {
      if (storagePath) await supabase.storage.from("gallery-media").remove([storagePath]);
      showMessage(galleryMessage,result.error.message,"error");
    } else {
      showMessage(galleryMessage,id ? "Foto atualizada." : "Foto adicionada à galeria.","success");
      galleryForm.reset(); galleryField("photo_id").value=""; galleryField("position").value="0"; galleryField("photo").required=true;
      galleryForm.querySelector('[type="submit"]').textContent="Adicionar foto";
      loadAdminGallery();
    }
    button.disabled=false;
  });
  document.querySelector("#reset-gallery-form").addEventListener("click", () => {
    galleryForm.reset(); galleryField("photo_id").value=""; galleryField("position").value="0"; galleryField("photo").required=true;
    galleryForm.querySelector('[type="submit"]').textContent="Adicionar foto";
  });
  loadAdminGallery();

  document.querySelector("#admin-signout").addEventListener("click", async()=>{await supabase.auth.signOut();location.href="/loginadm";});
  loadAdminData();
}
