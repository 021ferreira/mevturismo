import { supabase, escapeHTML } from "./supabase.js";
const grid = document.querySelector("#gallery-grid");
const status = document.querySelector("#gallery-status");
const empty = document.querySelector("#gallery-empty");
async function loadGallery() {
  const {data,error} = await supabase.from("gallery_photos").select("id,storage_path,caption,position,created_at").eq("is_published",true).order("position",{ascending:true}).order("created_at",{ascending:false});
  if (error) { status.textContent="Não foi possível carregar as fotos agora."; console.error(error); return; }
  status.hidden=true;
  grid.innerHTML=(data||[]).map(item=>{
    const url=supabase.storage.from("gallery-media").getPublicUrl(item.storage_path).data.publicUrl;
    return `<figure class="gallery-card"><img src="${escapeHTML(url)}" alt="${escapeHTML(item.caption || "Foto da MEV Turismo")}" loading="lazy"><figcaption>${escapeHTML(item.caption || "")}</figcaption></figure>`;
  }).join("");
  empty.hidden=Boolean(data?.length);
}
const {data:{user}}=await supabase.auth.getUser();
const accountLink=document.querySelector("[data-account-link]");
if(user&&accountLink){accountLink.textContent="Minha conta";accountLink.href="/conta.html";}
loadGallery();