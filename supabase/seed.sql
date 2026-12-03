-- Local development seed data. Every place is fake and no image files are included.

insert into locations (code, name, location_group, sort_order) values
  ('KDSE', 'Kolej Datin Seri Endon', 'kolej', 1),
  ('KTC', 'Kolej Tuanku Canselor', 'kolej', 2),
  ('KTR', 'Kolej Tun Razak', 'kolej', 3),
  ('KRP', 'Kolej Rahman Putra', 'kolej', 4),
  ('KDOJ', 'Kolej Dato'' Onn Jaafar', 'kolej', 5),
  ('KTF', 'Kolej Tun Fatimah', 'kolej', 6),
  ('FKT', 'Fakulti Kejuruteraan Kimia dan Kejuruteraan Tenaga', 'fakulti', 7),
  ('FKM', 'Fakulti Kejuruteraan Mekanikal', 'fakulti', 8),
  ('FKE', 'Fakulti Kejuruteraan Elektrik', 'fakulti', 9),
  ('FS', 'Fakulti Sains', 'fakulti', 10),
  ('FABU', 'Fakulti Alam Bina dan Ukur', 'fakulti', 11),
  ('FEST', 'Fakulti Sains Pendidikan dan Teknologi', 'fakulti', 12),
  ('Taman Universiti', 'Taman Universiti', 'luar', 13),
  ('Taman Pulai Perdana', 'Taman Pulai Perdana', 'luar', 14),
  ('KTDI', 'Kolej Tun Dr Ismail', 'kolej', 15),
  ('KTHO', 'Kolej Tun Hussein Onn', 'kolej', 16),
  ('K9', 'Kolej 9', 'kolej', 17),
  ('K10', 'Kolej 10', 'kolej', 18),
  ('Arked Meranti', 'Arked Meranti', 'arked', 19),
  ('Arked Angkasa', 'Arked Angkasa', 'arked', 20),
  ('Arked Lestari', 'Arked Lestari', 'arked', 21),
  ('Arked KDSE', 'Arked KDSE', 'arked', 22),
  ('Arked Merbau', 'Arked Merbau', 'arked', 23),
  ('Arked Cengal', 'Arked Cengal', 'arked', 24);

insert into food_types (name, sort_order) values
  ('Nasi Campur', 1),
  ('Ayam Gepuk', 2),
  ('Tomyam', 3),
  ('Western', 4);

insert into collections (title, sort_order) values
  ('Nak Dekat² Jer', 1),
  ('Dalam Jelah', 2),
  ('Luar pon bolehhh', 3),
  ('Port lepak', 4),
  ('Elaun Baru Masuk?', 5),
  ('Study and Coffee', 6),
  ('Murah² Pls', 7);

insert into restaurants (
  name, address, lat, lng, walking_minutes, price_level, halal_status,
  is_vegetarian, is_vegan, location_id, cover_image_path, maps_url,
  social_links, last_verified, is_active
)
select v.name, v.address, v.lat, v.lng, v.walking_minutes, v.price_level,
       v.halal_status, v.is_vegetarian, v.is_vegan, l.id,
       v.cover_image_path, v.maps_url, v.social_links::jsonb,
       v.last_verified::date, v.is_active
