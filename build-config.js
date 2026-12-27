/**
 * Membuat src/config.js dari alamat API.
 *
 * Urutan sumber nilai (yang pertama ditemukan dipakai):
 *   1. Argumen CLI      : npm run build:config -- https://flipplay.up.railway.app/api
 *   2. Environment var  : API_BASE_URL=... npm run build:config
 *   3. File .env di root project (baris API_BASE_URL=...)
 *   4. Default lokal    : http://127.0.0.1:8000/api
 *
 * Dipakai juga saat deploy (Vercel): Build Command = "npm run build:config",
 * lalu isi Environment Variable API_BASE_URL di dashboard Vercel.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUTPUT = path.join(ROOT, "src", "config.js");
const DEFAULT_URL = "http://127.0.0.1:8000/api";

function readDotEnv() {
  const file = path.join(ROOT, ".env");
  if (!fs.existsSync(file)) return {};
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (match && !line.trim().startsWith("#")) {
      values[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
  return values;
}

const cliValue = process.argv[2];
const source = cliValue
  ? "argumen CLI"
  : process.env.API_BASE_URL
    ? "environment variable API_BASE_URL"
    : readDotEnv().API_BASE_URL
      ? "file .env"
      : "default lokal";

let apiBaseUrl = (cliValue || process.env.API_BASE_URL || readDotEnv().API_BASE_URL || DEFAULT_URL).trim();
apiBaseUrl = apiBaseUrl.replace(/\/+$/, ""); // buang "/" di akhir agar `${API_BASE_URL}/books` tidak jadi "//"

try {
  const parsed = new URL(apiBaseUrl);
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("protokol harus http/https");
} catch (error) {
  console.error(`Gagal: API_BASE_URL tidak valid ("${apiBaseUrl}"): ${error.message}`);
  console.error('Contoh: http://127.0.0.1:8000/api atau https://nama-service.up.railway.app/api');
  process.exit(1);
}

const content = `/*
 * FILE INI DIHASILKAN OTOMATIS oleh "npm run build:config" (scripts/build-config.js).
 * Untuk mengganti alamat API, jalankan ulang perintah itu, bukan edit manual.
 *
 *   Local      : http://127.0.0.1:8000/api
 *   Production : https://<nama-service>.up.railway.app/api
 */
window.APP_CONFIG = {
  API_BASE_URL: ${JSON.stringify(apiBaseUrl)},
};
`;

fs.writeFileSync(OUTPUT, content);
console.log(`src/config.js dibuat. API_BASE_URL = ${apiBaseUrl}  (sumber: ${source})`);

if (apiBaseUrl.startsWith("http://") && !/^(127\.0\.0\.1|localhost)/.test(new URL(apiBaseUrl).hostname)) {
  console.warn("Peringatan: API non-lokal memakai http. Frontend https (Vercel) akan memblokirnya (mixed content); pakai https.");
}
