update public.site_content
set
  data = (
    select jsonb_agg(
      case item->>'id'
        when 'member-student' then jsonb_set(item, '{price}', '29'::jsonb)
        when 'member-academic' then jsonb_set(item, '{price}', '69'::jsonb)
        when 'member-industry' then jsonb_set(item, '{price}', '99'::jsonb)
        else item
      end
      order by tier_order
    )
    from jsonb_array_elements(data) with ordinality as tiers(item, tier_order)
  ),
  version = version + 1,
  updated_at = now()
where collection = 'membership_tiers'
  and jsonb_typeof(data) = 'array'
  and data @> '[
    {"id":"member-student"},
    {"id":"member-academic"},
    {"id":"member-industry"}
  ]'::jsonb;