from (values
  ('Sample Place 01', 'Jalan Contoh 01, Skudai, Johor', 1.5590, 103.6380, 4, 1, 'halal', true, false, 'KDSE', null, null, '{}', '2026-11-20', true),
  ('Sample Place 02', 'Jalan Contoh 02, Skudai, Johor', 1.5600, 103.6400, 6, 1, 'halal', false, false, 'KTC', null, null, '{}', '2026-11-21', true),
  ('Sample Place 03', 'Jalan Contoh 03, Skudai, Johor', 1.5610, 103.6420, 8, 2, 'non_halal', false, false, 'KTR', null, 'https://maps.google.com/?q=Sample+Place+03', '{"instagram":"https://example.com/instagram/sampleplace03"}', '2026-11-22', true),
  ('Sample Place 04', 'Jalan Contoh 04, Skudai, Johor', 1.5620, 103.6440, 5, 2, 'halal', true, true, 'KRP', null, null, '{}', null, true),
  ('Sample Place 05', 'Jalan Contoh 05, Skudai, Johor', 1.5630, 103.6460, 10, 3, 'halal', false, false, 'KDOJ', null, null, '{}', '2026-11-23', true),
  ('Sample Place 06', 'Jalan Contoh 06, Skudai, Johor', 1.5640, 103.6480, 7, 3, null, false, false, 'KTF', null, null, '{}', '2026-11-24', true),
  ('Sample Place 07', 'Jalan Contoh 07, Skudai, Johor', 1.5650, 103.6500, 12, 4, 'halal', true, false, 'FKT', null, null, '{}', '2026-11-25', true),
  ('Sample Place 08', 'Jalan Contoh 08, Skudai, Johor', 1.5660, 103.6520, 3, 1, 'non_halal', false, false, 'FKM', null, null, '{}', null, true),
  ('Sample Place 09', 'Jalan Contoh 09, Skudai, Johor', 1.5670, 103.6540, 9, 2, 'halal', false, true, 'FKE', null, null, '{}', '2026-11-26', true),
  ('Sample Place 10', 'Jalan Contoh 10, Skudai, Johor', 1.5680, 103.6560, 11, 3, null, true, false, 'FS', null, null, '{}', '2026-11-27', true),
  ('Sample Place 11', 'Jalan Contoh 11, Skudai, Johor', 1.5690, 103.6580, 15, 4, 'halal', false, false, 'FABU', null, null, '{}', '2026-11-28', true),
  ('Sample Place 12', 'Jalan Contoh 12, Skudai, Johor', 1.5700, 103.6600, 2, 1, 'non_halal', false, false, 'FEST', null, null, '{}', '2026-11-29', true),
  ('Sample Place 13', 'Jalan Contoh 13, Taman Universiti, Johor', 1.5750, 103.6700, null, 2, 'halal', false, false, 'Taman Universiti', null, null, '{"instagram":"https://example.com/instagram/sampleplace13"}', '2026-11-20', true),
  ('Sample Place 14', 'Jalan Contoh 14, Taman Pulai Perdana, Johor', 1.5800, 103.6800, null, 3, null, false, false, 'Taman Pulai Perdana', null, null, '{}', '2026-11-21', true),
  ('Sample Place 15', 'Jalan Contoh 15, Skudai, Johor', 1.5595, 103.6385, 5, 4, 'halal', false, false, 'Arked Meranti', null, null, '{}', '2026-11-22', true),
  ('Sample Place 16', 'Jalan Contoh 16, Skudai, Johor', 1.5615, 103.6425, 6, 1, 'non_halal', false, false, 'KTR', null, null, '{}', '2026-11-23', true),
  ('Sample Place 17', 'Jalan Contoh 17, Skudai, Johor', 1.5665, 103.6525, 4, 2, null, true, false, 'Arked Angkasa', null, null, '{}', '2026-11-24', true),
  ('Sample Place 18', 'Jalan Contoh 18, Skudai, Johor', 1.5685, 103.6565, 8, 3, 'halal', false, false, 'FS', null, null, '{}', '2026-11-25', true),
  ('Sample Place 19', 'Jalan Contoh 19, Taman Universiti, Johor', 1.5755, 103.6705, null, 4, 'non_halal', false, false, 'Taman Universiti', null, null, '{"facebook":"https://example.com/facebook/sampleplace19"}', '2026-11-26', true),
  ('Sample Place 20', 'Jalan Contoh 20, Skudai, Johor', 1.5695, 103.6585, 20, 2, 'halal', false, false, 'FABU', null, null, '{}', '2026-11-27', false)
) as v(name, address, lat, lng, walking_minutes, price_level, halal_status,
       is_vegetarian, is_vegan, location_code, cover_image_path, maps_url,
       social_links, last_verified, is_active)
join locations l on l.code = v.location_code
order by v.name;

-- Derive each cover path from the row's own id.
update restaurants set cover_image_path = 'restaurants/' || id || '/cover.webp';

