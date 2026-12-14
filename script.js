import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

/* =========================================================
   1. KONFIGURASI SUPABASE
   Isi dengan data dari: Supabase > Project Settings > API
   (anon key aman dipakai di browser selama RLS aktif)
   ========================================================= */
const SUPABASE_URL = "https://eekxujpciujuawoavysm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_yqS18giC17ZK2jddoGmOgA_ciuCrkHC";

const terhubung = !SUPABASE_URL.startsWith("GANTI") && !SUPABASE_ANON_KEY.startsWith("GANTI");
const supabase = terhubung ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

/* Produk contoh: dipakai bila Supabase belum diisi atau gagal dimuat */
const PRODUK_DEMO = [
  { id: 1, nama: "Kaos Polos Katun", kategori: "Kaos", harga: 89000, warna: "#2a3b94", ukuran: ["S", "M", "L", "XL"], image_url: "assets/kaos-polos.jpg" },
  { id: 2, nama: "Kaos Oversize Pasir", kategori: "Kaos", harga: 109000, warna: "#d9b98c", ukuran: ["M", "L", "XL"], image_url: "assets/kaos-oversize.jpg" },
  { id: 3, nama: "Kemeja Linen Lengan Panjang", kategori: "Kemeja", harga: 189000, warna: "#8fb3a6", ukuran: ["S", "M", "L", "XL"], image_url: "assets/kemeja-linen.jpg" },
  { id: 4, nama: "Kemeja Flanel Kotak", kategori: "Kemeja", harga: 169000, warna: "#b3261e", ukuran: ["M", "L", "XL"], image_url: "assets/kemeja-flanel.jpg" },
  { id: 5, nama: "Celana Chino Slim", kategori: "Celana", harga: 219000, warna: "#6b705c", ukuran: ["28", "30", "32", "34"], image_url: "assets/celana-chino.jpg" },
  { id: 6, nama: "Celana Kargo Hitam", kategori: "Celana", harga: 239000, warna: "#222222", ukuran: ["28", "30", "32", "34"], image_url: "assets/celana-kargo.jpg" },
  { id: 7, nama: "Jaket Bomber Ringan", kategori: "Jaket", harga: 299000, warna: "#f4b400", ukuran: ["M", "L", "XL"], image_url: "assets/jaket-bomber.jpg" },
  { id: 8, nama: "Hoodie Fleece Abu", kategori: "Jaket", harga: 249000, warna: "#9aa0b4", ukuran: ["S", "M", "L", "XL"], image_url: "assets/hoodie.jpg" },
];

/* =========================================================
   2. STATE & UTILITAS
   ========================================================= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const state = {
  produk: [],
  kategori: "Semua",
  keranjang: bacaKeranjang(),
  user: null,
  modeAuth: "masuk",
  lanjutCheckout: false,
};

const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 })
    .format(n)
    .replace(/\s/g, "");

const esc = (teks) =>
  String(teks ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function bacaKeranjang() {
  try {
    return JSON.parse(localStorage.getItem("sandang-keranjang")) || [];
  } catch {
    return [];
  }
}
function simpanKeranjang() {
  try {
    localStorage.setItem("sandang-keranjang", JSON.stringify(state.keranjang));
  } catch {
    /* penyimpanan diblokir: keranjang tetap jalan selama sesi */
  }
}

let timerToast;
function toast(pesan) {
  const el = $("#toast");
  el.textContent = pesan;
  el.classList.add("tampil");
  clearTimeout(timerToast);
  timerToast = setTimeout(() => el.classList.remove("tampil"), 2800);
}

function tampilError(el, pesan) {
  el.textContent = pesan;
  el.hidden = !pesan;
}

