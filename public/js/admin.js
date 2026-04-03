const tokenKey = "subham-admin-token";
const loginView = document.getElementById("login-view");
const adminView = document.getElementById("admin-view");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const logoutButton = document.getElementById("logout-button");

const statsGrid = document.getElementById("stats-grid");
const categoryForm = document.getElementById("category-form");
const pricingForm = document.getElementById("pricing-form");
const videoForm = document.getElementById("video-form");
const categoriesTable = document.getElementById("categories-table");
const pricingTable = document.getElementById("pricing-table");
const videosTable = document.getElementById("videos-table");
const videoCategorySelect = document.getElementById("video-category");

let bootstrapData = { categories: [], pricing: [], videos: [] };

function getToken() {
  return localStorage.getItem(tokenKey);
}

function setToken(token) {
  localStorage.setItem(tokenKey, token);
}

function clearToken() {
  localStorage.removeItem(tokenKey);
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(path, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || "Request failed.");
  }
  return payload;
}

function setStatus(id, message, isError = false) {
  const node = document.getElementById(id);
  if (!node) return;
  node.textContent = message;
  node.classList.toggle("error", isError);
}

function fillForm(form, values) {
  Object.entries(values).forEach(([key, value]) => {
    const field = form.elements.namedItem(key);
    if (!field) return;
    if (field.type === "checkbox") {
      field.checked = Boolean(value);
      return;
    }
    field.value = value ?? "";
  });
}

function resetForm(form, defaults = {}) {
  form.reset();
  fillForm(form, defaults);
  form.elements.namedItem("id").value = "";
}

function renderStats() {
  statsGrid.innerHTML = `
    <article class="stat-card"><strong>${bootstrapData.categories.length}</strong><span>Categories</span></article>
    <article class="stat-card"><strong>${bootstrapData.videos.length}</strong><span>Videos</span></article>
    <article class="stat-card"><strong>${bootstrapData.pricing.length}</strong><span>Pricing Plans</span></article>
  `;
}

function renderCategoryOptions() {
  videoCategorySelect.innerHTML = bootstrapData.categories
    .map((category) => `<option value="${category._id}">${category.name}</option>`)
    .join("");

  videoCategorySelect.disabled = bootstrapData.categories.length === 0;
}

function renderTables() {
  categoriesTable.innerHTML = bootstrapData.categories
    .map(
      (category) => `
        <tr>
          <td>${category.name}</td>
          <td>${category.slug}</td>
          <td>${category.order}</td>
          <td>
            <div class="inline-actions">
              <button type="button" data-edit-category="${category._id}">Edit</button>
              <button type="button" class="danger" data-delete-category="${category._id}">Delete</button>
            </div>
          </td>
        </tr>
      `
    )
    .join("");

  pricingTable.innerHTML = bootstrapData.pricing
    .map(
      (plan) => `
        <tr>
          <td>${plan.groupLabel}</td>
          <td>${plan.title}</td>
          <td>${plan.price}</td>
          <td>
            <div class="inline-actions">
              <button type="button" data-edit-pricing="${plan._id}">Edit</button>
              <button type="button" class="danger" data-delete-pricing="${plan._id}">Delete</button>
            </div>
          </td>
        </tr>
      `
    )
    .join("");

  videosTable.innerHTML = bootstrapData.videos
    .map(
      (video) => `
        <tr>
          <td>${video.title}</td>
          <td>${video.category?.name || "-"}</td>
          <td>${video.resolution || "-"}</td>
          <td>${video.featured ? "Yes" : "No"}</td>
          <td>
            <div class="inline-actions">
              <button type="button" data-edit-video="${video._id}">Edit</button>
              <button type="button" class="danger" data-delete-video="${video._id}">Delete</button>
            </div>
          </td>
        </tr>
      `
    )
    .join("");
}

async function loadBootstrap() {
  bootstrapData = await api("/api/admin/bootstrap");
  renderStats();
  renderCategoryOptions();
  renderTables();
  setStatus("category-status", "");
  setStatus("pricing-status", "");
  setStatus("video-status", "");
}

function enterAdmin() {
  loginView.hidden = true;
  adminView.hidden = false;
}

function enterLogin() {
  adminView.hidden = true;
  loginView.hidden = false;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginStatus.textContent = "";
  const formData = new FormData(loginForm);

  try {
    const result = await api("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password"),
      }),
    });
    setToken(result.token);
    enterAdmin();
    await loadBootstrap();
  } catch (error) {
    loginStatus.textContent = error.message;
    loginStatus.classList.add("error");
  }
});