insert into restaurant_food_types (restaurant_id, food_type_id, sort_order)
select r.id, f.id, v.sort_order
from (values
  ('Sample Place 01', 'Nasi Campur', 1),
  ('Sample Place 01', 'Ayam Gepuk', 2),
  ('Sample Place 02', 'Nasi Campur', 1),
  ('Sample Place 03', 'Western', 1),
  ('Sample Place 04', 'Ayam Gepuk', 1),
  ('Sample Place 04', 'Nasi Campur', 2),
  ('Sample Place 05', 'Tomyam', 1),
  ('Sample Place 06', 'Nasi Campur', 1),
  ('Sample Place 07', 'Western', 1),
  ('Sample Place 08', 'Ayam Gepuk', 1),
  ('Sample Place 09', 'Tomyam', 1),
  ('Sample Place 10', 'Western', 1),
  ('Sample Place 11', 'Nasi Campur', 1),
  ('Sample Place 12', 'Tomyam', 1),
  ('Sample Place 13', 'Western', 1),
  ('Sample Place 13', 'Nasi Campur', 2),
  ('Sample Place 14', 'Nasi Campur', 1),
  ('Sample Place 15', 'Ayam Gepuk', 1),
  ('Sample Place 16', 'Tomyam', 1),
  ('Sample Place 17', 'Nasi Campur', 1),
  ('Sample Place 17', 'Western', 2),
  ('Sample Place 18', 'Ayam Gepuk', 1),
  ('Sample Place 19', 'Western', 1),
  ('Sample Place 20', 'Tomyam', 1)
) as v(restaurant_name, food_type_name, sort_order)
join restaurants r on r.name = v.restaurant_name
join food_types f on f.name = v.food_type_name;

-- Extra location tags. The main location above stays the one shown on cards and used for
-- walking time; a place is found by any of its tags.
insert into restaurant_locations (restaurant_id, location_id, sort_order)
select r.id, l.id, v.sort_order
from (values
  ('Sample Place 15', 'KTF', 1),
  ('Sample Place 15', 'KRP', 2),
  ('Sample Place 17', 'KTDI', 1),
  ('Sample Place 17', 'K9', 2),
  ('Sample Place 04', 'Arked Merbau', 1),
  ('Sample Place 11', 'Arked Lestari', 1)
) as v(restaurant_name, location_code, sort_order)
join restaurants r on r.name = v.restaurant_name
join locations l on l.code = v.location_code;