/* Ikon pakaian sederhana, diwarnai sesuai kolom `warna` produk */
function ikonPakaian(kategori, warna) {
  const jalur = {
    Celana: "M10 4H30L32 36H22L20 14L18 36H8Z",
    Jaket: "M15 4L6 8L2 20L8 22V36H32V22L38 20L34 8L25 4L20 10Z",
  }[kategori] || "M16 4L8 8L2 14L7 19L10 17V36H30V17L33 19L38 14L32 8L24 4Q20 8 16 4Z";
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${jalur}" fill="${esc(warna || "#2a3b94")}" stroke="#141a3d" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}

/* =========================================================
   3. PRODUK
   ========================================================= */
async function muatProduk() {
  const info = $("#info-demo");

  if (!supabase) {
    state.produk = PRODUK_DEMO;
    info.hidden = true;
  } else {
    const { data, error } = await supabase.from("products").select("*").order("id");
    if (error || !data?.length) {
      state.produk = PRODUK_DEMO;
      info.hidden = true;
    } else {
      state.produk = data;
      info.hidden = true;
    }
  }
  renderFilter();
  renderProduk();
}

function renderFilter() {
  const daftar = ["Semua", ...new Set(state.produk.map((p) => p.kategori).filter(Boolean))];
  $("#filter").innerHTML = daftar
    .map((k) => `<button type="button" class="chip" data-kategori="${esc(k)}" aria-pressed="${k === state.kategori}">${esc(k)}</button>`)
    .join("");
}

function renderProduk() {
  const tampil = state.produk.filter((p) => state.kategori === "Semua" || p.kategori === state.kategori);
  const wadah = $("#daftar-produk");

  if (!tampil.length) {
    wadah.innerHTML = '<p class="kosong">Belum ada produk di kategori ini.</p>';
    return;
  }

  const fallbackFoto = {
        Kaos: "assets/kaos-polos.jpg",
        Kemeja: "assets/kemeja-linen.jpg",
        Celana: "assets/celana-chino.jpg",
        Jaket: "assets/jaket-bomber.jpg",
      };
  wadah.innerHTML = tampil
    .map((p) => {
      const ukuran = p.ukuran?.length ? p.ukuran : ["S", "M", "L", "XL"];
      const gambar = p.image_url
        ? `<img src="${esc(p.image_url)}" alt="${esc(p.nama)}" loading="lazy">`
        : `<img src="${fallbackFoto[p.kategori] || "assets/hero.jpg"}" alt="${esc(p.nama)}" loading="lazy">`;
      return `
        <article class="tag" data-id="${p.id}">
          <div class="tag-gambar">${gambar}</div>
          <div class="tag-detail">
            <p class="tag-kategori">${esc(p.kategori)}</p>
            <div class="tag-title-row">
              <h3>${esc(p.nama)}</h3>
              <p class="tag-harga">${rupiah(p.harga)}</p>
            </div>
            <div class="ukuran">
              <p class="ukuran-label">Pilih ukuran</p>
              <div class="ukuran-options">
              ${ukuran
                .map(
                  (u, i) => `<label><input type="radio" name="ukuran-${p.id}" value="${esc(u)}" ${i === 0 ? "checked" : ""}><span>${esc(u)}</span></label>`
                )
                .join("")}
              </div>
            </div>
            <button class="btn btn-solid" type="button" data-tambah="${p.id}">
              <span>Tambah ke keranjang</span><span aria-hidden="true">+</span>
            </button>
          </div>
        </article>`;
    })
    .join("");
}

/* =========================================================
   4. KERANJANG
   ========================================================= */
function tambahKeKeranjang(id, ukuran) {
  const p = state.produk.find((x) => String(x.id) === String(id));
  if (!p) return;
  const ada = state.keranjang.find((i) => String(i.id) === String(p.id) && i.ukuran === ukuran);
  if (ada) ada.qty += 1;
  else state.keranjang.push({ id: p.id, nama: p.nama, kategori: p.kategori, harga: p.harga, warna: p.warna, image_url: p.image_url, ukuran, qty: 1 });
  simpanKeranjang();
  renderKeranjang();
  toast(`${p.nama} (${ukuran}) masuk keranjang`);
}

function ubahQty(id, ukuran, delta) {
  const item = state.keranjang.find((i) => String(i.id) === String(id) && i.ukuran === ukuran);
  if (!item) return;
  item.qty += delta;
  if (item.qty < 1) state.keranjang = state.keranjang.filter((i) => i !== item);
  simpanKeranjang();
  renderKeranjang();
}

function hapusItem(id, ukuran) {
  state.keranjang = state.keranjang.filter((i) => !(String(i.id) === String(id) && i.ukuran === ukuran));
  simpanKeranjang();
  renderKeranjang();
}

const totalKeranjang = () => state.keranjang.reduce((jml, i) => jml + i.harga * i.qty, 0);

function renderKeranjang() {
  const jumlah = state.keranjang.reduce((n, i) => n + i.qty, 0);
  $("#jumlah-keranjang").textContent = jumlah;
  $("#total-keranjang").textContent = rupiah(totalKeranjang());
  $("#btn-checkout").disabled = jumlah === 0;

  const isi = $("#isi-keranjang");
  if (!state.keranjang.length) {
    isi.innerHTML = '<p class="kosong">Keranjangmu masih kosong. Pilih baju dari katalog.</p>';
    return;
  }
  isi.innerHTML = state.keranjang
    .map(
      (i) => `
      <div class="item">
        <div class="item-gambar"><img src="${esc(i.image_url || "assets/hero.jpg")}" alt="${esc(i.nama)}"></div>
        <div>
          <p class="item-nama">${esc(i.nama)}</p>
          <p class="item-meta">Ukuran ${esc(i.ukuran)} · ${rupiah(i.harga)}</p>
          <div class="qty">
            <button type="button" data-qty="-1" data-id="${i.id}" data-ukuran="${esc(i.ukuran)}" aria-label="Kurangi jumlah">−</button>
            <span>${i.qty}</span>
            <button type="button" data-qty="1" data-id="${i.id}" data-ukuran="${esc(i.ukuran)}" aria-label="Tambah jumlah">+</button>
          </div>
        </div>
        <div class="item-kanan">
          <strong>${rupiah(i.harga * i.qty)}</strong>
          <button class="item-hapus" type="button" data-hapus data-id="${i.id}" data-ukuran="${esc(i.ukuran)}">Hapus</button>
        </div>
      </div>`
    )
    .join("");
}

function bukaKeranjang() {
  $("#overlay").hidden = false;
  const drawer = $("#drawer");
  drawer.classList.add("buka");
  drawer.setAttribute("aria-hidden", "false");
  $("#tutup-keranjang").focus();
}
function tutupKeranjang() {
  $("#overlay").hidden = true;
  const drawer = $("#drawer");
  drawer.classList.remove("buka");
  drawer.setAttribute("aria-hidden", "true");
}

/* =========================================================
   5. LOGIN / DAFTAR (Supabase Auth)
   ========================================================= */
function setModeAuth(mode) {
  state.modeAuth = mode;
  const daftar = mode === "daftar";
  $("#judul-auth").textContent = daftar ? "Buat akun" : "Masuk";
  $("#auth-submit").textContent = daftar ? "Daftar" : "Masuk";
  $("#field-nama").hidden = !daftar;
  $("#auth-sandi").autocomplete = daftar ? "new-password" : "current-password";
  $$(".tab").forEach((t) => {
    const aktif = t.dataset.mode === mode;
    t.classList.toggle("aktif", aktif);
    t.setAttribute("aria-selected", aktif);
  });
  tampilError($("#auth-error"), "");
}

function bukaAuth(mode = "masuk") {
  setModeAuth(mode);
  $("#dlg-auth").showModal();
  $("#auth-email").focus();
}

async function kirimAuth(e) {
  e.preventDefault();
  const err = $("#auth-error");
  tampilError(err, "");

  if (!supabase) {
    tampilError(err, "Supabase belum dihubungkan. Isi SUPABASE_URL dan SUPABASE_ANON_KEY di script.js.");
    return;
  }

  const email = $("#auth-email").value.trim();
  const sandi = $("#auth-sandi").value;
  const nama = $("#auth-nama").value.trim();

  if (!email || sandi.length < 6) {
    tampilError(err, "Isi email dan kata sandi minimal 6 karakter.");
    return;
  }
  if (state.modeAuth === "daftar" && !nama) {
    tampilError(err, "Isi nama lengkap.");
    return;
  }

  const tombol = $("#auth-submit");
  tombol.disabled = true;

  try {
    if (state.modeAuth === "daftar") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: sandi,
        options: { data: { nama } },
      });
      if (error) throw error;
      if (!data.session) {
        // Konfirmasi email aktif di Supabase
        $("#dlg-auth").close();
        toast("Akun dibuat. Cek email untuk konfirmasi, lalu masuk.");
        return;
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password: sandi });
      if (error) throw error;
    }
    $("#form-auth").reset();
    $("#dlg-auth").close();
    toast("Berhasil masuk");
  } catch (error) {
    tampilError(err, terjemahError(error));
  } finally {
    tombol.disabled = false;
  }
}

