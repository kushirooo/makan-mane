-- MANE? prototype database. Run as the project owner (Supabase SQL editor).
-- Order matters: tables, views, function, then privileges and RLS.

-- Tables ---------------------------------------------------------------

create table locations (
  id             bigint generated always as identity primary key,
  code           text   not null unique,
  name           text   not null,
  location_group text   not null check (location_group in ('kolej', 'fakulti', 'luar')),
  sort_order     int    not null default 0
);

create table food_types (
  id         bigint generated always as identity primary key,
  name       text   not null unique,
  sort_order int    not null default 0
);

create table restaurants (
  id               bigint   generated always as identity primary key,
  name             text     not null check (char_length(name) between 1 and 80),
  address          text,
  lat              double precision check (lat between -90 and 90),
  lng              double precision check (lng between -180 and 180),
  walking_minutes  int      check (walking_minutes between 0 and 120),
  price_level      smallint not null check (price_level between 1 and 4),
  halal_status     text     check (halal_status in ('halal', 'non_halal')),
  is_vegetarian    boolean  not null default false,
  is_vegan         boolean  not null default false,
  location_id      bigint   not null references locations,
  cover_image_path text,
  maps_url         text     check (maps_url ~ '^https://'),
  social_links     jsonb    not null default '{}'
                   check (jsonb_typeof(social_links) = 'object'
                          and social_links - array['instagram', 'threads', 'facebook', 'tiktok'] = '{}'::jsonb),
  last_verified    date,
  is_active        boolean  not null default true,
  osm_type         text     check (osm_type in ('node', 'way', 'relation')),
  osm_id           bigint
);

create table restaurant_food_types (
  restaurant_id bigint not null references restaurants on delete cascade,
  food_type_id  bigint not null references food_types,
  sort_order    int    not null default 0,
  primary key (restaurant_id, food_type_id)
);

create table opening_hours (
  id            bigint   generated always as identity primary key,
  restaurant_id bigint   not null references restaurants on delete cascade,
  day_of_week   smallint not null check (day_of_week between 0 and 6),  -- 0 = Sunday
  opens_at      time     not null,
  closes_at     time     not null,  -- at or before opens_at = ends after midnight
  unique (restaurant_id, day_of_week, opens_at)
);

create table menu_images (
  id            bigint generated always as identity primary key,
  restaurant_id bigint not null references restaurants on delete cascade,
  image_path    text   not null,
  sort_order    int    not null default 0
);

create table reviews (
  id            bigint      generated always as identity primary key,
  restaurant_id bigint      not null references restaurants on delete cascade,
  username      text        check (username is null or char_length(username) between 1 and 30),
  rating        smallint    not null check (rating between 1 and 5),
  body          text        check (body is null or char_length(body) between 1 and 500),
  created_at    timestamptz not null default now(),
  is_approved   boolean     not null default false
);
create index reviews_feed on reviews (restaurant_id, created_at desc, id desc) where is_approved;

create table collections (
  id         bigint generated always as identity primary key,
  title      text   not null,
  sort_order int    not null default 0
);

create table restaurant_collections (
  collection_id bigint not null references collections on delete cascade,
  restaurant_id bigint not null references restaurants on delete cascade,
  sort_order    int    not null default 0,
  primary key (collection_id, restaurant_id)
);