insert into opening_hours (restaurant_id, day_of_week, opens_at, closes_at)
select r.id, v.day_of_week, v.opens_at::time, v.closes_at::time
from (values
  -- Split lunch and dinner hours, closed on Sunday.
  ('Sample Place 01', 1, '11:00', '15:00'),
  ('Sample Place 01', 1, '18:00', '22:00'),
  ('Sample Place 01', 2, '11:00', '15:00'),
  ('Sample Place 01', 2, '18:00', '22:00'),
  ('Sample Place 01', 3, '11:00', '15:00'),
  ('Sample Place 01', 3, '18:00', '22:00'),
  ('Sample Place 01', 4, '11:00', '15:00'),
  ('Sample Place 01', 4, '18:00', '22:00'),
  ('Sample Place 01', 5, '11:00', '15:00'),
  ('Sample Place 01', 5, '18:00', '22:00'),
  ('Sample Place 01', 6, '11:00', '15:00'),
  -- Late night: each slot ends after midnight.
  ('Sample Place 02', 0, '18:00', '02:00'),
  ('Sample Place 02', 1, '18:00', '02:00'),
  ('Sample Place 02', 2, '18:00', '02:00'),
  ('Sample Place 02', 3, '18:00', '02:00'),
  ('Sample Place 02', 4, '18:00', '02:00'),
  ('Sample Place 02', 5, '18:00', '02:00'),
  ('Sample Place 02', 6, '18:00', '02:00'),
  -- Open 24 hours.
  ('Sample Place 03', 0, '00:00', '00:00'),
  ('Sample Place 03', 1, '00:00', '00:00'),
  ('Sample Place 03', 2, '00:00', '00:00'),
  ('Sample Place 03', 3, '00:00', '00:00'),
  ('Sample Place 03', 4, '00:00', '00:00'),
  ('Sample Place 03', 5, '00:00', '00:00'),
  ('Sample Place 03', 6, '00:00', '00:00'),
  -- Sample Place 04 has no opening_hours rows on purpose.
  ('Sample Place 05', 0, '10:00', '21:00'),
  ('Sample Place 05', 1, '10:00', '21:00'),
  ('Sample Place 05', 2, '10:00', '21:00'),
  ('Sample Place 05', 3, '10:00', '21:00'),
  ('Sample Place 05', 4, '10:00', '21:00'),
  ('Sample Place 05', 5, '10:00', '21:00'),
  ('Sample Place 05', 6, '10:00', '21:00'),
  ('Sample Place 06', 0, '12:00', '23:00'),
  ('Sample Place 06', 1, '12:00', '23:00'),
  ('Sample Place 06', 2, '12:00', '23:00'),
  ('Sample Place 06', 3, '12:00', '23:00'),
  ('Sample Place 06', 4, '12:00', '23:00'),
  ('Sample Place 06', 5, '12:00', '23:00'),
  ('Sample Place 06', 6, '12:00', '23:00'),
  ('Sample Place 07', 1, '09:00', '18:00'),
  ('Sample Place 07', 2, '09:00', '18:00'),
  ('Sample Place 07', 3, '09:00', '18:00'),
  ('Sample Place 07', 4, '09:00', '18:00'),
  ('Sample Place 07', 5, '09:00', '18:00'),
  ('Sample Place 07', 6, '09:00', '13:00'),
  ('Sample Place 08', 0, '07:00', '19:00'),
  ('Sample Place 08', 1, '07:00', '19:00'),
  ('Sample Place 08', 2, '07:00', '19:00'),
  ('Sample Place 08', 3, '07:00', '19:00'),
  ('Sample Place 08', 4, '07:00', '19:00'),
  ('Sample Place 08', 5, '07:00', '19:00'),
  ('Sample Place 08', 6, '07:00', '19:00'),
  ('Sample Place 09', 1, '08:00', '17:00'),
  ('Sample Place 09', 2, '08:00', '17:00'),
  ('Sample Place 09', 3, '08:00', '17:00'),
  ('Sample Place 09', 4, '08:00', '17:00'),
  ('Sample Place 09', 5, '08:00', '17:00'),
  ('Sample Place 10', 1, '10:00', '22:00'),
  ('Sample Place 10', 2, '10:00', '22:00'),
  ('Sample Place 10', 3, '10:00', '22:00'),
  ('Sample Place 10', 4, '10:00', '22:00'),
  ('Sample Place 10', 5, '10:00', '22:00'),
  ('Sample Place 10', 6, '10:00', '22:00'),
  ('Sample Place 11', 0, '11:00', '20:00'),
  ('Sample Place 11', 1, '11:00', '20:00'),
  ('Sample Place 11', 2, '11:00', '20:00'),
  ('Sample Place 11', 3, '11:00', '20:00'),
  ('Sample Place 11', 4, '11:00', '20:00'),
  ('Sample Place 11', 5, '11:00', '20:00'),
  ('Sample Place 11', 6, '11:00', '20:00'),
  ('Sample Place 12', 1, '07:30', '16:30'),
  ('Sample Place 12', 2, '07:30', '16:30'),
  ('Sample Place 12', 3, '07:30', '16:30'),
  ('Sample Place 12', 4, '07:30', '16:30'),
  ('Sample Place 12', 5, '07:30', '16:30'),
  ('Sample Place 13', 0, '17:00', '01:00'),
  ('Sample Place 13', 1, '17:00', '01:00'),
  ('Sample Place 13', 2, '17:00', '01:00'),
  ('Sample Place 13', 3, '17:00', '01:00'),
  ('Sample Place 13', 4, '17:00', '01:00'),
  ('Sample Place 13', 5, '17:00', '01:00'),
  ('Sample Place 13', 6, '17:00', '01:00'),
  ('Sample Place 14', 1, '11:00', '21:00'),
  ('Sample Place 14', 2, '11:00', '21:00'),
  ('Sample Place 14', 3, '11:00', '21:00'),
  ('Sample Place 14', 4, '11:00', '21:00'),
  ('Sample Place 14', 5, '11:00', '21:00'),
  ('Sample Place 14', 6, '11:00', '21:00'),
  ('Sample Place 15', 0, '12:00', '23:00'),
  ('Sample Place 15', 1, '12:00', '23:00'),
  ('Sample Place 15', 2, '12:00', '23:00'),
  ('Sample Place 15', 3, '12:00', '23:00'),
  ('Sample Place 15', 4, '12:00', '23:00'),
  ('Sample Place 15', 5, '12:00', '23:00'),
  ('Sample Place 15', 6, '12:00', '23:00'),
  ('Sample Place 16', 0, '06:00', '14:00'),
  ('Sample Place 16', 1, '06:00', '14:00'),
  ('Sample Place 16', 2, '06:00', '14:00'),
  ('Sample Place 16', 3, '06:00', '14:00'),
  ('Sample Place 16', 4, '06:00', '14:00'),
  ('Sample Place 16', 5, '06:00', '14:00'),
  ('Sample Place 16', 6, '06:00', '14:00'),
  ('Sample Place 17', 1, '10:00', '19:00'),
  ('Sample Place 17', 2, '10:00', '19:00'),
  ('Sample Place 17', 3, '10:00', '19:00'),
  ('Sample Place 17', 4, '10:00', '19:00'),
  ('Sample Place 17', 5, '10:00', '19:00'),
  ('Sample Place 17', 6, '10:00', '14:00'),
  ('Sample Place 18', 0, '09:00', '21:00'),
  ('Sample Place 18', 1, '09:00', '21:00'),
  ('Sample Place 18', 2, '09:00', '21:00'),
  ('Sample Place 18', 3, '09:00', '21:00'),
  ('Sample Place 18', 4, '09:00', '21:00'),
  ('Sample Place 18', 5, '09:00', '21:00'),
  ('Sample Place 18', 6, '09:00', '21:00'),
  ('Sample Place 19', 0, '16:00', '23:00'),
  ('Sample Place 19', 1, '16:00', '23:00'),
  ('Sample Place 19', 2, '16:00', '23:00'),
  ('Sample Place 19', 3, '16:00', '23:00'),
  ('Sample Place 19', 4, '16:00', '23:00'),
  ('Sample Place 19', 5, '16:00', '23:00'),
  ('Sample Place 19', 6, '16:00', '23:00'),
  ('Sample Place 20', 0, '10:00', '20:00'),
  ('Sample Place 20', 1, '10:00', '20:00'),
  ('Sample Place 20', 2, '10:00', '20:00'),
  ('Sample Place 20', 3, '10:00', '20:00'),
  ('Sample Place 20', 4, '10:00', '20:00'),
  ('Sample Place 20', 5, '10:00', '20:00'),
  ('Sample Place 20', 6, '10:00', '20:00')
) as v(restaurant_name, day_of_week, opens_at, closes_at)
join restaurants r on r.name = v.restaurant_name;

