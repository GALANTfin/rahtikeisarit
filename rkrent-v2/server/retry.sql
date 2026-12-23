-- Install after demo.sql. Restrict retries to explicit HTTP server errors.
-- pg_net timeouts may still deliver, so never retry ambiguous responses.
create extension if not exists pg_cron;
alter table rk.holds add column retry_id bigint;
create function rk.retry_demo_mail() returns int
language plpgsql set search_path='' as $$
declare item record; dest text; sent int:=0;
begin
 select recipient into dest from rk.config where recipient='<APPROVED_DEMO_RECIPIENT>';
 if dest is null then return 0; end if;
 for item in
  select h.token,left(h.reference::text,8) ref,h.total,h.extras,lower(h.slot) pickup,h.finish,
         extract(epoch from h.finish-lower(h.slot))::int/3600 hours,p.title
  from rk.holds h join rk.units u on u.id=h.vehicle join rk.products p on p.id=u.product
  join net._http_response r on r.id=h.mail_id
  where h.finish is not null and h.retry_id is null and not h.released
   and h.created>now()-interval '30 minutes' and r.status_code between 500 and 599
  for update of h skip locked
 loop
  update rk.holds set retry_id=net.http_post(
   url:='https://formsubmit.co/ajax/'||dest,
   headers:='{"Content-Type":"application/json","Accept":"application/json","Referer":"https://galantfin.github.io/rahtikeisarit/rkrent-v2/"}'::jsonb,
   body:=jsonb_build_object('_template','table','_subject','RK Rent DEMO · '||item.title||' · '||item.ref,
    'Varausnumero',item.ref,'Kalusto',item.title,
    'Nouto (Suomi)',to_char(item.pickup at time zone 'Europe/Helsinki','DD.MM.YYYY HH24:MI'),
    'Palautus (Suomi)',to_char(item.finish at time zone 'Europe/Helsinki','DD.MM.YYYY HH24:MI'),
    'Kesto',item.hours||' h','Vuokrahinta',coalesce(item.total||' €'||case when item.hours>24 then ' (arvio)' else '' end,'Tarjouksen mukaan'),
    'Lisävarustetoive',(array['Ei lisävarusteita','10 muuttolaatikkoa','Nokkakärryt','10 muuttolaatikkoa ja nokkakärryt'])[item.extras+1],
    'Tila','DEMO · Uusintailmoitus, ei uusi varaus. Testivaraus on voimassa 30 minuuttia alkuperäisestä varauksesta.','_captcha','false'),
   timeout_milliseconds:=120000) where token=item.token;
  sent:=sent+1;
 end loop;
 return sent;
end $$;
revoke all on function rk.retry_demo_mail() from public,anon,authenticated;
select cron.schedule('rk2-retry-demo-mail','*/3 * * * *','select rk.retry_demo_mail()');