function terjemahError(error) {
  const pesan = error?.message || "Terjadi kesalahan. Coba lagi.";
  if (/invalid login credentials/i.test(pesan)) return "Email atau kata sandi salah.";
  if (/already registered/i.test(pesan)) return "Email ini sudah terdaftar. Silakan masuk.";
  if (/email not confirmed/i.test(pesan)) return "Email belum dikonfirmasi. Cek kotak masuk emailmu.";
  if (/password should be at least/i.test(pesan)) return "Kata sandi minimal 6 karakter.";
  if (/rate limit/i.test(pesan)) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  return pesan;
}

function perbaruiTombolAkun() {
  const tombol = $("#btn-akun");
  if (state.user) {
    const nama = state.user.user_metadata?.nama || state.user.email.split("@")[0];
    tombol.textContent = `Keluar (${nama})`;
  } else {
    tombol.textContent = "Masuk";
  }
}

async function keluar() {
  await supabase.auth.signOut();
  toast("Kamu sudah keluar");
}

async function mulaiAuth() {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  state.user = data.session?.user ?? null;
  perbaruiTombolAkun();

  supabase.auth.onAuthStateChange((_event, session) => {
    state.user = session?.user ?? null;
    perbaruiTombolAkun();
    if (state.user && state.lanjutCheckout) {
      state.lanjutCheckout = false;
      bukaCheckout();
    }
  });
}