insert into menu_images (restaurant_id, image_path, sort_order)
select r.id, 'restaurants/' || r.id || '/menu-' || v.sort_order || '.webp', v.sort_order
from (values
  ('Sample Place 01', 1),
  ('Sample Place 01', 2),
  ('Sample Place 03', 1),
  ('Sample Place 07', 1),
  ('Sample Place 07', 2),
  ('Sample Place 10', 1),
  ('Sample Place 13', 1),
  ('Sample Place 13', 2)
) as v(restaurant_name, sort_order)
join restaurants r on r.name = v.restaurant_name;

insert into reviews (restaurant_id, username, rating, body, created_at, is_approved)
select r.id, v.username, v.rating, v.body, v.created_at::timestamptz, v.is_approved
from (values
  ('Sample Place 01', 'Aina', 5, 'Sedap dan murah.', '2026-11-20T12:00:00Z', true),
  ('Sample Place 01', null, 4, 'Port yang tenang.', '2026-11-21T05:30:00Z', true),
  ('Sample Place 01', 'Hafiz', 4, null, '2026-11-22T09:15:00Z', true),
  ('Sample Place 01', 'Pending', 1, 'Menunggu semakan.', '2026-11-23T03:00:00Z', false),
  ('Sample Place 02', 'Siti', 5, 'Nasi campur sedap.', '2026-11-20T13:00:00Z', true),
  ('Sample Place 02', 'Wei', 3, 'Biasa sahaja.', '2026-11-21T08:00:00Z', true),
  ('Sample Place 02', 'Pending', 2, null, '2026-11-22T10:00:00Z', false),
  ('Sample Place 03', 'Aiman', 4, 'Western okay.', '2026-11-20T14:00:00Z', true),
  ('Sample Place 05', 'Nora', 5, 'Tomyam terbaik.', '2026-11-19T11:00:00Z', true),
  ('Sample Place 05', 'Danial', 5, null, '2026-11-20T11:30:00Z', true),
  ('Sample Place 05', 'Farah', 4, 'Porsi besar.', '2026-11-21T12:00:00Z', true),
  ('Sample Place 05', 'Izzat', 3, 'Boleh tahan.', '2026-11-22T12:30:00Z', true),
  ('Sample Place 06', 'Pending', 1, 'Belum disemak.', '2026-11-21T07:00:00Z', false),
  ('Sample Place 07', 'Hana', 2, 'Harga tinggi.', '2026-11-20T15:00:00Z', true),
  ('Sample Place 07', 'Ravi', 3, 'Okay untuk sekali.', '2026-11-21T16:00:00Z', true),
  ('Sample Place 08', 'Amy', 5, 'Murah dan sedap.', '2026-11-20T09:00:00Z', true),
  ('Sample Place 10', 'Liyana', 4, 'Sesuai untuk belajar.', '2026-11-18T10:00:00Z', true),
  ('Sample Place 10', 'Kumar', 4, 'Ada wifi.', '2026-11-19T10:30:00Z', true),
  ('Sample Place 10', 'Sofia', 5, 'Kopi sedap.', '2026-11-20T11:00:00Z', true),
  ('Sample Place 10', 'Taufik', 5, 'Selesa.', '2026-11-21T11:30:00Z', true),
  ('Sample Place 10', 'Mei', 5, null, '2026-11-22T12:00:00Z', true),
  ('Sample Place 11', 'Zul', 1, 'Kurang memuaskan.', '2026-11-20T08:00:00Z', true),
  ('Sample Place 11', 'Ana', 2, 'Harga mahal.', '2026-11-21T08:30:00Z', true),
  ('Sample Place 13', 'John', 5, 'Port lepak best.', '2026-11-20T16:00:00Z', true),
  ('Sample Place 13', 'Mira', 4, 'Selesa.', '2026-11-21T17:00:00Z', true),
  ('Sample Place 13', 'Syafiq', 5, 'Makanan sedap.', '2026-11-22T18:00:00Z', true),
  ('Sample Place 14', 'Aisyah', 3, 'Sederhana.', '2026-11-20T18:00:00Z', true),
  ('Sample Place 14', 'Bala', 3, 'Harga okay.', '2026-11-21T19:00:00Z', true),
  ('Sample Place 16', 'Chen', 4, 'Sarapan sedap.', '2026-11-22T02:00:00Z', true),
  ('Sample Place 17', 'Pending', 5, 'Belum disemak.', '2026-11-22T06:00:00Z', false),
  ('Sample Place 18', 'Nadia', 5, 'Ayam gepuk padu.', '2026-11-23T09:00:00Z', true),
  ('Sample Place 20', 'Hakim', 5, 'Tempat favourite.', '2026-11-20T10:00:00Z', true),
  ('Sample Place 20', 'Pending', 2, null, '2026-11-21T10:00:00Z', false)
) as v(restaurant_name, username, rating, body, created_at, is_approved)
join restaurants r on r.name = v.restaurant_name;

