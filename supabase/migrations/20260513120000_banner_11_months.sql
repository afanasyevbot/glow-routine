update public.profiles
set banner_message = 'Happy 11 months anniversary baby!! I love you so much 💕 - matthew'
where id = (
  select id from auth.users where lower(email) = 'niccum8@gmail.com'
);