-- Views (security_invoker: the caller's RLS rules apply) -----------------

create view restaurant_review_stats with (security_invoker = true) as
select restaurant_id,
       count(*)::int            as review_count,
       round(avg(rating), 1)    as rating_avg,
       count(*) filter (where rating = 1)::int as count_1,
       count(*) filter (where rating = 2)::int as count_2,
       count(*) filter (where rating = 3)::int as count_3,
       count(*) filter (where rating = 4)::int as count_4,
       count(*) filter (where rating = 5)::int as count_5
from reviews
where is_approved
group by restaurant_id;

create view restaurant_cards with (security_invoker = true) as
select r.id, r.name, r.cover_image_path, r.price_level, r.walking_minutes,
       r.halal_status, r.is_vegetarian, r.is_vegan,
       r.location_id, l.location_group,
       s.rating_avg, coalesce(s.review_count, 0) as review_count,
       coalesce((select array_agg(ft.food_type_id order by ft.sort_order, ft.food_type_id)
                 from restaurant_food_types ft where ft.restaurant_id = r.id), '{}') as food_type_ids,
       (select f.name from restaurant_food_types ft join food_types f on f.id = ft.food_type_id
        where ft.restaurant_id = r.id order by ft.sort_order, ft.food_type_id limit 1) as primary_food_type,
       coalesce((select jsonb_agg(jsonb_build_object('day', h.day_of_week,
                                                     'opens', to_char(h.opens_at, 'HH24:MI'),
                                                     'closes', to_char(h.closes_at, 'HH24:MI'))
                                  order by h.day_of_week, h.opens_at)
                 from opening_hours h where h.restaurant_id = r.id), '[]') as hours
from restaurants r
join locations l on l.id = r.location_id
left join restaurant_review_stats s on s.restaurant_id = r.id
where r.is_active;

create view collection_cards with (security_invoker = true) as
select collection_id, collection_title, collection_sort, item_sort,
       id, name, cover_image_path, price_level, walking_minutes,
       halal_status, is_vegetarian, is_vegan, location_id, location_group,
       rating_avg, review_count, food_type_ids, primary_food_type, hours
from (select c.id as collection_id, c.title as collection_title, c.sort_order as collection_sort,
             rc.sort_order as item_sort, card.*,
             row_number() over (partition by c.id order by rc.sort_order, card.id) as n
      from collections c
      join restaurant_collections rc on rc.collection_id = c.id
      join restaurant_cards card on card.id = rc.restaurant_id) ranked
where n <= 10;

-- Function ---------------------------------------------------------------

create function random_restaurant(
  p_ids             bigint[] default null,  -- only these ids (for Saved)
  p_max_price       int      default null,  -- the budget pill uses 1
  p_location_groups text[]   default null   -- Campus = kolej + fakulti, Outside = luar
) returns setof restaurant_cards
language sql volatile security invoker
set search_path = public
as $$
  select *
  from restaurant_cards c
  where (p_ids is null or c.id = any (p_ids))
    and (p_max_price is null or c.price_level <= p_max_price)
    and (p_location_groups is null or c.location_group = any (p_location_groups))
  order by random()
  limit 1;
$$;

-- Privileges -------------------------------------------------------------
-- Supabase grants anon and authenticated full access to new objects.
-- Take it back, then grant only what the app needs.

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select on restaurants, food_types, locations, collections,
                restaurant_food_types, restaurant_collections, opening_hours, menu_images,
                reviews, restaurant_review_stats, restaurant_cards, collection_cards
  to anon;
grant insert (restaurant_id, username, rating, body) on reviews to anon;
grant execute on function random_restaurant(bigint[], int, text[]) to anon;

-- Row Level Security -----------------------------------------------------

alter table restaurants            enable row level security;
alter table food_types             enable row level security;
alter table locations              enable row level security;
alter table collections            enable row level security;
alter table restaurant_food_types  enable row level security;
alter table restaurant_collections enable row level security;
alter table opening_hours          enable row level security;
alter table menu_images            enable row level security;
alter table reviews                enable row level security;

create policy anon_read on restaurants for select to anon using (is_active);
create policy anon_read on food_types  for select to anon using (true);
create policy anon_read on locations   for select to anon using (true);
create policy anon_read on collections for select to anon using (true);

create policy anon_read on restaurant_food_types for select to anon
  using (exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active));
create policy anon_read on restaurant_collections for select to anon
  using (exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active));
create policy anon_read on opening_hours for select to anon
  using (exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active));
create policy anon_read on menu_images for select to anon
  using (exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active));

create policy anon_read on reviews for select to anon
  using (is_approved and exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active));

create policy anon_insert on reviews for insert to anon
  with check (
    is_approved = false
    and rating between 1 and 5
    and (username is null or char_length(username) between 1 and 30)
    and (body is null or char_length(body) between 1 and 500)
    and exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active)
  );

-- Public bucket for images. Public read comes from the bucket flag; no
-- Storage policies are added, so nobody can upload files.
insert into storage.buckets (id, name, public) values ('images', 'images', true);

-- Default privileges for future objects -----------------------------------
-- Supabase gives anon and authenticated full access to every new table,
-- sequence and function that the postgres role creates in public. Take that
-- default away, so a new object is closed until it gets an explicit grant.
-- Every new table still needs row level security and its own grants.

alter default privileges for role postgres in schema public
  revoke all on tables    from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated;
alter default privileges for role postgres
  revoke execute on functions from public;
