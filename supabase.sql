-- =====================================================
-- Sandang Harian: skema database
-- Jalankan di Supabase > SQL Editor > New query > Run
-- =====================================================

-- 1. Tabel -------------------------------------------------
create table if not exists public.products (
  id          bigint generated always as identity primary key,
  nama        text    not null,
  kategori    text    not null,
  harga       integer not null check (harga >= 0),
  warna       text    default '#2a3b94',
  image_url   text,
  ukuran      text[]  default '{S,M,L,XL}',
  created_at  timestamptz default now()
);

create table if not exists public.orders (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  nama        text not null,
  telepon     text not null,
  alamat      text not null,
  total       integer not null default 0,
  status      text not null default 'menunggu',
  created_at  timestamptz default now()
);

create table if not exists public.order_items (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references public.orders(id) on delete cascade,
  product_id  bigint references public.products(id) on delete set null,
  nama_produk text    not null,
  ukuran      text    not null,
  qty         integer not null check (qty > 0),
  harga       integer not null
);

-- 2. Row Level Security -----------------------------------
alter table public.products    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- Semua orang boleh melihat produk
drop policy if exists "produk dapat dilihat semua" on public.products;
create policy "produk dapat dilihat semua"
  on public.products for select
  using (true);

-- Pengguna hanya boleh melihat pesanannya sendiri
drop policy if exists "lihat pesanan sendiri" on public.orders;
create policy "lihat pesanan sendiri"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "lihat item pesanan sendiri" on public.order_items;
create policy "lihat item pesanan sendiri"
  on public.order_items for select
  to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = auth.uid()
  ));

-- Tidak ada policy insert/update/delete: pesanan hanya bisa dibuat
-- lewat fungsi buat_pesanan() di bawah, supaya harga tidak bisa dimanipulasi.

-- 3. Fungsi checkout --------------------------------------
create or replace function public.buat_pesanan(
  p_nama    text,
  p_telepon text,
  p_alamat  text,
  p_items   jsonb
) returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id bigint;
  v_total    integer := 0;
  v_item     jsonb;
  v_produk   public.products%rowtype;
  v_qty      integer;
  v_ukuran   text;
begin
  if auth.uid() is null then
    raise exception 'Silakan masuk terlebih dahulu';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang kosong';
  end if;

  if coalesce(trim(p_nama), '') = '' or coalesce(trim(p_telepon), '') = ''
     or coalesce(trim(p_alamat), '') = '' then
    raise exception 'Data pengiriman belum lengkap';
  end if;

  insert into public.orders (user_id, nama, telepon, alamat, total)
  values (auth.uid(), trim(p_nama), trim(p_telepon), trim(p_alamat), 0)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_produk
    from public.products
    where id = (v_item->>'product_id')::bigint;

    if not found then
      raise exception 'Produk tidak ditemukan';
    end if;

    v_qty    := (v_item->>'qty')::integer;
    v_ukuran := v_item->>'ukuran';

    if v_qty is null or v_qty < 1 or v_qty > 50 then
      raise exception 'Jumlah barang tidak valid';
    end if;

    if v_ukuran is null or not (v_ukuran = any (v_produk.ukuran)) then
      raise exception 'Ukuran tidak tersedia untuk %', v_produk.nama;
    end if;

    insert into public.order_items (order_id, product_id, nama_produk, ukuran, qty, harga)
    values (v_order_id, v_produk.id, v_produk.nama, v_ukuran, v_qty, v_produk.harga);

    v_total := v_total + v_produk.harga * v_qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.buat_pesanan(text, text, text, jsonb) from public, anon;
grant execute on function public.buat_pesanan(text, text, text, jsonb) to authenticated;

-- 4. Data produk contoh -----------------------------------
insert into public.products (nama, kategori, harga, warna, image_url, ukuran) values
  ('Kaos Polos Katun',            'Kaos',   89000,  '#2a3b94', 'assets/kaos-polos.jpg', '{S,M,L,XL}'),
  ('Kaos Oversize Pasir',         'Kaos',   109000, '#d9b98c', 'assets/kaos-oversize.jpg', '{M,L,XL}'),
  ('Kemeja Linen Lengan Panjang', 'Kemeja', 189000, '#8fb3a6', 'assets/kemeja-linen.jpg', '{S,M,L,XL}'),
  ('Kemeja Flanel Kotak',         'Kemeja', 169000, '#b3261e', 'assets/kemeja-flanel.jpg', '{M,L,XL}'),
  ('Celana Chino Slim',           'Celana', 219000, '#6b705c', 'assets/celana-chino.jpg', '{28,30,32,34}'),
  ('Celana Kargo Hitam',          'Celana', 239000, '#222222', 'assets/celana-kargo.jpg', '{28,30,32,34}'),
  ('Jaket Bomber Ringan',         'Jaket',  299000, '#f4b400', 'assets/jaket-bomber.jpg', '{M,L,XL}'),
  ('Hoodie Fleece Abu',           'Jaket',  249000, '#9aa0b4', 'assets/hoodie.jpg', '{S,M,L,XL}');
