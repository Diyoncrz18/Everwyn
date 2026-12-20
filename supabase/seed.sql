-- Local development only: demo account with sample data.
-- Email: demo@everwyn.test, password: everwyn-demo
with demo as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
    'demo@everwyn.test', extensions.crypt('everwyn-demo', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
  )
  returning id, email
)
insert into auth.identities (user_id, provider_id, provider, identity_data, created_at, updated_at)
select id, id::text, 'email', jsonb_build_object('sub', id::text, 'email', email), now(), now()
from demo;

insert into public.transactions (user_id, type, amount, category, occurred_on)
select u.id, t.type, t.amount, t.category, current_date - t.days_ago
from auth.users u
cross join (values
  ('income', 8500000, 'Gaji', 27), ('income', 2750000, 'Proyek lepas', 16),
  ('income', 1200000, 'Proyek lepas', 5), ('income', 9400000, 'Gaji', 45),
  ('expense', 1800000, 'Sewa', 26), ('expense', 350000, 'Belanja', 22),
  ('expense', 640000, 'Tagihan', 18), ('expense', 225000, 'Transportasi', 13),
  ('expense', 980000, 'Peralatan', 9), ('expense', 410000, 'Belanja', 4),
  ('expense', 150000, 'Makan', 1), ('expense', 5200000, 'Sewa', 40)
) as t (type, amount, category, days_ago)
where u.email = 'demo@everwyn.test';

insert into public.meetings (user_id, title, starts_at, ends_at, location)
select u.id, m.title, m.starts_at, m.starts_at + interval '1 hour', m.location
from auth.users u
cross join (values
  ('Kickoff desain aplikasi', now() + interval '1 day 3 hours', 'Google Meet'),
  ('Review progres mingguan', now() + interval '3 days', 'Kantor klien'),
  ('Diskusi rencana kuartal depan', now() + interval '9 days', null)
) as m (title, starts_at, location)
where u.email = 'demo@everwyn.test';

insert into public.projects (user_id, name, status, due_date)
select u.id, p.name, p.status, current_date + p.due_in
from auth.users u
cross join (values
  ('Aplikasi kasir', 'active', 12), ('Website portofolio', 'active', -2),
  ('Integrasi pembayaran', 'on_hold', 30), ('Riset produk baru', 'planned', null),
  ('Landing page klien', 'done', -10)
) as p (name, status, due_in)
where u.email = 'demo@everwyn.test';

update public.transactions t set project_id = p.id
from public.projects p
where p.user_id = t.user_id and p.name = 'Aplikasi kasir' and t.category in ('Proyek lepas', 'Peralatan');

update public.meetings m set project_id = p.id
from public.projects p
where p.user_id = m.user_id and p.name = 'Aplikasi kasir' and m.title <> 'Diskusi rencana kuartal depan';

insert into public.clients (user_id, name, company, email, phone)
select u.id, c.name, c.company, c.email, c.phone
from auth.users u
cross join (values
  ('Budi Santoso', 'PT Sinar Jaya', 'budi@sinarjaya.test', '+62 812-0000-1111'),
  ('Toko Maju', null, null, '0812-3456-7890'),
  ('Rina Wijaya', null, null, null)
) as c (name, company, email, phone)
where u.email = 'demo@everwyn.test';

update public.projects p set client_id = c.id
from public.clients c
where c.user_id = p.user_id and (c.name, p.name) in (
  ('Budi Santoso', 'Aplikasi kasir'), ('Budi Santoso', 'Landing page klien'),
  ('Toko Maju', 'Integrasi pembayaran')
);

insert into public.note_boxes (user_id, name, icon, color, pinned)
select u.id, b.name, b.icon, b.color, b.pinned
from auth.users u
cross join (values
  ('Ide bisnis', 'lightbulb', 'teal', true), ('Klien', 'briefcase', 'blue', false),
  ('Bacaan', 'book', 'amber', false)
) as b (name, icon, color, pinned)
where u.email = 'demo@everwyn.test';

insert into public.notes (user_id, box_id, title, content, color, tags, pinned, updated_at)
select b.user_id, b.id, n.title, n.content, n.color, n.tags, n.pinned, now() - n.age
from public.note_boxes b
join auth.users u on u.id = b.user_id
join (values
  ('Ide bisnis', 'Ide: aplikasi kasir untuk UMKM', E'Masalah: banyak warung masih mencatat penjualan di buku.\n\nSolusi: aplikasi kasir sederhana yang bisa dipakai tanpa internet.\n\nLangkah awal:\n- Wawancara 5 pemilik warung\n- Buat prototipe halaman penjualan\n- Uji harga langganan bulanan', 'teal', array['aplikasi', 'umkm'], true, interval '0'),
  ('Ide bisnis', 'Paket perawatan website', E'Tawarkan ke klien lama: pembaruan, cadangan data, dan laporan bulanan dengan harga tetap.', 'amber', array['jasa'], false, interval '2 days'),
  ('Ide bisnis', '', 'Kelas singkat membuat toko online, sekali sebulan di akhir pekan.', 'gray', array['jasa', 'umkm'], false, interval '3 days'),
  ('Klien', 'Pertanyaan untuk meeting klien', E'- Siapa yang menyetujui desain akhir?\n- Kapan konten siap?\n- Berapa anggaran iklannya?', 'blue', array['meeting'], false, interval '6 days'),
  ('Bacaan', 'Panduan Row Level Security', 'https://supabase.com/docs/guides/database/postgres/row-level-security', 'gray', array['database'], false, interval '4 days')
) as n (box, title, content, color, tags, pinned, age) on n.box = b.name
where u.email = 'demo@everwyn.test';

