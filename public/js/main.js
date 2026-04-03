const featuredGrid = document.getElementById("featured-grid");
const galleryGrid = document.getElementById("gallery-grid");
const categoryFilters = document.getElementById("category-filters");
const pricingTabs = document.getElementById("pricing-tabs");
const pricingGrid = document.getElementById("pricing-grid");
const mediaDialog = document.getElementById("media-dialog");
const dialogBody = document.getElementById("dialog-body");
const dialogClose = document.getElementById("dialog-close");

let allVideos = [];
let currentFilter = "all";
let activePricingGroup = "";

function mediaUrl(item) {
  return item.filename ? `/uploads/${item.filename}` : "";
}

function mediaThumb(item) {
  const url = mediaUrl(item);
  if (!url) {
    return `<div class="media-thumb-fallback">${item.emoji || "🎬"}</div>`;
  }

  if (item.mediaType === "image") {
    return `<img src="${url}" alt="${item.title}">`;
  }

  return `<video src="${url}" class="preview-video" autoplay muted loop playsinline preload="metadata"></video>`;
}

function openDialog(item) {
  const url = mediaUrl(item);
  const media = url
    ? item.mediaType === "image"
      ? `<img src="${url}" alt="${item.title}">`
      : `<video src="${url}" controls preload="metadata"></video>`
    : `<div class="media-thumb-fallback">${item.emoji || "🎬"}</div>`;

  dialogBody.innerHTML = `
    <h3 class="card-title">${item.title}</h3>
    <p class="muted">${item.category?.name || "Uncategorized"} · ${item.resolution || "4K ready"}</p>
    <p class="card-copy">${item.description || "No description added yet."}</p>
    <div class="dialog-media">${media}</div>
  `;
  mediaDialog.showModal();
}

function renderFeatured(videos) {
  featuredGrid.innerHTML = videos
    .map(
      (item) => `
        <article class="media-card">
          <div class="media-thumb">
            ${mediaThumb(item)}
          </div>
          <div class="media-body">
            <div class="card-topline">
              <span>${item.category?.name || "Uncategorized"}</span>
              <span>${item.durationLabel || item.resolution || ""}</span>
            </div>
            <h3 class="card-title">${item.title}</h3>
            <p class="card-copy">${item.description || "No description added yet."}</p>
            <div class="inline-actions">
              <button type="button" data-open-video="${item._id}">Open Large View</button>
            </div>
          </div>
        </article>
      `
    )
    .join("");
}

function renderGallery() {
  const filtered = currentFilter === "all"
    ? allVideos
    : allVideos.filter((item) => item.category?.slug === currentFilter);

  galleryGrid.innerHTML = filtered
    .map(
      (item) => `
        <article class="media-card">
          <div class="media-thumb">
            ${mediaThumb(item)}
          </div>
          <div class="media-body">
            <div class="card-topline">
              <span>${item.category?.name || "Uncategorized"}</span>
              <span>${item.resolution || "4K ready"}</span>
            </div>
            <h3 class="card-title">${item.title}</h3>
            <p class="card-copy">${item.description || "No description added yet."}</p>
            <div class="inline-actions">
              <button type="button" data-open-video="${item._id}">Open Large View</button>
            </div>
          </div>
        </article>
      `
    )
    .join("");
}

function renderCategoryFilters(categories) {
  const buttons = [{ slug: "all", name: "All" }, ...categories];

  categoryFilters.innerHTML = buttons
    .map(
      (item) => `
        <button type="button" class="chip ${item.slug === currentFilter ? "active" : ""}" data-filter="${item.slug}">
          ${item.name}
        </button>
      `
    )
    .join("");
}

function renderPricing(plans) {
  const groups = Array.from(
    new Map(plans.map((plan) => [plan.groupKey, plan.groupLabel])).entries()
  ).map(([groupKey, groupLabel]) => ({ groupKey, groupLabel }));

  activePricingGroup = activePricingGroup || groups[0]?.groupKey || "";

  pricingTabs.innerHTML = groups
    .map(
      (group) => `
        <button type="button" class="chip ${group.groupKey === activePricingGroup ? "active" : ""}" data-group="${group.groupKey}">
          ${group.groupLabel}
        </button>
      `
    )
    .join("");

  const filteredPlans = plans.filter((plan) => plan.groupKey === activePricingGroup);
  pricingGrid.innerHTML = filteredPlans
    .map(
      (plan) => `
        <article class="pricing-card ${plan.featured ? "featured" : ""}">
          <p class="eyebrow">${plan.packageType || plan.groupLabel}</p>
          <h3>${plan.title}</h3>
          <div class="price">${plan.price}</div>
          <p class="muted">${plan.priceNote || ""}</p>
          <ul>
            ${plan.features.map((feature) => `<li>${feature}</li>`).join("")}
          </ul>
          <p class="muted">${plan.ctaLabel || "Book This"}</p>
        </article>
      `
    )
    .join("");
}

async function loadSite() {
  const response = await fetch("/api/site");
  if (!response.ok) {
    throw new Error("Failed to fetch site data.");
  }
  const data = await response.json();

  allVideos = data.galleryVideos || [];
  document.getElementById("category-count").textContent = (data.categories || []).length;
  document.getElementById("video-count").textContent = (data.galleryVideos || []).length;
  document.getElementById("pricing-count").textContent = (data.pricingPlans || []).length;

  renderFeatured(data.featuredVideos || []);
  renderCategoryFilters(data.categories || []);
  renderGallery();
  pricingTabs.dataset.pricing = JSON.stringify(data.pricingPlans || []);
  renderPricing(data.pricingPlans || []);
}

document.addEventListener("click", (event) => {
  const previewVideo = event.target.closest(".preview-video");
  if (previewVideo) {
    previewVideo.autoplay = false;
    previewVideo.loop = false;
    previewVideo.controls = true;
    previewVideo.muted = false;
    previewVideo.play().catch(() => {});
    return;
  }

  const openButton = event.target.closest("[data-open-video]");
  if (openButton) {
    const item = allVideos.find((video) => video._id === openButton.dataset.openVideo);
    if (item) openDialog(item);
  }

  const filterButton = event.target.closest("[data-filter]");
  if (filterButton) {
    currentFilter = filterButton.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((button) => {
      button.classList.toggle("active", button.dataset.filter === currentFilter);
    });
    renderGallery();
  }

  const groupButton = event.target.closest("[data-group]");
  if (groupButton) {
    activePricingGroup = groupButton.dataset.group;
    renderPricing(JSON.parse(pricingTabs.dataset.pricing || "[]"));
  }
});

dialogClose.addEventListener("click", () => mediaDialog.close());

mediaDialog.addEventListener("click", (event) => {
  if (event.target === mediaDialog) mediaDialog.close();
});

loadSite().catch((error) => {
  console.error(error);
  featuredGrid.innerHTML = "<p class='muted'>Failed to load data from the backend.</p>";
  galleryGrid.innerHTML = "<p class='muted'>Please check the server and database connection.</p>";
  pricingGrid.innerHTML = "<p class='muted'>Pricing data is unavailable right now.</p>";
});