logoutButton.addEventListener("click", () => {
  clearToken();
  enterLogin();
});

categoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(categoryForm);
  const id = formData.get("id");
  const payload = {
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description"),
    order: formData.get("order"),
    active: categoryForm.elements.namedItem("active").checked,
  };

  try {
    await api(id ? `/api/categories/${id}` : "/api/categories", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    resetForm(categoryForm, { order: 0, active: true });
    setStatus("category-status", "Category saved.");
    await loadBootstrap();
  } catch (error) {
    setStatus("category-status", error.message, true);
  }
});

pricingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(pricingForm);
  const id = formData.get("id");
  const payload = {
    groupLabel: formData.get("groupLabel"),
    groupKey: formData.get("groupKey"),
    packageType: formData.get("packageType"),
    title: formData.get("title"),
    price: formData.get("price"),
    priceNote: formData.get("priceNote"),
    features: formData.get("features"),
    sortOrder: formData.get("sortOrder"),
    ctaLabel: formData.get("ctaLabel"),
    featured: pricingForm.elements.namedItem("featured").checked,
    active: pricingForm.elements.namedItem("active").checked,
  };

  try {
    await api(id ? `/api/pricing/${id}` : "/api/pricing", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    resetForm(pricingForm, { sortOrder: 0, ctaLabel: "Book This", active: true });
    setStatus("pricing-status", "Pricing plan saved.");
    await loadBootstrap();
  } catch (error) {
    setStatus("pricing-status", error.message, true);
  }
});

videoForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(videoForm);
  const id = formData.get("id");

  formData.set("featured", videoForm.elements.namedItem("featured").checked);
  formData.set("published", videoForm.elements.namedItem("published").checked);

  try {
    await api(id ? `/api/videos/${id}` : "/api/videos", {
      method: id ? "PUT" : "POST",
      body: formData,
    });
    resetForm(videoForm, { emoji: "🎬", resolution: "4K ready", published: true });
    setStatus("video-status", "Video saved.");
    await loadBootstrap();
  } catch (error) {
    setStatus("video-status", error.message, true);
  }
});

document.addEventListener("click", async (event) => {
  const categoryEdit = event.target.closest("[data-edit-category]");
  if (categoryEdit) {
    const item = bootstrapData.categories.find((entry) => entry._id === categoryEdit.dataset.editCategory);
    if (item) fillForm(categoryForm, item);
  }

  const categoryDelete = event.target.closest("[data-delete-category]");
  if (categoryDelete) {
    try {
      await api(`/api/categories/${categoryDelete.dataset.deleteCategory}`, { method: "DELETE" });
      await loadBootstrap();
    } catch (error) {
      setStatus("category-status", error.message, true);
    }
  }

  const pricingEdit = event.target.closest("[data-edit-pricing]");
  if (pricingEdit) {
    const item = bootstrapData.pricing.find((entry) => entry._id === pricingEdit.dataset.editPricing);
    if (item) {
      fillForm(pricingForm, { ...item, features: item.features.join("\n") });
    }
  }

  const pricingDelete = event.target.closest("[data-delete-pricing]");
  if (pricingDelete) {
    try {
      await api(`/api/pricing/${pricingDelete.dataset.deletePricing}`, { method: "DELETE" });
      await loadBootstrap();
    } catch (error) {
      setStatus("pricing-status", error.message, true);
    }
  }

  const videoEdit = event.target.closest("[data-edit-video]");
  if (videoEdit) {
    const item = bootstrapData.videos.find((entry) => entry._id === videoEdit.dataset.editVideo);
    if (item) {
      fillForm(videoForm, {
        id: item._id,
        title: item.title,
        slug: item.slug,
        category: item.category?._id,
        description: item.description,
        emoji: item.emoji,
        durationLabel: item.durationLabel,
        resolution: item.resolution,
        posterUrl: item.posterUrl,
        featured: item.featured,
        published: item.published,
      });
    }
  }

  const videoDelete = event.target.closest("[data-delete-video]");
  if (videoDelete) {
    try {
      await api(`/api/videos/${videoDelete.dataset.deleteVideo}`, { method: "DELETE" });
      await loadBootstrap();
    } catch (error) {
      setStatus("video-status", error.message, true);
    }
  }
});

(async function init() {
  if (!getToken()) {
    enterLogin();
    return;
  }

  try {
    enterAdmin();
    await loadBootstrap();
  } catch (_error) {
    clearToken();
    enterLogin();
  }
})();