insert into public.assets (user_id, name, category, status, purchased_on, purchase_price, current_value, warranty_until, location)
select u.id, a.name, a.category, a.status, current_date - a.bought_ago, a.price, a.value, current_date + a.warranty_in, a.location
from auth.users u
cross join (values
  ('Laptop kerja', 'electronics', 'owned', 400, 18000000, 13000000, 20, 'Rumah'),
  ('Motor matic', 'vehicle', 'owned', 900, 24500000, 17000000, null, 'Garasi'),
  ('Emas batangan 10 gram', 'jewelry', 'owned', 300, 11000000, 13500000, null, 'Brankas'),
  ('Ponsel lama', 'electronics', 'sold', 1200, 6500000, 2000000, -800, null)
) as a (name, category, status, bought_ago, price, value, warranty_in, location)
where u.email = 'demo@everwyn.test';

insert into public.budgets (user_id, category, amount)
select u.id, b.category, b.amount
from auth.users u
cross join (values
  ('Makan', 2000000),
  ('Belanja', 600000),
  ('Transportasi', 500000),
  ('Tagihan', 700000)
) as b (category, amount)
where u.email = 'demo@everwyn.test';

insert into public.bills (user_id, name, amount, category, repeat, due_day, next_due_on, active)
select u.id, b.name, b.amount, b.category, b.repeat,
  extract(day from current_date + b.due_in), current_date + b.due_in, b.active
from auth.users u
cross join (values
  ('Internet', 400000, 'Tagihan', 'monthly', -2, true),
  ('Listrik', 350000, 'Tagihan', 'monthly', 3, true),
  ('Sewa', 1800000, 'Tagihan', 'monthly', 12, true),
  ('Langganan musik', 55000, 'Langganan', 'monthly', 20, true),
  ('Domain', 200000, 'Langganan', 'yearly', 85, true),
  ('Gym', 300000, 'Tagihan', 'monthly', 15, false)
) as b (name, amount, category, repeat, due_in, active)
where u.email = 'demo@everwyn.test';

insert into public.debts (user_id, kind, person, amount, started_on, due_on, notes)
select u.id, d.kind, d.person, d.amount, current_date - d.started_ago, current_date + d.due_in, d.notes
from auth.users u
cross join (values
  ('payable', 'Koperasi kantor', 5000000, 60, 5, 'Pinjaman renovasi'),
  ('payable', 'Andi', 200000, 12, null, null),
  ('receivable', 'Rina', 1500000, 45, 20, null),
  ('receivable', 'Dimas', 300000, 30, -4, null),
  ('payable', 'Budi', 750000, 90, -30, 'Servis motor')
) as d (kind, person, amount, started_ago, due_in, notes)
where u.email = 'demo@everwyn.test';

insert into public.debt_payments (user_id, debt_id, amount, paid_on)
select d.user_id, d.id, p.amount, current_date - p.paid_ago
from public.debts d
join auth.users u on u.id = d.user_id
join (values
  ('Koperasi kantor', 1000000, 30), ('Koperasi kantor', 1000000, 2),
  ('Rina', 500000, 10), ('Budi', 750000, 35)
) as p (person, amount, paid_ago) on p.person = d.person
where u.email = 'demo@everwyn.test';

insert into public.invoices (user_id, client_id, project_id, number, issued_on, due_on, items, tax_rate, notes, status, paid_on)
select u.id, c.id, p.id, 'INV-' || to_char(current_date - i.issued_ago, 'YYYY') || '-' || i.seq,
  current_date - i.issued_ago, current_date - i.issued_ago + 14, i.items::jsonb, i.tax_rate, i.notes,
  i.status, current_date - i.paid_ago
from auth.users u
cross join (values
  ('001', 'Budi Santoso', 'Aplikasi kasir', 40, '[{"description": "Desain antarmuka kasir", "quantity": 1, "unit_price": 2000000}, {"description": "Fitur laporan penjualan", "quantity": 2, "unit_price": 1250000}]', 11, null, 'paid', 3),
  ('002', 'Budi Santoso', 'Landing page klien', 20, '[{"description": "Landing page", "quantity": 1, "unit_price": 3500000}]', 0, 'Pembayaran lewat transfer bank.', 'sent', null),
  ('003', 'Toko Maju', 'Integrasi pembayaran', 0, '[{"description": "Integrasi gateway pembayaran", "quantity": 1, "unit_price": 6000000}, {"description": "Uji coba dan dokumentasi", "quantity": 8, "unit_price": 250000}]', 11, null, 'draft', null)
) as i (seq, client, project, issued_ago, items, tax_rate, notes, status, paid_ago)
join public.clients c on c.user_id = u.id and c.name = i.client
join public.projects p on p.user_id = u.id and p.name = i.project
where u.email = 'demo@everwyn.test';

insert into public.transactions (user_id, type, amount, category, note, occurred_on, project_id, invoice_id)
select i.user_id, 'income', i.total, 'Faktur', 'Faktur ' || i.number, i.paid_on, i.project_id, i.id
from public.invoices i
join auth.users u on u.id = i.user_id
where u.email = 'demo@everwyn.test' and i.status = 'paid';

insert into private.super_admin (user_id) select id from auth.users where email = 'demo@everwyn.test';
