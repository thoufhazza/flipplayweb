/* auth.js - logika halaman login.html dan register.html */

const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const flashEl = document.querySelector("#flash");

// Sudah login? Tidak perlu melihat halaman login/register lagi.
if (getToken()) {
  goTo(getRole() === "creator" ? "studio.html" : "index.html");
}

if (flashEl) showFlash(flashEl);

async function submitAuth(event, { endpoint, busyText, onSuccess }) {
  event.preventDefault();

  const form = event.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const formErrorEl = form.querySelector("#form-error");

  clearFieldErrors(form);
  hideNotice(formErrorEl);
  setBusy(submitBtn, true, busyText);

  try {
    const payload = Object.fromEntries(new FormData(form));
    // skipAuth: belum ada token, dan 401 di sini berarti "kredensial salah", bukan sesi habis
    const result = await apiFetch(endpoint, { method: "POST", body: payload, skipAuth: true });
    onSuccess(result);
  } catch (error) {
    if (error.status === 422) {
      showFieldErrors(form, error.body.errors);
    } else if (error.status === 401) {
      showNotice(formErrorEl, "error", "Email atau password salah.");
    } else {
      showNotice(formErrorEl, "error", error.message);
    }
  } finally {
    setBusy(submitBtn, false);
  }
}

if (loginForm) {
  loginForm.addEventListener("submit", (event) =>
    submitAuth(event, {
      endpoint: "/auth/login",
      busyText: "Memproses...",
      onSuccess: (result) => {
        saveSession(result); // token + role disimpan
        goTo(result.user.role === "creator" ? "studio.html" : "index.html");
      },
    })
  );
}

if (registerForm) {
  registerForm.addEventListener("submit", (event) =>
    submitAuth(event, {
      endpoint: "/auth/register",
      busyText: "Mendaftar...",
      onSuccess: () => {
        setFlash("success", "Registrasi berhasil. Silakan login dengan akun barumu.");
        goTo("login.html");
      },
    })
  );
}
