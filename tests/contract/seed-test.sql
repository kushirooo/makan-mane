-- Test-only seed. Runs after the migration, so the revokes and row level security in it
-- are already in place; the inserts below run as the database owner.
\set ON_ERROR_STOP 1
insert into locations (code, name, location_group, sort_order) values
  ('KTR', 'Kolej Tun Razak', 'kolej', 1),
  ('FKE', 'Fakulti Kejuruteraan Elektrik', 'fakulti', 2),
  ('TU',  'Taman Universiti', 'luar', 3),
  ('KTF', 'Kolej Tun Fatimah', 'kolej', 4),
  ('Arked Meranti', 'Arked Meranti', 'arked', 5);
insert into food_types (name, sort_order) values ('Nasi Campur', 1), ('Ayam Gepuk', 2), ('Western', 3);

-- id 1..25 active, 26 hidden
insert into restaurants (name, address, lat, lng, walking_minutes, price_level, halal_status, is_vegetarian, location_id, cover_image_path, maps_url, social_links, last_verified)
select format('Kedai %s', lpad(g::text, 2, '0')), 'K01, Kolej Tun Razak', 1.5586, 103.6376,
       case when g % 3 = 0 then null else 5 end, 1 + (g % 4), case when g % 5 = 0 then null else 'halal' end,
       g % 2 = 0, case when g % 3 = 0 then 3 when g % 3 = 1 then 1 else 2 end,
       format('restaurants/%s/cover.webp', g), null,
       case when g = 1 then '{"instagram": "https://instagram.com/kedai01"}'::jsonb else '{}'::jsonb end,
       date '2026-11-20'
from generate_series(1, 25) g;
update restaurants set name = 'Kafe 100% Sedap' where id = 24;
update restaurants set name = 'Nasi_Lemak Corner' where id = 25;
insert into restaurants (name, price_level, location_id, is_active) values ('Hidden Place', 1, 1, false);

-- Place 4 sits in an arked and is also tagged KTF; its main location is repeated as a
-- tag on purpose. The hidden place carries a tag so its tags can be checked for privacy.
update restaurants set location_id = 5 where id = 4;
insert into restaurant_locations (restaurant_id, location_id, sort_order) values (4, 5, 0), (4, 4, 1), (26, 4, 0);

insert into restaurant_food_types values (1, 2, 1), (1, 1, 0), (2, 3, 0), (26, 1, 0);
insert into opening_hours (restaurant_id, day_of_week, opens_at, closes_at) values
  (1, 5, '11:00', '15:00'), (1, 5, '18:00', '02:00'), (2, 0, '00:00', '00:00');
insert into menu_images (restaurant_id, image_path, sort_order) values
  (1, 'restaurants/1/menu-2.webp', 2), (1, 'restaurants/1/menu-1.webp', 1);

-- 25 approved reviews on place 1 (oldest first), 1 pending, 1 on the hidden place
insert into reviews (restaurant_id, username, rating, body, created_at, is_approved)
select 1, case when g % 4 = 0 then null else format('user%s', g) end, 1 + (g % 5), format('Review %s', g),
       timestamptz '2026-11-01 12:00+08' + make_interval(days => g), true
from generate_series(1, 25) g;
insert into reviews (restaurant_id, rating, is_approved) values (1, 1, false), (26, 5, true);

insert into collections (title, sort_order) values ('Murah² Pls', 1), ('Port lepak', 2), ('Empty', 3);
insert into restaurant_collections select 1, g, g from generate_series(1, 12) g;
insert into restaurant_collections values (2, 26, 1), (2, 3, 2), (3, 26, 1);
