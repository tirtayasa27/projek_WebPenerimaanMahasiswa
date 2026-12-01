create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  registration_number text not null unique,
  role text not null default 'applicant' check (role in ('applicant', 'admin')),
  full_name text not null,
  email text not null,
  phone text not null default '',
  birth_place text not null default '',
  birth_date date,
  gender text not null default '',
  address text not null default '',
  school text not null default '',
  biodata_details jsonb not null default '{}'::jsonb,
  study_choice text not null default '',
  second_choice text not null default '',
  path text not null default '',
  documents jsonb not null default '{}'::jsonb,
  verification text not null default 'Draft',
  result text not null default 'Belum diumumkan',
  review_note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.profiles add column if not exists documents jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists biodata_details jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists verification text not null default 'Draft';
alter table public.profiles add column if not exists result text not null default 'Belum diumumkan';
alter table public.profiles add column if not exists review_note text not null default '';

create unique index if not exists profiles_user_id_unique on public.profiles(user_id);

create or replace function public.is_pmb_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_pmb_admin() from public;
grant execute on function public.is_pmb_admin() to authenticated;

alter table public.profiles enable row level security;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles_select_owner_or_admin" on public.profiles;
create policy "profiles_select_owner_or_admin"
  on public.profiles for select to authenticated
  using (user_id = auth.uid() or public.is_pmb_admin());

drop policy if exists "profiles_insert_applicant" on public.profiles;
create policy "profiles_insert_applicant"
  on public.profiles for insert to authenticated
  with check (user_id = auth.uid() and role = 'applicant');

drop policy if exists "profiles_update_owner_or_admin" on public.profiles;
create policy "profiles_update_owner_or_admin"
  on public.profiles for update to authenticated
  using (user_id = auth.uid() or public.is_pmb_admin())
  with check ((user_id = auth.uid() and role = 'applicant') or public.is_pmb_admin());

create or replace function public.guard_applicant_profile_changes()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null
    or auth.role() = 'service_role'
    or public.is_pmb_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.created_at := now();
    if new.role <> 'applicant'
      or new.verification <> 'Draft'
      or new.result <> 'Belum diumumkan'
      or new.review_note <> '' then
      raise exception 'Pendaftar hanya dapat membuat profil dengan status awal.';
    end if;
    return new;
  end if;

  if new.role <> old.role then
    raise exception 'Pendaftar tidak dapat mengubah peran akun.';
  end if;

  if new.user_id is distinct from old.user_id
    or new.registration_number is distinct from old.registration_number
    or new.created_at is distinct from old.created_at then
    raise exception 'Identitas pendaftaran dan waktu pembuatan tidak dapat diubah.';
  end if;

  if (
    new.verification is distinct from old.verification
    or new.result is distinct from old.result
    or new.review_note is distinct from old.review_note
  ) then
    raise exception 'Status verifikasi, hasil seleksi, dan catatan hanya dapat diubah panitia.';
  end if;

  if new.documents is distinct from old.documents
    and current_setting('app.pmb_document_upload', true) is distinct from 'on' then
    raise exception 'Dokumen hanya dapat ditautkan melalui proses unggah yang tervalidasi.';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_applicant_changes on public.profiles;
create trigger profiles_guard_applicant_changes
  before insert or update on public.profiles
  for each row execute function public.guard_applicant_profile_changes();

