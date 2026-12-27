/*
 * api.js - kode bersama untuk semua halaman FlipPlay.
 * Pemakaian: muat config.js lebih dulu, lalu file ini.
 *
 *   <script src="config.js"></script>
 *   <script src="api.js"></script>
 */

// ---------------------------------------------------------------- konfigurasi
const API_BASE_URL =
  (window.APP_CONFIG && window.APP_CONFIG.API_BASE_URL) || "http://127.0.0.1:8000/api";

const TOKEN_KEY = "token";
const ROLE_KEY = "userRole";
const NAME_KEY = "userName";
const FLASH_KEY = "flash";

// ---------------------------------------------------------------- sesi login
function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getRole() {
  return localStorage.getItem(ROLE_KEY);
}

function getUserName() {
  return localStorage.getItem(NAME_KEY);
}

// Response login/register TIDAK dibungkus { data: ... }: token ada di result.token
function saveSession(result) {
  localStorage.setItem(TOKEN_KEY, result.token);
  localStorage.setItem(ROLE_KEY, result.user.role);
  localStorage.setItem(NAME_KEY, result.user.name);
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(NAME_KEY);
}

// Pesan sementara yang dibawa ke halaman berikutnya (mis. "Sesi berakhir")
function setFlash(type, text) {
  sessionStorage.setItem(FLASH_KEY, JSON.stringify({ type, text }));
}

function takeFlash() {
  const raw = sessionStorage.getItem(FLASH_KEY);
  sessionStorage.removeItem(FLASH_KEY);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function goTo(url) {
  window.location.href = url;
}

// 401 di luar proses login = token kedaluwarsa / tidak valid / sudah logout
function handleExpiredSession() {
  clearSession();
  setFlash("error", "Sesi kamu telah berakhir, silakan login kembali.");
  goTo("login.html");
}

// ---------------------------------------------------------------- apiFetch
/*
 * Satu-satunya pintu keluar request ke backend:
 *  - menyusun URL dari API_BASE_URL
 *  - melampirkan token JWT (kecuali options.skipAuth, dipakai login/register)
 *  - mengubah body object menjadi JSON (FormData dikirim apa adanya)
 *  - menangani 401 secara global dan menormalkan error (status, body)
 */
async function apiFetch(endpoint, options = {}) {
  const { skipAuth = false, ...fetchOptions } = options;
  const headers = { Accept: "application/json", ...fetchOptions.headers };

  let body = fetchOptions.body;
  if (body && !(body instanceof FormData)) {
    // FormData: biarkan browser mengisi Content-Type + boundary sendiri
    if (typeof body !== "string") body = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
  }

  const token = getToken();
  if (token && !skipAuth) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { ...fetchOptions, body, headers });
  } catch {
    const error = new Error(
      "Tidak dapat terhubung ke server. Pastikan backend berjalan dan CORS sudah benar."
    );
    error.status = 0;
    throw error;
  }

  if (response.status === 401 && !skipAuth) {
    handleExpiredSession();
    const error = new Error("Sesi kamu telah berakhir, silakan login kembali.");
    error.status = 401;
    throw error;
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(friendlyMessage(response.status, data));
    error.status = response.status;
    error.body = data;
    throw error;
  }

  return data;
}

function friendlyMessage(status, data) {
  if (status === 403) return "Kamu tidak punya akses untuk melakukan aksi ini.";
  if (status === 404) return "Data tidak ditemukan, mungkin sudah dihapus.";
  if (status === 409) return (data && data.message) || "Data sudah ada.";
  if (status === 422) return "Data yang dikirim belum valid, periksa isian di bawah.";
  if (status >= 500) return "Terjadi kesalahan pada server, coba lagi nanti.";
  return (data && data.message) || "Terjadi kesalahan.";
}

// ---------------------------------------------------------------- aksi sesi
async function logout() {
  let expired = false;
  try {
    // Memanggil endpoint logout memasukkan token ke blacklist di server
    await apiFetch("/auth/logout", { method: "POST" });
  } catch (error) {
    expired = error.status === 401; // sudah diarahkan ke login oleh apiFetch
  } finally {
    // Token tetap dihapus di sisi client walau request logout gagal
    clearSession();
    if (!expired) {
      setFlash("success", "Kamu berhasil logout.");
      goTo("login.html");
    }
  }
}

/*
 * Route guard. Dipanggil di <head> halaman terlindungi.
 * Tanpa login / role tidak sesuai -> dialihkan ke login.html.
 * (Hanya kenyamanan UI: proteksi sungguhan tetap middleware auth:api + role di backend.)
 */
function requireRole(role) {
  if (!getToken()) {
    setFlash("error", "Silakan login terlebih dahulu.");
    goTo("login.html");
    return false;
  }
  if (getRole() !== role) {
    setFlash("error", `Halaman ini khusus untuk role ${role}.`);
    goTo("login.html");
    return false;
  }
  document.documentElement.classList.remove("guarding");
  return true;
}

// ---------------------------------------------------------------- helper UI
function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

const NOTICE_STYLES = {
  success: "bg-emerald-950/60 border-emerald-800 text-emerald-300",
  error: "bg-red-950/60 border-red-800 text-red-300",
  info: "bg-indigo-950/60 border-indigo-800 text-indigo-300",
};

function showNotice(el, type, text) {
  if (!el) return;
  el.className = `px-4 py-3 rounded-xl border text-sm ${NOTICE_STYLES[type] || NOTICE_STYLES.info}`;
  el.textContent = text;
}

function hideNotice(el) {
  if (!el) return;
  el.className = "hidden";
  el.textContent = "";
}

// Nonaktifkan tombol selama request berjalan (cegah double-submit)
function setBusy(button, busy, busyText) {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.textContent;
    button.textContent = busyText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.label || button.textContent;
    button.disabled = false;
  }
}

function clearFieldErrors(form) {
  form.querySelectorAll('[id^="error-"]').forEach((el) => (el.textContent = ""));
}

// errors = { field: ["pesan", ...] } dari response 422 Laravel
function showFieldErrors(form, errors) {
  Object.entries(errors || {}).forEach(([field, messages]) => {
    const el = form.querySelector(`#error-${field}`);
    if (el) el.textContent = messages[0];
  });
}

function showFlash(el) {
  const flash = takeFlash();
  if (flash) showNotice(el, flash.type, flash.text);
}

// Menu navigasi mengikuti status login & role (kosmetik, bukan keamanan)
function renderNavigation() {
  const loggedIn = Boolean(getToken());
  const toggle = (selector, show) => {
    const el = document.querySelector(selector);
    if (el) el.classList.toggle("hidden", !show);
  };

  toggle("#nav-guest", !loggedIn);
  toggle("#nav-user", loggedIn);
  toggle("#creator-studio-menu", loggedIn && getRole() === "creator");

  const nameEl = document.querySelector("#nav-user-name");
  if (nameEl) nameEl.textContent = getUserName() || "";

  const logoutBtn = document.querySelector("#logout-btn");
  if (logoutBtn) logoutBtn.addEventListener("click", logout);
}

document.addEventListener("DOMContentLoaded", renderNavigation);
