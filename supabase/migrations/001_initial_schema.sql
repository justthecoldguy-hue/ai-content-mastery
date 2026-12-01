create extension if not exists pgcrypto;
create table if not exists public.profiles(
 id uuid primary key references auth.users(id) on delete cascade,email text,display_name text,
 referral_code text unique not null,referred_by uuid references public.profiles(id),
 role text not null default 'student' check(role in('student','admin')),created_at timestamptz not null default now()
);
create table if not exists public.platform_settings(key text primary key,value jsonb not null,updated_at timestamptz not null default now());
insert into public.platform_settings(key,value) values
 ('commission_bps','3000'::jsonb),('course_price_minor','750000'::jsonb),('course_currency','"NGN"'::jsonb),('payout_min_minor','500000'::jsonb)
 on conflict(key) do nothing;
create table if not exists public.courses(
 id uuid primary key default gen_random_uuid(),slug text unique not null,title text not null,description text,
 price_minor bigint not null check(price_minor>=0),currency text not null default 'NGN' check(currency='NGN'),
 published boolean not null default false,created_at timestamptz not null default now()
);
create table if not exists public.lessons(
 id uuid primary key default gen_random_uuid(),course_id uuid not null references public.courses(id) on delete cascade,
 title text not null,description text,sort_order int not null default 0,video_asset_key text,published boolean not null default false,
 created_at timestamptz not null default now(),unique(course_id,sort_order)
);
create table if not exists public.enrollments(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
 course_id uuid not null references public.courses(id),provider text not null default 'paystack',
 provider_reference text unique not null,amount_minor bigint not null check(amount_minor>=0),
 currency text not null check(currency='NGN'),status text not null default 'pending' check(status in('pending','paid','refunded','cancelled')),
 paid_at timestamptz,created_at timestamptz not null default now(),unique(user_id,course_id)
);
create table if not exists public.payment_attempts(
 id uuid primary key default gen_random_uuid(),
 enrollment_id uuid not null references public.enrollments(id) on delete cascade,
 provider_reference text unique not null,
 amount_minor bigint not null check(amount_minor>=0),
 currency text not null check(currency='NGN'),
 status text not null default 'initialized' check(status in('initialized','paid','failed')),
 created_at timestamptz not null default now()
);
create table if not exists public.referrals(
 id uuid primary key default gen_random_uuid(),referrer_id uuid not null references public.profiles(id) on delete cascade,
 referred_user_id uuid not null unique references public.profiles(id) on delete cascade,referral_code text not null,
 created_at timestamptz not null default now(),check(referrer_id<>referred_user_id)
);
create table if not exists public.commission_ledger(
 id uuid primary key default gen_random_uuid(),referrer_id uuid not null references public.profiles(id),
 referred_user_id uuid not null references public.profiles(id),enrollment_id uuid not null unique references public.enrollments(id),
 gross_amount_minor bigint not null check(gross_amount_minor>=0),commission_bps int not null check(commission_bps between 0 and 10000),
 commission_amount_minor bigint not null check(commission_amount_minor>=0),currency text not null check(currency='NGN'),
 status text not null default 'pending' check(status in('pending','approved','paid','reversed','rejected')),
 eligible_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.payout_requests(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),
 amount_minor bigint not null check(amount_minor>0),currency text not null check(currency='NGN'),
 payout_method text,payout_details jsonb,status text not null default 'requested' check(status in('requested','under_review','approved','paid','rejected')),
 admin_note text,created_at timestamptz not null default now(),reviewed_at timestamptz
);
create table if not exists public.payment_events(
 id uuid primary key default gen_random_uuid(),provider text not null,provider_event_id text unique not null,
 provider_reference text,event_type text not null,processed_at timestamptz,created_at timestamptz not null default now()
);
create table if not exists public.admin_audit_log(
 id uuid primary key default gen_random_uuid(),admin_id uuid references public.profiles(id),action text not null,
 target_id uuid,details jsonb not null default '{}'::jsonb,created_at timestamptz not null default now()
);
create index if not exists idx_commission_referrer_status on public.commission_ledger(referrer_id,status);
create index if not exists idx_enrollments_user on public.enrollments(user_id);
create index if not exists idx_lessons_course_order on public.lessons(course_id,sort_order);
create or replace function public.make_referral_code() returns text language plpgsql as $$
declare c text;begin loop c:=upper(substr(encode(gen_random_bytes(6),'hex'),1,10));exit when not exists(select 1 from public.profiles where referral_code=c);end loop;return c;end$$;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
declare code text;ref uuid;begin code:=nullif(new.raw_user_meta_data->>'referral_code','');if code is not null then select id into ref from public.profiles where referral_code=upper(code);end if;
insert into public.profiles(id,email,display_name,referral_code,referred_by) values(new.id,new.email,coalesce(new.raw_user_meta_data->>'display_name',''),public.make_referral_code(),ref) on conflict(id) do nothing;
if ref is not null and ref<>new.id then insert into public.referrals(referrer_id,referred_user_id,referral_code) values(ref,new.id,upper(code)) on conflict(referred_user_id) do nothing;end if;return new;end$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
-- Only trusted server/service-role code may write money-related rows.
alter table public.profiles enable row level security;alter table public.platform_settings enable row level security;
alter table public.courses enable row level security;alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;alter table public.referrals enable row level security;
alter table public.commission_ledger enable row level security;alter table public.payout_requests enable row level security;
alter table public.payment_events enable row level security;alter table public.admin_audit_log enable row level security;alter table public.payment_attempts enable row level security;
create policy "profile self read" on public.profiles for select to authenticated using(id=auth.uid());
create policy "profile safe self update" on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy "published courses" on public.courses for select to authenticated using(published=true);
create policy "paid student lessons" on public.lessons for select to authenticated using(published=true and exists(select 1 from public.enrollments e where e.course_id=lessons.course_id and e.user_id=auth.uid() and e.status='paid'));
create policy "own enrollments" on public.enrollments for select to authenticated using(user_id=auth.uid());
create policy "own referrals" on public.referrals for select to authenticated using(referrer_id=auth.uid());
create policy "own commissions" on public.commission_ledger for select to authenticated using(referrer_id=auth.uid());
create policy "own payouts" on public.payout_requests for select to authenticated using(user_id=auth.uid());
-- Guard protected profile fields against authenticated self-editing.
create or replace function public.protect_profile_fields() returns trigger language plpgsql as $$
begin if auth.uid() is not null and (new.role<>old.role or new.referral_code<>old.referral_code or new.referred_by is distinct from old.referred_by) then raise exception 'Protected profile fields';end if;return new;end$$;
drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields before update on public.profiles for each row execute function public.protect_profile_fields();
-- Atomic, idempotent webhook finalization.
create or replace function public.finalize_paid_enrollment(p_enrollment_id uuid,p_provider_event_id text) returns void
language plpgsql security definer set search_path=public as $$
declare e public.enrollments%rowtype; referrer uuid; bps int; amount bigint;
begin
 select * into e from public.enrollments where id=p_enrollment_id for update;
 if not found then raise exception 'ENROLLMENT_NOT_FOUND';end if;
 insert into public.payment_events(provider,provider_event_id,provider_reference,event_type,processed_at)
 values('paystack',p_provider_event_id,e.provider_reference,'charge.success',now()) on conflict(provider_event_id) do nothing;
 if e.status='paid' then return;end if;
 update public.enrollments set status='paid',paid_at=now() where id=e.id;
 select referred_by into referrer from public.profiles where id=e.user_id;
 if referrer is not null and referrer<>e.user_id then
  select coalesce((value#>>'{}')::int,3000) into bps from public.platform_settings where key='commission_bps';
  bps:=greatest(0,least(10000,coalesce(bps,3000)));amount:=floor(e.amount_minor*bps/10000.0);
  insert into public.commission_ledger(referrer_id,referred_user_id,enrollment_id,gross_amount_minor,commission_bps,commission_amount_minor,currency,status)
  values(referrer,e.user_id,e.id,e.amount_minor,bps,amount,'NGN','pending') on conflict(enrollment_id) do nothing;
 end if;
end$$;

-- Exact payout allocation: approved commissions remain in the ledger; allocations
-- reserve only the requested amount and are released if an admin rejects the request.
create table if not exists public.payout_allocations(
 id uuid primary key default gen_random_uuid(),
 payout_request_id uuid not null references public.payout_requests(id) on delete cascade,
 commission_id uuid not null references public.commission_ledger(id),
 amount_minor bigint not null check(amount_minor>0),
 created_at timestamptz not null default now(),
 unique(payout_request_id,commission_id)
);
alter table public.payout_allocations enable row level security;
create or replace function public.request_commission_payout(p_user_id uuid,p_amount_minor bigint,p_payout_method text,p_payout_details jsonb) returns uuid
language plpgsql security definer set search_path=public as $$
declare available bigint;remaining bigint;rid uuid;r record;free_amount bigint;take_amount bigint;allocated bigint;
begin
 if auth.uid() is not null and auth.uid()<>p_user_id then raise exception 'FORBIDDEN';end if;
 if p_amount_minor<=0 then raise exception 'INVALID_AMOUNT';end if;
 perform pg_advisory_xact_lock(hashtext(p_user_id::text));
 select coalesce(sum(cl.commission_amount_minor-coalesce(a.reserved,0)),0) into available
 from public.commission_ledger cl left join
 (select commission_id,sum(amount_minor) reserved from public.payout_allocations pa join public.payout_requests pr on pr.id=pa.payout_request_id where pr.status<>'rejected' group by commission_id) a on a.commission_id=cl.id
 where cl.referrer_id=p_user_id and cl.currency='NGN' and cl.status='approved';
 if available<p_amount_minor then raise exception 'INSUFFICIENT_APPROVED_BALANCE';end if;
 insert into public.payout_requests(user_id,amount_minor,currency,payout_method,payout_details,status)
 values(p_user_id,p_amount_minor,'NGN',p_payout_method,p_payout_details,'requested') returning id into rid;
 remaining:=p_amount_minor;
 for r in select cl.id,cl.commission_amount_minor,coalesce(a.reserved,0) reserved
 from public.commission_ledger cl left join
 (select commission_id,sum(amount_minor) reserved from public.payout_allocations pa join public.payout_requests pr on pr.id=pa.payout_request_id where pr.status<>'rejected' group by commission_id) a on a.commission_id=cl.id
 where cl.referrer_id=p_user_id and cl.currency='NGN' and cl.status='approved'
 order by cl.created_at for update of cl
 loop
  exit when remaining<=0;
  free_amount:=r.commission_amount_minor-r.reserved;
  take_amount:=least(free_amount,remaining);
  if take_amount>0 then
   insert into public.payout_allocations(payout_request_id,commission_id,amount_minor) values(rid,r.id,take_amount);
   remaining:=remaining-take_amount;
  end if;
 end loop;
 if remaining<>0 then raise exception 'PAYOUT_ALLOCATION_RACE';end if;
 return rid;
end$$;
revoke all on function public.finalize_paid_enrollment(uuid,text) from public,anon,authenticated;
revoke all on function public.request_commission_payout(uuid,bigint,text,jsonb) from public,anon;
grant execute on function public.finalize_paid_enrollment(uuid,text) to service_role;
grant execute on function public.request_commission_payout(uuid,bigint,text,jsonb) to authenticated,service_role;
