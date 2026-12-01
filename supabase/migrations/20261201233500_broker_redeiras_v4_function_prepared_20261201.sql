-- Broker Redeiras V4: starts with X9; no historical rows or prices are rewritten.
-- Target reference = 85% price-implied Fantasy score + 15% recent weighted form.
-- 2% price change per Fantasy point above/below target; +/-15% ceiling.
-- Solo computa xornadas disputadas; ausencias preservan prezo.
create or replace function private.next_price_v4(
 p_current integer, p_score numeric, p_played boolean, p_recent_form numeric
) returns integer
language plpgsql
immutable set search_path=''
as $broker_v4$
declare
 v_reference numeric;
 v_change numeric;
 v_raw numeric;
 v_lower integer;
 v_upper integer;
begin
 if p_played is distinct from true then return p_current; end if;
 if p_current is null or p_current <450000 or p_score is null then
   raise exception 'Broker V4: prezo/puntuacion non validos';
 end if;
 v_reference:=(p_current::numeric-1150000::numeric)/125000::numeric;
 if p_recent_form is not null then
   v_reference:=0.85::numeric*v_reference+0.15::numeric*p_recent_form;
 end if;
 v_change:=greatest(-0.15::numeric,least(0.15::numeric,
   0.02::numeric*(p_score-v_reference)));
 v_raw:=round((p_current::numeric*(1+v_change))/5000::numeric)::integer*5000;
 v_lower:=ceil(p_current::numeric*0.85/5000)::integer*5000;
 v_upper:=floor(p_current::numeric*1.15/5000)::integer*5000;
 return greatest(450000,least(v_upper,greatest(v_lower,v_raw)));
end;
$broker_v4$;
revoke all on function private.next_price_v4(integer,numeric,boolean,numeric) from public,anon,authenticated;
