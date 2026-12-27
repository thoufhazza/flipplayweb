/* studio.js - Creator Studio: CRUD konten + upload cover via FormData */

// Route guard sudah dijalankan di <head> (requireRole). Jika gagal, hentikan di sini.
if (getRole() !== "creator" || !getToken()) {
  throw new Error("Akses ditolak: bukan creator");
}

const form = document.querySelector("#media-form");
const formTitleEl = document.querySelector("#form-title");
const formErrorEl = document.querySelector("#form-error");
const submitBtn = document.querySelector("#submit-btn");
const cancelEditBtn = document.querySelector("#cancel-edit");
const fileInput = document.querySelector("#thumbnail");
const previewEl = document.querySelector("#thumbnail-preview");
const uploadResultEl = document.querySelector("#upload-result");
const pageNoticeEl = document.querySelector("#page-notice");
const listEl = document.querySelector("#media-list");
const listLoadingEl = document.querySelector("#list-loading");
const listErrorEl = document.querySelector("#list-error");
const paginationEl = document.querySelector("#pagination");

const studio = { page: 1, items: [], editingId: null };

// ------------------------------------------------------------------ daftar
function renderList() {
  if (studio.items.length === 0) {
    listEl.innerHTML = `<li class="py-8 text-center text-gray-400">Belum ada konten.</li>`;
    return;
  }

  listEl.innerHTML = studio.items
    .map(
      (media) => `
      <li class="flex items-center gap-4 bg-gray-800 border border-gray-700/50 rounded-2xl p-3">
        ${
          media.thumbnail_url
            ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title)}" class="w-16 h-20 rounded-lg object-cover shrink-0">`
            : `<div class="w-16 h-20 rounded-lg bg-gray-700/40 flex items-center justify-center text-2xl font-black text-indigo-400/50 shrink-0" aria-hidden="true">${escapeHtml(media.title.charAt(0).toUpperCase())}</div>`
        }
        <div class="grow min-w-0">
          <p class="font-semibold text-white truncate">${escapeHtml(media.title)}</p>
          <p class="text-sm text-gray-400 truncate">${escapeHtml(media.type)} &middot; ${escapeHtml(media.genre)}</p>
          <p class="text-xs text-indigo-300 mt-1">Score ${media.score ?? "N/A"} &middot; ${escapeHtml(media.episodes || "TBA")} episode</p>
        </div>
        <div class="flex flex-col gap-2 shrink-0">
          <button type="button" data-edit="${escapeHtml(media.id)}" class="bg-gray-700 hover:bg-gray-600 text-gray-100 px-3 py-1.5 rounded-lg text-sm transition cursor-pointer">Ubah</button>
          <button type="button" data-delete="${escapeHtml(media.id)}" class="bg-red-900/60 hover:bg-red-800 text-red-200 px-3 py-1.5 rounded-lg text-sm transition cursor-pointer">Hapus</button>
        </div>
      </li>`
    )
    .join("");
}

function renderPagination(meta) {
  paginationEl.innerHTML = "";
  if (!meta || meta.last_page <= 1) return;

  const make = (label, page, disabled) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.disabled = disabled;
    btn.className =
      "bg-gray-800 hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed text-gray-200 px-4 py-2 rounded-xl text-sm font-medium border border-gray-700 transition cursor-pointer";
    btn.addEventListener("click", () => loadList(page));
    return btn;
  };

  const info = document.createElement("span");
  info.className = "text-sm text-gray-400";
  info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;

  paginationEl.append(
    make("Sebelumnya", meta.current_page - 1, meta.current_page <= 1),
    info,
    make("Berikutnya", meta.current_page + 1, meta.current_page >= meta.last_page)
  );
}

async function loadList(page = studio.page) {
  studio.page = page;
  listLoadingEl.classList.remove("hidden");
  hideNotice(listErrorEl);
  listEl.innerHTML = "";

  try {
    const result = await apiFetch(`/creator/media?page=${page}`);
    studio.items = result.data;

    // Halaman terakhir menjadi kosong setelah menghapus -> mundur satu halaman
    if (studio.items.length === 0 && page > 1) return loadList(page - 1);

    renderList();
    renderPagination(result.meta);
  } catch (error) {
    if (error.status === 401) return; // sudah dialihkan ke login oleh apiFetch
    if (error.status === 403) {
      showNotice(listErrorEl, "error", "Akses ditolak (403): akun ini tidak memiliki role creator.");
      submitBtn.disabled = true;
    } else {
      showNotice(listErrorEl, "error", `Gagal memuat konten: ${error.message}`);
    }
  } finally {
    listLoadingEl.classList.add("hidden");
  }
}

// ------------------------------------------------------------------ form
function resetForm() {
  form.reset();
  clearFieldErrors(form);
  hideNotice(formErrorEl);
  previewEl.classList.add("hidden");
  studio.editingId = null;
  formTitleEl.textContent = "Tambah Konten";
  submitBtn.textContent = "Simpan";
  cancelEditBtn.classList.add("hidden");
}

function startEdit(media) {
  resetForm();
  hideNotice(pageNoticeEl);
  uploadResultEl.classList.add("hidden");
  studio.editingId = media.id;

  form.elements.title.value = media.title;
  form.elements.type.value = media.type;
  form.elements.genre.value = media.genre;
  form.elements.score.value = media.score ?? "";
  form.elements.episodes.value = media.episodes ?? "";

  if (media.thumbnail_url) {
    previewEl.src = media.thumbnail_url;
    previewEl.classList.remove("hidden");
  }

  formTitleEl.textContent = `Ubah Konten #${media.id}`;
  submitBtn.textContent = "Simpan Perubahan";
  cancelEditBtn.classList.remove("hidden");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function showUploadResult(media) {
  uploadResultEl.className = "text-sm text-emerald-300";
  uploadResultEl.textContent = "";

  if (media.thumbnail_url) {
    const link = document.createElement("a");
    link.href = media.thumbnail_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "underline text-indigo-300 hover:text-indigo-200";
    link.textContent = media.thumbnail_url;
    uploadResultEl.append("File tersimpan. Buka lewat URL API: ", link);
  } else {
    uploadResultEl.textContent = "Konten tersimpan (tanpa cover).";
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  clearFieldErrors(form);
  hideNotice(formErrorEl);
  hideNotice(pageNoticeEl);
  uploadResultEl.classList.add("hidden");
  setBusy(submitBtn, true, "Menyimpan...");

  try {
    const formData = new FormData(form);

    // Tidak memilih file baru -> jangan kirim field kosong (file lama dipertahankan)
    const file = formData.get("thumbnail");
    if (!file || !file.name) formData.delete("thumbnail");

    const isEdit = studio.editingId !== null;
    if (isEdit) formData.append("_method", "PATCH"); // method spoofing: multipart tidak terbaca di PATCH asli

    const endpoint = isEdit ? `/creator/media/${studio.editingId}` : "/creator/media";
    const result = await apiFetch(endpoint, { method: "POST", body: formData });

    showNotice(pageNoticeEl, "success", isEdit ? "Konten berhasil diubah." : "Konten berhasil ditambahkan.");
    showUploadResult(result.data);
    resetForm();
    await loadList(isEdit ? studio.page : 1);
  } catch (error) {
    if (error.status === 401) return; // dialihkan ke login
    if (error.status === 422) {
      showFieldErrors(form, error.body.errors);
    } else {
      showNotice(formErrorEl, "error", error.message); // 403/404/500/jaringan: pesan jelas, halaman tidak crash
    }
  } finally {
    setBusy(submitBtn, false);
    // setBusy memulihkan label lama; pastikan label mengikuti mode form
    submitBtn.textContent = studio.editingId !== null ? "Simpan Perubahan" : "Simpan";
  }
});

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  if (file) {
    previewEl.src = URL.createObjectURL(file);
    previewEl.classList.remove("hidden");
  } else {
    previewEl.classList.add("hidden");
  }
});