/* =========================================================
   6. CHECKOUT
   ========================================================= */
function mulaiCheckout() {
  if (!state.keranjang.length) return;
  if (!state.user) {
    state.lanjutCheckout = true;
    tutupKeranjang();
    toast("Masuk dulu untuk melanjutkan checkout");
    bukaAuth("masuk");
    return;
  }
  bukaCheckout();
}

function bukaCheckout() {
  tutupKeranjang();
  $("#form-checkout").hidden = false;
  $("#co-sukses").hidden = true;
  tampilError($("#co-error"), "");

  $("#ringkasan-pesanan").innerHTML = state.keranjang
    .map((i) => `<li><span>${esc(i.nama)}<small>Ukuran ${esc(i.ukuran)} × ${i.qty}</small></span><span>${rupiah(i.harga * i.qty)}</span></li>`)
    .join("");
  $("#total-checkout").textContent = rupiah(totalKeranjang());

  const nama = $("#co-nama");
  if (!nama.value) nama.value = state.user?.user_metadata?.nama || "";

  $("#dlg-checkout").showModal();
  nama.focus();
}

async function kirimPesanan(e) {
  e.preventDefault();
  const err = $("#co-error");
  tampilError(err, "");

  const nama = $("#co-nama").value.trim();
  const telepon = $("#co-telepon").value.trim();
  const alamat = $("#co-alamat").value.trim();

  if (!nama || !telepon || !alamat) {
    tampilError(err, "Lengkapi nama, nomor telepon, dan alamat.");
    return;
  }
  if (!/^[0-9+\-\s]{8,16}$/.test(telepon)) {
    tampilError(err, "Nomor telepon tidak valid. Contoh: 081234567890.");
    return;
  }
  if (!supabase || !state.user) {
    tampilError(err, "Kamu harus masuk dan Supabase harus terhubung untuk membuat pesanan.");
    return;
  }

  const tombol = $("#co-submit");
  tombol.disabled = true;
  tombol.textContent = "Memproses…";

  try {
    // Harga dihitung ulang di database, bukan dari browser
    const { data: idPesanan, error } = await supabase.rpc("buat_pesanan", {
      p_nama: nama,
      p_telepon: telepon,
      p_alamat: alamat,
      p_items: state.keranjang.map((i) => ({ product_id: i.id, ukuran: i.ukuran, qty: i.qty })),
    });
    if (error) throw error;

    state.keranjang = [];
    simpanKeranjang();
    renderKeranjang();

    $("#form-checkout").hidden = true;
    $("#co-sukses-teks").textContent = `Nomor pesanan #${idPesanan}. Kami akan menghubungi ${nama} lewat nomor ${telepon} untuk konfirmasi pembayaran dan pengiriman.`;
    $("#co-sukses").hidden = false;
  } catch (error) {
    tampilError(err, terjemahError(error));
  } finally {
    tombol.disabled = false;
    tombol.textContent = "Buat pesanan";
  }
}

