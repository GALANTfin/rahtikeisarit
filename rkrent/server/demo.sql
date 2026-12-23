create extension if not exists pg_net;
create schema rk;
revoke all on schema rk from public,anon,authenticated;
create table rk.config(recipient text primary key);
create table rk.holds(
 token uuid primary key, vehicle int not null, slot tstzrange not null,
 created timestamptz not null default now(), released boolean not null default false, mail_id bigint
);
alter table rk.holds enable row level security;
alter table rk.config enable row level security;
alter table rk.holds add constraint exclusive_slot exclude using gist
(int4range(vehicle,vehicle,'[]') with &&,slot with &&) where (not released);
create function public.rk_busy() returns table(v int,a timestamptz,b timestamptz)
language sql security definer set search_path='' as $$
 select vehicle,lower(slot),upper(slot) from rk.holds where not released and created>now()-interval '30 min' and upper(slot)>now()
$$;
create function public.rk_cancel(k uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 update rk.holds set released=true where token=k and not released;
 return found;
end $$;
create function public.rk_book(v int, pickup timestamptz, hours int, k uuid) returns text
language plpgsql security definer set search_path='' as $$
declare
 names text[]:=array['Pakettiauto M','Pakettiauto L','Pakettiauto XL','Kuorma-auto S','Kuorma-auto M','Kuorma-auto L','Kuorma-auto XL','Henkilöauto S','Henkilöauto M','Henkilöauto L','Autotraileri','Kuomukärry','Koppikärry'];
 finish timestamptz:=pickup+hours*interval '1 hour';
 dest text;
begin
 if v is null or v not between 1 and 13 or hours is null or hours not in (12,24,48,72,96,120,144,168)
 or pickup is null or pickup<=now() or pickup>now()+interval '180 days' or date_trunc('hour',pickup)<>pickup or k is null then return 'invalid'; end if;
 perform pg_advisory_xact_lock(794029);
 delete from rk.holds where created<now()-interval '24 hours';
 update rk.holds set released=true where not released and created<=now()-interval '30 min';
 if exists(select from rk.holds where token=k and not released and vehicle=v and slot=tstzrange(pickup,finish,'[)')) then return 'ok'; end if;
 if (select count(*) from rk.holds where created>now()-interval '1 hour')>=20 then return 'limit'; end if;
 insert into rk.holds(token,vehicle,slot) values(k,v,tstzrange(pickup,finish,'[)'));
 select recipient into dest from rk.config limit 1;
 if dest is not null then
 update rk.holds set mail_id=net.http_post(
 url:='https://formsubmit.co/ajax/'||dest,
 headers:='{"Content-Type":"application/json","Accept":"application/json","Referer":"https://galantfin.github.io/rahtikeisarit/rkrent/"}'::jsonb,
 body:=jsonb_build_object('_subject','RK Rent DEMO – '||names[v],'Kalusto',names[v],
 'Nouto',to_char(pickup at time zone 'Europe/Helsinki','DD.MM.YYYY HH24:MI'),
 'Palautus',to_char(finish at time zone 'Europe/Helsinki','DD.MM.YYYY HH24:MI'),
 'Tila','Testivaraus, ei oikea tilaus. Lukitus 30 min.','_captcha','false'),timeout_milliseconds:=60000)
 where token=k;
 end if;
 return 'ok';
exception when exclusion_violation or unique_violation then return 'busy';
end $$;
revoke all on function public.rk_busy(), public.rk_book(int,timestamptz,int,uuid),public.rk_cancel(uuid) from public;
grant execute on function public.rk_busy(), public.rk_book(int,timestamptz,int,uuid),public.rk_cancel(uuid) to anon,authenticated;
