-- Several location tags per place, and arkeds (campus food courts) as a location group.
-- restaurants.location_id stays the main location (shown on cards and detail, and the
-- start of the walking time). restaurant_locations holds the extra tags. A place's full
-- tag set is its main location plus its extras.

-- Arked as a location group -----------------------------------------------

alter table locations drop constraint locations_location_group_check;
alter table locations add constraint locations_location_group_check
  check (location_group in ('kolej', 'fakulti', 'arked', 'luar'));

-- Extra tags --------------------------------------------------------------

create table restaurant_locations (
  restaurant_id bigint not null references restaurants on delete cascade,
  location_id   bigint not null references locations,
  sort_order    int    not null default 0,
  primary key (restaurant_id, location_id)
);

-- Views and function ------------------------------------------------------
-- random_restaurant returns the restaurant_cards row type, and collection_cards reads
-- restaurant_cards, so drop all three and build them again with the two new columns.

drop function random_restaurant(bigint[], int, text[]);
drop view collection_cards;
drop view restaurant_cards;

-- location_ids: the main location first, then the extras by sort_order, without repeats.
-- location_groups: the distinct groups of those locations, sorted by name.
create view restaurant_cards with (security_invoker = true) as
select r.id, r.name, r.cover_image_path, r.price_level, r.walking_minutes,
       r.halal_status, r.is_vegetarian, r.is_vegan,
       r.location_id, l.location_group,
       tags.location_ids, tags.location_groups,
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
cross join lateral (
  select array_agg(d.location_id order by d.rank, d.sort_order, d.location_id) as location_ids,
         array_agg(distinct d.location_group)                                  as location_groups
  from (select distinct on (u.location_id) u.location_id, u.rank, u.sort_order, tl.location_group
        from (select r.location_id, 0 as rank, 0 as sort_order
              union all
              select rl.location_id, 1, rl.sort_order
              from restaurant_locations rl where rl.restaurant_id = r.id) u
        join locations tl on tl.id = u.location_id
        order by u.location_id, u.rank, u.sort_order) d
) tags
left join restaurant_review_stats s on s.restaurant_id = r.id
where r.is_active;

create view collection_cards with (security_invoker = true) as
select collection_id, collection_title, collection_sort, item_sort,
       id, name, cover_image_path, price_level, walking_minutes,
       halal_status, is_vegetarian, is_vegan, location_id, location_group,
       location_ids, location_groups,
       rating_avg, review_count, food_type_ids, primary_food_type, hours
from (select c.id as collection_id, c.title as collection_title, c.sort_order as collection_sort,
             rc.sort_order as item_sort, card.*,
             row_number() over (partition by c.id order by rc.sort_order, card.id) as n
      from collections c
      join restaurant_collections rc on rc.collection_id = c.id
      join restaurant_cards card on card.id = rc.restaurant_id) ranked
where n <= 10;

create function random_restaurant(
  p_ids             bigint[] default null,  -- only these ids (for Saved)
  p_max_price       int      default null,  -- the budget pill uses 1
  p_location_groups text[]   default null   -- Campus = kolej + fakulti + arked, Outside = luar
) returns setof restaurant_cards
language sql volatile security invoker
set search_path = public
as $$
  select *
  from restaurant_cards c
  where (p_ids is null or c.id = any (p_ids))
    and (p_max_price is null or c.price_level <= p_max_price)
    and (p_location_groups is null or c.location_groups && p_location_groups)
  order by random()
  limit 1;
$$;

-- Privileges -------------------------------------------------------------
-- Same hygiene as the first migration: take back whatever Supabase grants to new
-- objects, then grant only what the app needs. The revoke also clears the grants of the
-- objects dropped and created above, so every grant is repeated here.

revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select on restaurants, food_types, locations, collections,
                restaurant_food_types, restaurant_collections, opening_hours, menu_images,
                reviews, restaurant_review_stats, restaurant_cards, collection_cards,
                restaurant_locations
  to anon;
grant insert (restaurant_id, username, rating, body) on reviews to anon;
grant execute on function random_restaurant(bigint[], int, text[]) to anon;

-- Row Level Security -----------------------------------------------------

alter table restaurant_locations enable row level security;

create policy anon_read on restaurant_locations for select to anon
  using (exists (select 1 from restaurants r where r.id = restaurant_id and r.is_active));