create or replace function public.submit_pmb_application(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  applicant public.profiles%rowtype;
  personal jsonb;
  family jsonb;
  education jsonb;
  required_value text;
  document_type text;
begin
  if p_user_id is null or auth.role() is distinct from 'service_role' then
    raise exception 'Pengiriman pendaftaran hanya dapat diproses oleh server.';
  end if;

  select *
    into applicant
    from public.profiles
    where user_id = p_user_id and role = 'applicant'
    for update;
  if not found then
    raise exception 'Profil pendaftar tidak ditemukan.';
  end if;
  if applicant.verification not in ('Draft', 'Perlu perbaikan')
    or applicant.result <> 'Belum diumumkan' then
    raise exception 'Pendaftaran hanya dapat dikirim saat berstatus draft atau perlu perbaikan.';
  end if;

  personal := coalesce(applicant.biodata_details->'personal', '{}'::jsonb);
  family := coalesce(applicant.biodata_details->'family', '{}'::jsonb);
  education := applicant.biodata_details->'educationHistory';

  foreach required_value in array array[
    applicant.full_name, applicant.email, applicant.phone, applicant.birth_place,
    applicant.birth_date::text, applicant.gender, applicant.address,
    applicant.study_choice, applicant.second_choice, applicant.path,
    personal->>'rt', personal->>'rw', personal->>'village', personal->>'district',
    personal->>'postalCode', personal->>'guardianName', personal->>'identityType',
    personal->>'identityNumber', personal->>'citizenship', personal->>'fundingSource',
    personal->>'religion', personal->>'bloodType', personal->>'insuranceNumber',
    personal->>'nisn', personal->>'disability',
    family->>'firstGeneration', family->>'fatherName', family->>'fatherStatus',
    family->>'motherStatus', family->>'fatherJobCategory', family->>'parentPhone',
    family->>'birthOrder', family->>'motherJobCategory', family->>'fatherIdNumber',
    family->>'motherIdNumber', family->>'familyCardNumber'
  ]
  loop
    if nullif(btrim(required_value), '') is null then
      raise exception 'Lengkapi semua biodata, riwayat pendidikan, informasi keluarga, dan pilihan studi sebelum mengirim.';
    end if;
  end loop;

  if applicant.study_choice = applicant.second_choice then
    raise exception 'Pilihan program studi pertama dan kedua harus berbeda.';
  end if;

  if personal->>'fundingSource' = 'Lainnya'
    and nullif(btrim(personal->>'otherFundingSource'), '') is null then
    raise exception 'Lengkapi sumber dana lainnya.';
  end if;

  if jsonb_typeof(education) is distinct from 'array' then
    raise exception 'Lengkapi minimal dua riwayat pendidikan.';
  end if;
  if jsonb_array_length(education) < 2 then
    raise exception 'Lengkapi minimal dua riwayat pendidikan.';
  end if;
  if exists (
    select 1
      from jsonb_array_elements(education) as history(record)
      where nullif(btrim(history.record->>'institution'), '') is null
        or nullif(btrim(history.record->>'level'), '') is null
        or nullif(btrim(history.record->>'npsn'), '') is null
        or nullif(btrim(history.record->>'status'), '') is null
        or nullif(btrim(history.record->>'graduationYear'), '') is null
  ) then
    raise exception 'Lengkapi data wajib pada semua riwayat pendidikan.';
  end if;

  if family->>'fatherJobCategory' <> 'Tidak bekerja'
    and (
      nullif(btrim(family->>'fatherInstitution'), '') is null
      or nullif(btrim(family->>'fatherJobType'), '') is null
      or nullif(btrim(family->>'fatherJobLevel'), '') is null
    ) then
    raise exception 'Lengkapi informasi pekerjaan ayah/wali.';
  end if;
  if family->>'motherJobCategory' <> 'Tidak bekerja'
    and (
      nullif(btrim(family->>'motherInstitution'), '') is null
      or nullif(btrim(family->>'motherJobType'), '') is null
      or nullif(btrim(family->>'motherJobLevel'), '') is null
    ) then
    raise exception 'Lengkapi informasi pekerjaan ibu/wali.';
  end if;
  if family->>'fatherJobCategory' = 'Lainnya'
    and nullif(btrim(family->>'fatherOccupationDescription'), '') is null then
    raise exception 'Jelaskan pekerjaan ayah/wali.';
  end if;
  if family->>'motherJobCategory' = 'Lainnya'
    and nullif(btrim(family->>'motherOccupationDescription'), '') is null then
    raise exception 'Jelaskan pekerjaan ibu/wali.';
  end if;

  foreach document_type in array array['ijazah', 'identitas', 'pasfoto', 'rapor']
  loop
    if nullif(applicant.documents->>document_type, '') is null
      or applicant.documents->>document_type not like applicant.registration_number || '/%' then
      raise exception 'Unggah semua dokumen wajib sebelum mengirim pendaftaran.';
    end if;
  end loop;

  update public.profiles
    set verification = 'Diajukan',
        review_note = ''
    where user_id = p_user_id;

  return applicant.registration_number;
end;
$$;

revoke all on function public.guard_applicant_profile_changes() from public;
revoke all on function public.submit_pmb_application(uuid) from public, anon, authenticated;
grant execute on function public.submit_pmb_application(uuid) to service_role;

create or replace function public.save_pmb_document(
  p_user_id uuid,
  p_registration_number text,
  p_doc_type text,
  p_object_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  saved_documents jsonb;
begin
  if p_user_id is null
    or auth.role() is distinct from 'service_role'
    or p_doc_type not in ('ijazah', 'identitas', 'pasfoto', 'rapor')
    or p_object_key not like p_registration_number || '/' || p_doc_type || '-%' then
    raise exception 'Referensi dokumen tidak valid.';
  end if;

  update public.profiles
    set documents = jsonb_set(
      coalesce(documents, '{}'::jsonb),
      array[p_doc_type],
      to_jsonb(p_object_key),
      true
    )
    where user_id = p_user_id
      and registration_number = p_registration_number
      and role = 'applicant'
    returning documents into saved_documents;

  if not found then
    raise exception 'Profil pendaftar tidak ditemukan.';
  end if;

  return saved_documents;
end;
$$;

revoke all on function public.save_pmb_document(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.save_pmb_document(uuid, text, text, text) to service_role;

create sequence if not exists public.pmb_registration_seq start with 1;

do $$
declare
  highest_registration bigint;
  sequence_value bigint;
begin
  select coalesce(max(substring(registration_number from '-([0-9]+)$')::bigint), 0)
    into highest_registration
    from public.profiles
    where registration_number ~ '^PMB[0-9]{2}-[0-9]+$';
  select last_value into sequence_value from public.pmb_registration_seq;
  if highest_registration > sequence_value then
    perform setval('public.pmb_registration_seq', highest_registration, true);
  end if;
end;
$$;

create or replace function public.next_pmb_registration_number()
returns text
language sql
security definer
set search_path = public
as $$
  select 'PMB' || to_char(current_date, 'YY') || '-' ||
    lpad(nextval('public.pmb_registration_seq')::text, 4, '0');
$$;

revoke all on function public.next_pmb_registration_number() from public;
grant execute on function public.next_pmb_registration_number() to authenticated;

create table if not exists public.portal_content (
  id integer primary key check (id = 1),
  programs jsonb not null default '[]'::jsonb,
  schedules jsonb not null default '[]'::jsonb,
  routes jsonb not null default '[]'::jsonb,
  announcements jsonb not null default '[]'::jsonb,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

alter table public.portal_content enable row level security;
grant select on public.portal_content to anon, authenticated;
grant insert, update on public.portal_content to authenticated;

drop policy if exists "portal_content_public_read" on public.portal_content;
create policy "portal_content_public_read"
  on public.portal_content for select to anon, authenticated
  using (true);

drop policy if exists "portal_content_admin_insert" on public.portal_content;
create policy "portal_content_admin_insert"
  on public.portal_content for insert to authenticated
  with check (public.is_pmb_admin());

drop policy if exists "portal_content_admin_update" on public.portal_content;
create policy "portal_content_admin_update"
  on public.portal_content for update to authenticated
  using (public.is_pmb_admin())
  with check (public.is_pmb_admin());

insert into public.portal_content (id, programs, schedules, routes, announcements)
values (
  1,
  '[
    {"name":"Informatika","faculty":"Fakultas Teknologi","quota":120,"icon":"⌘","description":"Bangun solusi digital untuk masa depan."},
    {"name":"Manajemen","faculty":"Fakultas Ekonomi","quota":100,"icon":"↗","description":"Pimpin bisnis dan ciptakan peluang."},
    {"name":"Psikologi","faculty":"Fakultas Humaniora","quota":80,"icon":"◉","description":"Pahami manusia, hadirkan perubahan."},
    {"name":"Ilmu Komunikasi","faculty":"Fakultas Humaniora","quota":90,"icon":"✳","description":"Ceritakan ide yang menggerakkan dunia."},
    {"name":"Sistem Informasi","faculty":"Fakultas Teknologi","quota":90,"icon":"▦","description":"Hubungkan teknologi dan strategi bisnis."},
    {"name":"Akuntansi","faculty":"Fakultas Ekonomi","quota":80,"icon":"◫","description":"Jadi ahli keuangan yang berdampak."},
    {"name":"Desain Komunikasi Visual","faculty":"Fakultas Desain","quota":60,"icon":"✎","description":"Wujudkan gagasan melalui desain."},
    {"name":"Teknik Industri","faculty":"Fakultas Teknologi","quota":75,"icon":"⚙","description":"Rancang sistem yang lebih efisien."}
  ]'::jsonb,
  '[
    {"date":"01 Apr – 30 Jun 2026","title":"Pendaftaran gelombang 1","status":"Selesai"},
    {"date":"05 Jul 2026","title":"Ujian seleksi gelombang 1","status":"Selesai"},
    {"date":"12 Jul 2026","title":"Pengumuman hasil seleksi","status":"Selesai"}
  ]'::jsonb,
  '[
    {"name":"Reguler","description":"Seleksi melalui tes potensi akademik berbasis komputer.","status":"Aktif"},
    {"name":"Prestasi","description":"Apresiasi untuk pencapaian akademik maupun non-akademik.","status":"Aktif"},
    {"name":"Beasiswa","description":"Dukungan pendidikan untuk potensi yang layak diperjuangkan.","status":"Aktif"}
  ]'::jsonb,
  '[
    {"date":"INFO PMB","title":"Pantau informasi penerimaan mahasiswa baru","body":"Jadwal dan persyaratan terbaru akan diumumkan melalui portal PMB."},
    {"date":"INFO BEASISWA","title":"Tanyakan informasi beasiswa","body":"Hubungi tim PMB untuk mengetahui persyaratan, kuota, dan jadwal beasiswa."},
    {"date":"PROGRAM STUDI","title":"Kenali program studi pilihanmu","body":"Telusuri informasi program studi dan jalur penerimaan yang tersedia."}
  ]'::jsonb
)
on conflict (id) do nothing;

