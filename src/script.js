/* script.js - halaman utama FlipPlay: katalog konten & rating media pribadi */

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
const ratingNoticeEl = document.querySelector("#rating-notice");
const navRatingsLink = document.querySelector("#nav-ratings-link");
const myRatingsSection = document.querySelector("#rating-saya");
const myRatingsNoticeEl = document.querySelector("#my-ratings-notice");
const myRatingsLoadingEl = document.querySelector("#my-ratings-loading");
const myRatingsEmptyEl = document.querySelector("#my-ratings-empty");
const myRatingsListEl = document.querySelector("#my-ratings-list");

const RATING_LABELS = {
  1: "Sangat Buruk",
  2: "Buruk",
  3: "Cukup",
  4: "Baik",
  5: "Sangat Baik",
};

// state halaman: katalog media + daftar rating pribadi pengguna yang sedang login
const state = {
  page: 1,
  search: "",
  aura: "all",
  items: [],
  ratings: [],
  ratingsMap: new Map(),
  pendingMediaIds: new Set(),
  confirmDeleteKey: null,
  activeDetailMedia: null,
};

const isLoggedIn = () => Boolean(getToken());

const scoreText = (media) =>
  media.score === null || media.score === undefined ? "N/A" : Number(media.score).toFixed(1);

const thumbnailHtml = (media, heightClass) =>
  media.thumbnail_url
    ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title)}" class="w-full ${heightClass} object-cover" loading="lazy">`
    : `<div class="w-full ${heightClass} flex items-center justify-center bg-gray-700/40 text-5xl font-black text-indigo-400/50" aria-hidden="true">${escapeHtml((media.title || "?").charAt(0).toUpperCase())}</div>`;

