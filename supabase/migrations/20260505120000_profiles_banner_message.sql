alter table public.profiles
  add column if not exists banner_message text;

update public.profiles
set banner_message = 'I ADORE YOU BABY - matthew'
where id = (
  select id from auth.users where lower(email) = 'niccum8@gmail.com'
);