insert into restaurant_collections (collection_id, restaurant_id, sort_order)
select c.id, r.id, v.sort_order
from (values
  ('Nak Dekat² Jer', 'Sample Place 01', 1),
  ('Nak Dekat² Jer', 'Sample Place 02', 2),
  ('Nak Dekat² Jer', 'Sample Place 04', 3),
  ('Nak Dekat² Jer', 'Sample Place 08', 4),
  ('Dalam Jelah', 'Sample Place 05', 1),
  ('Dalam Jelah', 'Sample Place 06', 2),
  ('Dalam Jelah', 'Sample Place 09', 3),
  ('Dalam Jelah', 'Sample Place 10', 4),
  ('Luar pon bolehhh', 'Sample Place 13', 1),
  ('Luar pon bolehhh', 'Sample Place 14', 2),
  ('Luar pon bolehhh', 'Sample Place 19', 3),
  ('Port lepak', 'Sample Place 13', 1),
  ('Port lepak', 'Sample Place 03', 2),
  ('Port lepak', 'Sample Place 19', 3),
  ('Port lepak', 'Sample Place 05', 4),
  ('Elaun Baru Masuk?', 'Sample Place 07', 1),
  ('Elaun Baru Masuk?', 'Sample Place 11', 2),
  ('Elaun Baru Masuk?', 'Sample Place 15', 3),
  ('Elaun Baru Masuk?', 'Sample Place 18', 4),
  ('Study and Coffee', 'Sample Place 10', 1),
  ('Study and Coffee', 'Sample Place 09', 2),
  ('Study and Coffee', 'Sample Place 12', 3),
  ('Study and Coffee', 'Sample Place 17', 4),
  ('Murah² Pls', 'Sample Place 01', 1),
  ('Murah² Pls', 'Sample Place 02', 2),
  ('Murah² Pls', 'Sample Place 08', 3),
  ('Murah² Pls', 'Sample Place 12', 4),
  ('Murah² Pls', 'Sample Place 16', 5)
) as v(collection_title, restaurant_name, sort_order)
join collections c on c.title = v.collection_title
join restaurants r on r.name = v.restaurant_name;