const formatDateTime = (isoString) => {
  if (!isoString) return "-";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const starIconSvg = (filled) => `
  <svg viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5 pointer-events-none transition ${filled ? "text-amber-400" : "text-gray-600 group-hover:text-amber-300"}" aria-hidden="true">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.171c.969 0 1.371 1.24.588 1.81l-3.375 2.452a1 1 0 00-.364 1.118l1.287 3.966c.3.922-.755 1.688-1.54 1.118l-3.376-2.452a1 1 0 00-1.175 0l-3.376 2.452c-.784.57-1.838-.196-1.539-1.118l1.287-3.966a1 1 0 00-.364-1.118L2.054 9.394c-.783-.57-.38-1.81.588-1.81h4.171a1 1 0 00.95-.69l1.286-3.967z" />
  </svg>`;

const renderRatingWidget = (mediaId, scope) => {
  const numericId = Number(mediaId);
  const existing = state.ratingsMap.get(numericId);
  const currentValue = existing ? Number(existing.rating) : 0;
  const currentLabel = existing ? existing.label || RATING_LABELS[currentValue] : "";
  const isBusy = state.pendingMediaIds.has(numericId);
  const confirmKey = `${scope}:${numericId}`;
  const isConfirming = state.confirmDeleteKey === confirmKey;

  const starsHtml = [1, 2, 3, 4, 5]
    .map(
      (value) => `
      <button
        type="button"
        data-rate-media="${numericId}"
        data-rate-value="${value}"
        title="${value} - ${RATING_LABELS[value]}"
        aria-label="Beri rating ${value} (${RATING_LABELS[value]})"
        ${isBusy ? "disabled" : ""}
        class="group p-1 rounded-md transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
        ${starIconSvg(value <= currentValue)}
      </button>`
    )
    .join("");

  const statusHtml = existing
    ? `<span class="text-xs font-medium text-amber-300">${currentValue}/5 &middot; ${escapeHtml(currentLabel)}</span>`
    : `<span class="text-xs text-gray-400">${isLoggedIn() ? "Belum dirating" : "Masuk untuk rating"}</span>`;

  let deleteHtml = "";
  if (existing && isLoggedIn()) {
    deleteHtml = isConfirming
      ? `<div class="mt-2 flex items-center justify-between gap-2 bg-gray-900/70 border border-gray-700 rounded-lg px-2.5 py-1.5">
           <span class="text-xs text-gray-300">Hapus rating ini?</span>
           <div class="flex items-center gap-1.5 shrink-0">
             <button type="button" data-confirm-delete="${numericId}" ${isBusy ? "disabled" : ""} class="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-medium px-2.5 py-1 rounded-md transition cursor-pointer">Ya</button>
             <button type="button" data-cancel-delete class="bg-gray-700 hover:bg-gray-600 text-gray-200 text-xs font-medium px-2.5 py-1 rounded-md transition cursor-pointer">Batal</button>
           </div>
         </div>`
      : `<button type="button" data-ask-delete="${escapeHtml(confirmKey)}" ${isBusy ? "disabled" : ""} class="text-xs text-red-400 hover:text-red-300 disabled:opacity-50 transition cursor-pointer">Hapus</button>`;
  }

  return `
    <div class="pt-3 mt-3 border-t border-gray-700/60" data-rating-box="${numericId}">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span class="text-xs font-medium text-gray-300">Rating Saya</span>
        ${statusHtml}
      </div>
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center -ml-1" role="group" aria-label="Pilih nilai rating 1 sampai 5">
          ${starsHtml}
        </div>
        ${existing && !isConfirming ? deleteHtml : ""}
      </div>
      ${existing && isConfirming ? deleteHtml : ""}
    </div>`;
};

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
          <p class="text-gray-300 text-sm line-clamp-3 mb-2 grow">${escapeHtml(media.genre)}</p>
          ${renderRatingWidget(media.id, "catalog")}
          <button type="button" data-detail="${escapeHtml(media.id)}" class="mt-4 block w-full text-center bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-xl text-sm transition cursor-pointer">
            Lihat Detail
          </button>
        </div>
      </article>`
    )
    .join("");
};

const renderMyRatings = () => {
  if (!myRatingsSection) return;

  const loggedIn = isLoggedIn();
  myRatingsSection.classList.toggle("hidden", !loggedIn);
  if (navRatingsLink) navRatingsLink.classList.toggle("hidden", !loggedIn);

  if (!loggedIn) return;

  if (state.ratings.length === 0) {
    myRatingsEmptyEl.classList.remove("hidden");
    myRatingsListEl.innerHTML = "";
    return;
  }

  myRatingsEmptyEl.classList.add("hidden");
  myRatingsListEl.innerHTML = state.ratings
    .map((item) => {
      const media = item.media || {};
      const mediaId = Number(item.media_id);
      const isBusy = state.pendingMediaIds.has(mediaId);
      const confirmKey = `my:${mediaId}`;
      const isConfirming = state.confirmDeleteKey === confirmKey;
      const timestamp = formatDateTime(item.updated_at || item.created_at);

      const starsHtml = [1, 2, 3, 4, 5]
        .map(
          (value) => `
          <button
            type="button"
            data-rate-media="${mediaId}"
            data-rate-value="${value}"
            title="${value} - ${RATING_LABELS[value]}"
            aria-label="Ubah rating menjadi ${value} (${RATING_LABELS[value]})"
            ${isBusy ? "disabled" : ""}
            class="group p-1 rounded-md transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
            ${starIconSvg(value <= Number(item.rating))}
          </button>`
        )
        .join("");

      const thumbHtml = media.thumbnail_url
        ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title || "Media")}" class="w-16 h-20 rounded-xl object-cover shrink-0" loading="lazy">`
        : `<div class="w-16 h-20 rounded-xl bg-gray-700/40 flex items-center justify-center text-2xl font-black text-indigo-400/50 shrink-0" aria-hidden="true">${escapeHtml((media.title || "?").charAt(0).toUpperCase())}</div>`;

      const actionArea = isConfirming
        ? `<div class="mt-3 flex items-center justify-between gap-2 bg-gray-900/70 border border-gray-700 rounded-lg px-3 py-2">
             <span class="text-xs text-gray-300">Yakin hapus rating ini?</span>
             <div class="flex items-center gap-2 shrink-0">
               <button type="button" data-confirm-delete="${mediaId}" ${isBusy ? "disabled" : ""} class="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-medium px-2.5 py-1 rounded-md transition cursor-pointer">Hapus</button>
               <button type="button" data-cancel-delete class="bg-gray-700 hover:bg-gray-600 text-gray-200 text-xs font-medium px-2.5 py-1 rounded-md transition cursor-pointer">Batal</button>
             </div>
           </div>`
        : `<div class="mt-3 flex items-center justify-between gap-2">
             <span class="text-xs text-gray-400">Diperbarui: ${escapeHtml(timestamp)}</span>
             <button type="button" data-ask-delete="${escapeHtml(confirmKey)}" ${isBusy ? "disabled" : ""} class="text-xs text-red-400 hover:text-red-300 disabled:opacity-50 font-medium transition cursor-pointer">Hapus</button>
           </div>`;

      return `
        <article class="bg-gray-800 border border-gray-700/50 rounded-2xl p-4 flex flex-col justify-between">
          <div class="flex items-start gap-4">
            ${thumbHtml}
            <div class="grow min-w-0">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs px-2 py-0.5 bg-amber-500/15 text-amber-300 font-semibold rounded-full">${Number(item.rating)}/5 &middot; ${escapeHtml(item.label || RATING_LABELS[item.rating] || "")}</span>
                <span class="text-xs text-gray-400 uppercase">${escapeHtml(media.type || "")}</span>
              </div>
              <h3 class="mt-1.5 text-base font-bold text-white truncate">${escapeHtml(media.title || `Media #${mediaId}`)}</h3>
              <p class="text-xs text-gray-400 truncate">${escapeHtml(media.genre || "")}</p>
              <div class="mt-2 flex items-center -ml-1" role="group" aria-label="Ubah rating ${escapeHtml(media.title || "")}">
                ${starsHtml}
              </div>
            </div>
          </div>
          ${actionArea}
        </article>`;
    })
    .join("");
};

const renderDetailContent = (media) => {
  if (!media) return;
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
      ${renderRatingWidget(media.id, "detail")}
    </div>`;
};

