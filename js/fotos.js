import { supabase, escapeHTML } from "./supabase.js";

const grid = document.querySelector("#gallery-grid");
const status = document.querySelector("#gallery-status");
const empty = document.querySelector("#gallery-empty");
const lightbox = document.querySelector("#gallery-lightbox");
const lightboxImage = document.querySelector("#gallery-lightbox-image");
const lightboxCaption = document.querySelector("#gallery-lightbox-caption");
const lightboxCounter = document.querySelector("#gallery-lightbox-counter");
const closeButton = document.querySelector("#gallery-lightbox-close");
const previousButton = document.querySelector("#gallery-lightbox-prev");
const nextButton = document.querySelector("#gallery-lightbox-next");

let photos = [];
let currentPhotoIndex = 0;
let lastFocusedElement = null;

function updateLightbox() {
  const photo = photos[currentPhotoIndex];
  if (!photo) return;

  lightboxImage.src = photo.url;
  lightboxImage.alt = photo.caption || "Foto da MEV Turismo";
  lightboxCaption.textContent = photo.caption || "";
  lightboxCaption.hidden = !photo.caption;
  lightboxCounter.textContent = `${currentPhotoIndex + 1} / ${photos.length}`;

  const hasMultiplePhotos = photos.length > 1;
  previousButton.hidden = !hasMultiplePhotos;
  nextButton.hidden = !hasMultiplePhotos;
}

function openLightbox(index) {
  if (!photos.length) return;

  currentPhotoIndex = index;
  lastFocusedElement = document.activeElement;
  updateLightbox();
  lightbox.hidden = false;
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("gallery-lightbox-open");
  closeButton.focus();
}

function closeLightbox() {
  if (lightbox.hidden) return;

  lightbox.hidden = true;
  lightbox.setAttribute("aria-hidden", "true");
  document.body.classList.remove("gallery-lightbox-open");
  lightboxImage.removeAttribute("src");
  lastFocusedElement?.focus();
}

function showPreviousPhoto() {
  currentPhotoIndex = (currentPhotoIndex - 1 + photos.length) % photos.length;
  updateLightbox();
}

function showNextPhoto() {
  currentPhotoIndex = (currentPhotoIndex + 1) % photos.length;
  updateLightbox();
}

closeButton.addEventListener("click", closeLightbox);
previousButton.addEventListener("click", showPreviousPhoto);
nextButton.addEventListener("click", showNextPhoto);

lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", (event) => {
  if (lightbox.hidden) return;

  if (event.key === "Escape") closeLightbox();
  if (event.key === "ArrowLeft" && photos.length > 1) showPreviousPhoto();
  if (event.key === "ArrowRight" && photos.length > 1) showNextPhoto();
});

async function loadGallery() {
  const { data, error } = await supabase
    .from("gallery_photos")
    .select("id,storage_path,caption,position,created_at")
    .eq("is_published", true)
    .order("position", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) {
    status.textContent = "Não foi possível carregar as fotos agora.";
    console.error(error);
    return;
  }

  photos = (data || []).map((item) => ({
    id: item.id,
    caption: item.caption || "",
    url: supabase.storage.from("gallery-media").getPublicUrl(item.storage_path).data.publicUrl
  }));

  status.hidden = true;
  grid.innerHTML = photos.map((photo, index) => `
    <figure class="gallery-card">
      <button class="gallery-card-open" type="button" data-photo-index="${index}" aria-label="Ampliar foto ${index + 1}">
        <img src="${escapeHTML(photo.url)}" alt="${escapeHTML(photo.caption || "Foto da MEV Turismo")}" loading="lazy">
        <span class="gallery-card-zoom" aria-hidden="true">Ampliar <span>↗</span></span>
      </button>
      <figcaption>${escapeHTML(photo.caption)}</figcaption>
    </figure>
  `).join("");

  grid.querySelectorAll("[data-photo-index]").forEach((button) => {
    button.addEventListener("click", () => openLightbox(Number(button.dataset.photoIndex)));
  });

  empty.hidden = Boolean(photos.length);
}

const { data: { user } } = await supabase.auth.getUser();
const accountLink = document.querySelector("[data-account-link]");

if (user && accountLink) {
  accountLink.textContent = "Minha conta";
  accountLink.href = "/conta.html";
}

loadGallery();