cancelEditBtn.addEventListener("click", resetForm);

// ------------------------------------------------------------------ ubah / hapus
listEl.addEventListener("click", async (event) => {
  const editBtn = event.target.closest("[data-edit]");
  const deleteBtn = event.target.closest("[data-delete]");

  if (editBtn) {
    const media = studio.items.find((item) => String(item.id) === editBtn.dataset.edit);
    if (media) startEdit(media);
    return;
  }

  if (deleteBtn) {
    const id = deleteBtn.dataset.delete;
    const media = studio.items.find((item) => String(item.id) === id);

    // Konfirmasi dulu; jika dibatalkan, tidak ada request yang dikirim
    if (!confirm(`Hapus "${media ? media.title : "konten ini"}"? Tindakan ini tidak bisa dibatalkan.`)) return;

    deleteBtn.disabled = true;
    try {
      await apiFetch(`/creator/media/${id}`, { method: "DELETE" });
      if (String(studio.editingId) === id) resetForm();
      showNotice(pageNoticeEl, "success", "Konten berhasil dihapus.");
      await loadList();
    } catch (error) {
      if (error.status === 401) return;
      showNotice(pageNoticeEl, "error", error.message);
      if (error.status === 404) await loadList();
      else deleteBtn.disabled = false;
    }
  }
});

loadList(1);