const syncRatingsMap = () => {
  state.ratingsMap = new Map(state.ratings.map((item) => [Number(item.media_id), item]));
};

const refreshRatingViews = () => {
  applyAura();
  renderMyRatings();
  if (detailDialog.open && state.activeDetailMedia) {
    renderDetailContent(state.activeDetailMedia);
  }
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

const loadMyRatings = async () => {
  if (!isLoggedIn()) {
    state.ratings = [];
    syncRatingsMap();
    renderMyRatings();
    return;
  }

  myRatingsSection.classList.remove("hidden");
  if (navRatingsLink) navRatingsLink.classList.remove("hidden");
  myRatingsLoadingEl.classList.remove("hidden");
  hideNotice(myRatingsNoticeEl);

  try {
    const result = await apiFetch("/ratings/me");
    state.ratings = Array.isArray(result?.data) ? result.data : [];
    syncRatingsMap();
    refreshRatingViews();
  } catch (error) {
    if (error.status === 401) return;
    showNotice(myRatingsNoticeEl, "error", `Gagal memuat daftar rating: ${error.message}`);
  } finally {
    myRatingsLoadingEl.classList.add("hidden");
  }
};

const saveRating = async (mediaId, ratingValue) => {
  if (!isLoggedIn()) {
    showNotice(
      ratingNoticeEl,
      "info",
      "Silakan login terlebih dahulu untuk memberikan atau mengubah rating."
    );
    if (detailDialog.open) detailDialog.close();
    ratingNoticeEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return;
  }

  const numericId = Number(mediaId);
  const existing = state.ratingsMap.get(numericId);
  if (existing && Number(existing.rating) === Number(ratingValue)) return;

  state.pendingMediaIds.add(numericId);
  state.confirmDeleteKey = null;
  hideNotice(ratingNoticeEl);
  hideNotice(myRatingsNoticeEl);
  refreshRatingViews();

  try {
    let response;
    if (existing) {
      response = await apiFetch(`/ratings/${numericId}`, {
        method: "PUT",
        body: { rating: Number(ratingValue) },
      });
    } else {
      response = await apiFetch("/ratings", {
        method: "POST",
        body: { media_id: numericId, rating: Number(ratingValue) },
      });
    }

    const saved = response?.data;
    if (saved) {
      const rest = state.ratings.filter((item) => Number(item.media_id) !== numericId);
      state.ratings = [saved, ...rest];
      syncRatingsMap();
    }

    showNotice(
      ratingNoticeEl,
      "success",
      existing
        ? `Rating diperbarui menjadi ${ratingValue}/5 (${RATING_LABELS[ratingValue]}).`
        : `Rating ${ratingValue}/5 (${RATING_LABELS[ratingValue]}) berhasil disimpan.`
    );
  } catch (error) {
    if (error.status === 401) return;
    if (error.status === 409) {
      await loadMyRatings();
    }
    showNotice(ratingNoticeEl, "error", error.message);
  } finally {
    state.pendingMediaIds.delete(numericId);
    refreshRatingViews();
  }
};

const deleteRating = async (mediaId) => {
  if (!isLoggedIn()) return;

  const numericId = Number(mediaId);
  state.pendingMediaIds.add(numericId);
  state.confirmDeleteKey = null;
  hideNotice(ratingNoticeEl);
  hideNotice(myRatingsNoticeEl);
  refreshRatingViews();

  try {
    await apiFetch(`/ratings/${numericId}`, { method: "DELETE" });
    state.ratings = state.ratings.filter((item) => Number(item.media_id) !== numericId);
    syncRatingsMap();
    showNotice(myRatingsNoticeEl, "success", "Rating berhasil dihapus.");
    showNotice(ratingNoticeEl, "success", "Rating berhasil dihapus.");
  } catch (error) {
    if (error.status === 401) return;
    if (error.status === 404) {
      state.ratings = state.ratings.filter((item) => Number(item.media_id) !== numericId);
      syncRatingsMap();
    }
    showNotice(myRatingsNoticeEl, "error", error.message);
    showNotice(ratingNoticeEl, "error", error.message);
  } finally {
    state.pendingMediaIds.delete(numericId);
    refreshRatingViews();
  }
};

const handleRatingInteraction = (event) => {
  const rateBtn = event.target.closest("[data-rate-media]");
  if (rateBtn) {
    saveRating(rateBtn.dataset.rateMedia, Number(rateBtn.dataset.rateValue));
    return true;
  }

  const askDeleteBtn = event.target.closest("[data-ask-delete]");
  if (askDeleteBtn) {
    state.confirmDeleteKey = askDeleteBtn.dataset.askDelete;
    refreshRatingViews();
    return true;
  }

  const confirmDeleteBtn = event.target.closest("[data-confirm-delete]");
  if (confirmDeleteBtn) {
    deleteRating(confirmDeleteBtn.dataset.confirmDelete);
    return true;
  }

  if (event.target.closest("[data-cancel-delete]")) {
    state.confirmDeleteKey = null;
    refreshRatingViews();
    return true;
  }

  return false;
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

// ---- Interaksi katalog & rating
animeGrid.addEventListener("click", async (event) => {
  if (handleRatingInteraction(event)) return;

  const trigger = event.target.closest("[data-detail]");
  if (!trigger) return;

  state.activeDetailMedia = null;
  detailBody.innerHTML = `<p class="p-6 text-indigo-300">Memuat detail...</p>`;
  detailDialog.showModal();

  try {
    const { data: media } = await apiFetch(`/media/${trigger.dataset.detail}`);
    state.activeDetailMedia = media;
    renderDetailContent(media);
  } catch (error) {
    detailBody.innerHTML = `<p class="p-6 text-red-300">${escapeHtml(error.message)}</p>`;
  }
});

if (myRatingsListEl) {
  myRatingsListEl.addEventListener("click", handleRatingInteraction);
}

detailBody.addEventListener("click", handleRatingInteraction);

document.querySelector("#detail-close").addEventListener("click", () => {
  state.activeDetailMedia = null;
  detailDialog.close();
});

if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    alert("Terima kasih! Pesan Anda telah terkirim.");
    contactForm.reset();
  });
}

showFlash(flashEl);
loadMyRatings();
getMedia();
