begin;

create table if not exists public.free_wallpaper_downloads (
  id bigint generated always as identity primary key,
  wallpaper_id text not null,
  created_at timestamptz not null default now()
);

alter table public.free_wallpaper_downloads enable row level security;
revoke all on table public.free_wallpaper_downloads from public, anon, authenticated;
grant insert on table public.free_wallpaper_downloads to service_role;

create index if not exists free_wallpaper_downloads_created_at_idx
  on public.free_wallpaper_downloads (created_at);

commit;