/* =========================================================
   7. EVENT
   ========================================================= */
function pasangEvent() {
  // Filter kategori
  $("#filter").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-kategori]");
    if (!chip) return;
    state.kategori = chip.dataset.kategori;
    renderFilter();
    renderProduk();
  });

  // Tambah ke keranjang
  $("#daftar-produk").addEventListener("click", (e) => {
    const tombol = e.target.closest("[data-tambah]");
    if (!tombol) return;
    const id = tombol.dataset.tambah;
    const pilih = $(`input[name="ukuran-${id}"]:checked`);
    tambahKeKeranjang(id, pilih ? pilih.value : "M");
  });

  // Isi keranjang
  $("#isi-keranjang").addEventListener("click", (e) => {
    const q = e.target.closest("[data-qty]");
    if (q) return ubahQty(q.dataset.id, q.dataset.ukuran, Number(q.dataset.qty));
    const h = e.target.closest("[data-hapus]");
    if (h) hapusItem(h.dataset.id, h.dataset.ukuran);
  });

  $("#btn-keranjang").addEventListener("click", bukaKeranjang);
  $("#tutup-keranjang").addEventListener("click", tutupKeranjang);
  $("#overlay").addEventListener("click", tutupKeranjang);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") tutupKeranjang();
  });
  $("#btn-checkout").addEventListener("click", mulaiCheckout);

  // Akun
  $("#btn-akun").addEventListener("click", () => (state.user ? keluar() : bukaAuth("masuk")));
  $$(".tab").forEach((t) => t.addEventListener("click", () => setModeAuth(t.dataset.mode)));
  $("#form-auth").addEventListener("submit", kirimAuth);
  $("#form-checkout").addEventListener("submit", kirimPesanan);

  // Tombol tutup di dalam dialog
  $$("dialog [data-tutup]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

  // Klik di luar dialog menutupnya
  $$("dialog").forEach((d) =>
    d.addEventListener("click", (e) => {
      if (e.target === d) d.close();
    })
  );
}

/* =========================================================
   8. MULAI
   ========================================================= */
$("#tahun").textContent = new Date().getFullYear();
pasangEvent();
renderKeranjang();
mulaiAuth();
muatProduk();
