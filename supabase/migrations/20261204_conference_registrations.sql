create table if not exists public.conference_registrations (
  id uuid primary key default gen_random_uuid(),
  stripe_session_id text not null,
  attendee_number integer not null check (attendee_number between 1 and 5),
  user_id uuid references auth.users (id) on delete set null,
  event_slug text not null,
  event_title text not null,
  ticket_tier text not null,
  full_name text not null,
  email text not null,
  affiliation text,
  country text,
  payment_status text not null default 'pending'
    check (payment_status in ('pending', 'paid', 'cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  unique (stripe_session_id, attendee_number)
);

alter table public.conference_registrations enable row level security;
revoke all on public.conference_registrations from anon, authenticated;
grant all on public.conference_registrations to service_role;
create index if not exists conference_registrations_session_idx
  on public.conference_registrations (stripe_session_id);
create index if not exists conference_registrations_event_idx
  on public.conference_registrations (event_slug, payment_status);
create index if not exists conference_registrations_email_idx
  on public.conference_registrations (email);

update public.site_content
set
  data = (
    select jsonb_agg(
      case item->>'slug'
        when 'giear-2026' then
          jsonb_set(
            jsonb_set(item, '{date}', to_jsonb('2026-12-05T10:00:00Z'::text)),
            '{endDate}',
            to_jsonb('2026-12-05T15:30:00Z'::text)
          )
        when 'icash-2026' then
          jsonb_set(
            item,
            '{tickets}',
            (
              select coalesce(
                jsonb_agg(
                  case ticket->>'id'
                    when 'icash-virtual' then jsonb_set(ticket, '{price}', '149'::jsonb)
                    when 'icash-student' then jsonb_set(ticket, '{price}', '249'::jsonb)
                    when 'icash-presenter' then jsonb_set(ticket, '{price}', '349'::jsonb)
                    else ticket
                  end
                  order by ticket_order
                ),
                '[]'::jsonb
              )
              from jsonb_array_elements(item->'tickets') with ordinality as tiers(ticket, ticket_order)
            )
          )
        else item
      end
      order by event_order
    )
    from jsonb_array_elements(data) with ordinality as events(item, event_order)
  ),
  version = version + 1,
  updated_at = now()
where collection = 'events'
  and published
  and jsonb_typeof(data) = 'array'
  and (
    data @> '[{"slug":"giear-2026"}]'::jsonb
    or data @> '[{"slug":"icash-2026"}]'::jsonb
  );

update public.site_content
set
  data = jsonb_set(data, '{memberDiscount}', '0.1'::jsonb),
  version = version + 1,
  updated_at = now()
where collection = 'site'
  and published
  and jsonb_typeof(data) = 'object'
  and data->>'memberDiscount' is distinct from '0.1';