update public.portal_content
set schedules = (
  select jsonb_agg(
    case
      when entry->>'date' in ('01 Apr – 30 Jun 2026', '05 Jul 2026', '12 Jul 2026')
        then jsonb_set(entry, '{status}', '"Selesai"'::jsonb)
      else entry
    end
    order by ordinal
  )
  from jsonb_array_elements(schedules) with ordinality as schedule(entry, ordinal)
)
where id = 1
  and schedules @> '[{"date":"01 Apr – 30 Jun 2026","title":"Pendaftaran gelombang 1"}]'::jsonb;

update public.portal_content
set announcements = (
  select jsonb_agg(
    case entry->>'title'
      when 'Pendaftaran mahasiswa baru gelombang 1 telah dibuka' then
        '{"date":"INFO PMB","title":"Pantau informasi penerimaan mahasiswa baru","body":"Jadwal dan persyaratan terbaru akan diumumkan melalui portal PMB."}'::jsonb
      when 'Beasiswa Cakrawala untuk calon mahasiswa berprestasi' then
        '{"date":"INFO BEASISWA","title":"Tanyakan informasi beasiswa","body":"Hubungi tim PMB untuk mengetahui persyaratan, kuota, dan jadwal beasiswa."}'::jsonb
      when 'Kenali lebih dekat program studi pilihanmu' then
        '{"date":"PROGRAM STUDI","title":"Kenali program studi pilihanmu","body":"Telusuri informasi program studi dan jalur penerimaan yang tersedia."}'::jsonb
      else entry
    end
    order by ordinal
  )
  from jsonb_array_elements(announcements) with ordinality as announcement(entry, ordinal)
)
where id = 1
  and announcements @> '[{"title":"Pendaftaran mahasiswa baru gelombang 1 telah dibuka"}]'::jsonb;
