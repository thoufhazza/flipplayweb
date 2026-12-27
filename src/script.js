/* script.js - halaman utama FlipPlay: katalog konten dari API Laravel */

const searchInput = document.querySelector("#search-input");
const animeGrid = document.querySelector("#anime-grid");
const loadingMessage = document.querySelector("#loading-message");
const errorMessage = document.querySelector("#error-message");
const paginationEl = document.querySelector("#pagination");
const auraButtons = document.querySelectorAll(".aura-btn");
const contactForm = document.querySelector("#contact-form");
const flashEl = document.querySelector("#flash");
const detailDialog = document.querySelector("#detail-dialog");
const detailBody = document.querySelector("#detail-body");

// state halaman: data dari server (satu halaman pagination) + filter vibe di sisi client
const state = { page: 1, search: "", aura: "all", items: [] };

const scoreText = (media) =>
  media.score === null || media.score === undefined ? "N/A" : Number(media.score).toFixed(1);

const thumbnailHtml = (media, heightClass) =>
  media.thumbnail_url
    ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title)}" class="w-full ${heightClass} object-cover" loading="lazy">`
    : `<div class="w-full ${heightClass} flex items-center justify-center bg-gray-700/40 text-5xl font-black text-indigo-400/50" aria-hidden="true">${escapeHtml(media.title.charAt(0).toUpperCase())}</div>`;

// Semua teks dari API di-escape: judul yang diisi creator tidak boleh menjalankan skrip (XSS)
const renderMedia = (items) => {
  if (!items || items.length === 0) {
    animeGrid.innerHTML = `<p class="col-span-full text-center text-gray-400 py-10">Tidak ada konten yang sesuai kriteria.</p>`;
    return;
  }

  animeGrid.innerHTML = items
    .map(
      (media) => `
      <article class="bg-gray-800 rounded-2xl overflow-hidden border border-gray-700/50 hover:border-indigo-500/50 transition flex flex-col">
        ${thumbnailHtml(media, "h-48")}
        <div class="p-5 flex flex-col grow">
          <div class="flex justify-between items-center mb-2">
            <span class="text-xs px-2.5 py-1 bg-indigo-600/20 text-indigo-400 font-semibold rounded-full">Score: ${scoreText(media)}</span>
            <span class="text-xs text-gray-400">${escapeHtml((media.type || "").toUpperCase())}</span>
          </div>
          <h3 class="text-lg font-bold text-white mb-1 line-clamp-1">${escapeHtml(media.title)}</h3>
          <p class="text-xs mb-3 font-medium text-indigo-300">Episodes: ${escapeHtml(media.episodes || "TBA")}</p>
          <p class="text-gray-300 text-sm line-clamp-3 mb-4 grow">${escapeHtml(media.genre)}</p>
          <button type="button" data-detail="${escapeHtml(media.id)}" class="mt-auto block w-full text-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-xl text-sm transition cursor-pointer">
            Lihat Detail
          </button>
        </div>
      </article>`
    )
    .join("");
};

const matchesAura = (media, aura) => {
  const genre = (media.genre || "").toLowerCase();
  const episodes = Number(media.episodes) || 0;
  if (aura === "high-energy") return genre.includes("action") || Number(media.score) >= 8.5;
  if (aura === "melancholy") return genre.includes("drama") || genre.includes("romance");
  if (aura === "binge-mode") return episodes > 12;
  return true;
};

const applyAura = () => renderMedia(state.items.filter((media) => matchesAura(media, state.aura)));

const renderPagination = (meta) => {
  paginationEl.innerHTML = "";
  if (!meta || meta.last_page <= 1) return;

  const makeButton = (label, page, disabled) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.disabled = disabled;
    btn.className =
      "bg-gray-800 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed text-gray-200 px-4 py-2 rounded-xl text-sm font-medium border border-gray-700 transition cursor-pointer";
    btn.addEventListener("click", () => getMedia(page));
    return btn;
  };

  const info = document.createElement("span");
  info.className = "text-sm text-gray-400";
  info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;

  paginationEl.append(
    makeButton("Sebelumnya", meta.current_page - 1, meta.current_page <= 1),
    info,
    makeButton("Berikutnya", meta.current_page + 1, meta.current_page >= meta.last_page)
  );
};

const getMedia = async (page = 1) => {
  state.page = page;
  loadingMessage.classList.remove("hidden");
  errorMessage.classList.add("hidden");
  animeGrid.innerHTML = "";
  paginationEl.innerHTML = "";

  try {
    const query = new URLSearchParams({ page });
    if (state.search) query.set("search", state.search);

    const result = await apiFetch(`/media?${query}`);

    state.items = result.data;
    applyAura();
    renderPagination(result.meta);
  } catch (error) {
    errorMessage.textContent = `Gagal memuat data: ${error.message}`;
    errorMessage.classList.remove("hidden");
  } finally {
    loadingMessage.classList.add("hidden");
  }
};

// ---- Pencarian (dikirim ke server, ditunda 400 ms agar tidak spam request)
let searchTimeout;
searchInput.addEventListener("input", (event) => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    state.search = event.target.value.trim();
    getMedia(1);
  }, 400);
});

// ---- Filter vibe
auraButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    auraButtons.forEach((b) => {
      b.classList.remove("bg-indigo-600", "text-white");
      b.classList.add("bg-gray-800", "text-gray-300");
    });
    btn.classList.remove("bg-gray-800", "text-gray-300");
    btn.classList.add("bg-indigo-600", "text-white");

    state.aura = btn.dataset.aura;
    applyAura();
  });
});

// ---- Detail konten (GET /api/media/{id})
animeGrid.addEventListener("click", async (event) => {
  const trigger = event.target.closest("[data-detail]");
  if (!trigger) return;

  detailBody.innerHTML = `<p class="p-6 text-indigo-300">Memuat detail...</p>`;
  detailDialog.showModal();

  try {
    const { data: media } = await apiFetch(`/media/${trigger.dataset.detail}`);
    detailBody.innerHTML = `
      ${thumbnailHtml(media, "h-64")}
      <div class="p-6">
        <h3 class="text-2xl font-bold text-white">${escapeHtml(media.title)}</h3>
        <dl class="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt class="text-gray-400">Jenis</dt><dd class="text-gray-100">${escapeHtml(media.type)}</dd></div>
          <div><dt class="text-gray-400">Genre</dt><dd class="text-gray-100">${escapeHtml(media.genre)}</dd></div>
          <div><dt class="text-gray-400">Score</dt><dd class="text-gray-100">${scoreText(media)}</dd></div>
          <div><dt class="text-gray-400">Episode</dt><dd class="text-gray-100">${escapeHtml(media.episodes || "TBA")}</dd></div>
        </dl>
      </div>`;
  } catch (error) {
    detailBody.innerHTML = `<p class="p-6 text-red-300">${escapeHtml(error.message)}</p>`;
  }
});

document.querySelector("#detail-close").addEventListener("click", () => detailDialog.close());

if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    alert("Terima kasih! Pesan Anda telah terkirim.");
    contactForm.reset();
  });
}

showFlash(flashEl);
getMedia();
