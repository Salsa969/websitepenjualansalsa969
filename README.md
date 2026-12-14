# Sandang Harian: toko baju sederhana

Website statis (HTML, CSS, JavaScript) dengan database dan login dari Supabase, siap di-hosting di Vercel.

## Struktur file

```
toko-baju/
├── index.html     # halaman utama
├── style.css      # tampilan
├── script.js      # logika toko + koneksi Supabase
├── supabase.sql   # tabel, aturan keamanan, fungsi checkout, data contoh
└── README.md
```

## Fitur

- Katalog produk dari tabel `products` (ada filter kategori dan pilihan ukuran)
- Keranjang belanja (tersimpan di browser)
- Daftar dan masuk dengan email + kata sandi (Supabase Auth)
- Checkout dengan data penerima; pesanan masuk ke tabel `orders` dan `order_items`
- Harga dihitung ulang di database, jadi tidak bisa diubah lewat browser

## Langkah 1: Siapkan Supabase

1. Buat akun dan project baru di https://supabase.com.
2. Buka **SQL Editor > New query**, tempel seluruh isi `supabase.sql`, lalu klik **Run**.
3. Buka **Project Settings > API**, salin:
   - **Project URL**
   - **anon public key**
4. Buka `script.js` dan isi dua baris ini:

   ```js
   const SUPABASE_URL = "https://xxxx.supabase.co";
   const SUPABASE_ANON_KEY = "eyJ...";
   ```

   Anon key memang dirancang untuk dipakai di browser. Yang melindungi data adalah Row Level Security di `supabase.sql`. Jangan pernah memakai `service_role` key di file ini.

5. (Opsional, untuk uji coba) Di **Authentication > Providers > Email**, matikan **Confirm email** agar akun baru langsung bisa masuk. Untuk toko sungguhan, sebaiknya tetap aktif.

## Langkah 2: Coba di komputer

File memakai ES module, jadi harus dibuka lewat server lokal (bukan klik dua kali):

```bash
npx serve .
```

Lalu buka alamat yang ditampilkan (biasanya http://localhost:3000).

## Langkah 3: Deploy ke Vercel

**Lewat GitHub (disarankan)**

1. Buat repository GitHub dan unggah keempat file website.
2. Di https://vercel.com, klik **Add New > Project** dan pilih repository tadi.
3. Framework Preset: **Other**. Kosongkan Build Command dan Output Directory.
4. Klik **Deploy**.

**Lewat terminal**

```bash
npm i -g vercel
cd toko-baju
vercel --prod
```

## Langkah 4: Hubungkan domain Vercel ke Supabase

Setelah deploy, salin alamat situsmu (misalnya `https://sandang-harian.vercel.app`), lalu di Supabase buka **Authentication > URL Configuration**:

- **Site URL**: isi dengan alamat Vercel tadi
- **Redirect URLs**: tambahkan alamat yang sama

Ini penting agar link konfirmasi email mengarah ke situsmu, bukan ke localhost.

## Mengelola produk dan pesanan

- Tambah atau ubah produk: **Table Editor > products**. Kolom `image_url` boleh diisi link gambar; jika kosong, tampil ikon pakaian berwarna dari kolom `warna`.
- Lihat pesanan masuk: **Table Editor > orders** dan **order_items**. Ubah kolom `status` secara manual (misalnya `dibayar`, `dikirim`).

## Catatan

- Pembayaran belum otomatis. Setelah pesanan dibuat, kamu menghubungi pembeli untuk konfirmasi pembayaran dan pengiriman. Untuk pembayaran online, tambahkan payment gateway seperti Midtrans atau Xendit.
- Stok belum dikurangi otomatis saat checkout.
- Jika `script.js` belum diisi kunci Supabase, situs tetap tampil dengan produk contoh, tetapi login dan checkout tidak aktif.
