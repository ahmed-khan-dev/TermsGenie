alter table public.users
add column if not exists policies_used integer not null default 0;
