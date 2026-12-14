-- Read-only Fantasy broker rankings. Never alter player prices, market, points or finalized scores.
-- General = cash + market value of the five currently owned players.
-- Per round = sum of published price changes of that round's locked five.
CREATE OR REPLACE FUNCTION public.fantasy_broker_leaderboard(p_season uuid)
RETURNS TABLE("position" bigint, team_id uuid, team_name text, manager_alias text, total_value bigint, profit bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_club uuid;
BEGIN
  SELECT s.club_id INTO v_club FROM public.seasons s WHERE s.id=p_season;
  IF v_club IS NULL OR auth.uid() IS NULL OR private.is_member(v_club) IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'Só membros do club' USING errcode='42501';
  END IF;
  RETURN QUERY
  WITH wealth AS (
    SELECT t.id, t.name, t.created_at,
           coalesce(pr.display_name,'Participante') AS alias,
           t.cash::bigint+coalesce(sum(mp.price::bigint),0)::bigint AS value
    FROM public.fantasy_teams t
    LEFT JOIN public.profiles pr ON pr.id=t.user_id
    LEFT JOIN public.team_rosters tr ON tr.team_id=t.id
    LEFT JOIN public.market_prices mp ON mp.season_id=t.season_id AND mp.player_id=tr.player_id
    WHERE t.season_id=p_season
    GROUP BY t.id,t.name,t.created_at,pr.display_name,t.cash
  )
  SELECT row_number() OVER (ORDER BY w.value DESC,w.created_at ASC,w.id ASC),
         w.id,w.name,w.alias,w.value,w.value-6000000::bigint
  FROM wealth w
  ORDER BY w.value DESC,w.created_at ASC,w.id ASC;
END;
$function$;
REVOKE ALL ON FUNCTION public.fantasy_broker_leaderboard(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fantasy_broker_leaderboard(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.fantasy_broker_round_leaderboard(p_season uuid)
RETURNS TABLE(round_number smallint, "position" bigint, team_id uuid, team_name text, manager_alias text,
              round_profit bigint, wealth_after_round bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_club uuid;
BEGIN
  SELECT s.club_id INTO v_club FROM public.seasons s WHERE s.id=p_season;
  IF v_club IS NULL OR auth.uid() IS NULL OR private.is_member(v_club) IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'Só membros do club' USING errcode='42501';
  END IF;
  RETURN QUERY
  WITH gains AS (
    SELECT f.round_number AS rnd,t.id,t.name,t.created_at,
           coalesce(pr.display_name,'Participante') AS alias,
           sum(ph.price_after::bigint-ph.price_before::bigint)::bigint AS earned
    FROM public.team_round_scores trs
    JOIN public.fixtures f ON f.id=trs.fixture_id
      AND f.season_id=p_season AND f.status='finalized'
    JOIN public.fantasy_teams t ON t.id=trs.team_id AND t.season_id=p_season
    LEFT JOIN public.profiles pr ON pr.id=t.user_id
    JOIN public.fixture_lineups fl ON fl.fixture_id=f.id AND fl.team_id=t.id
    JOIN public.price_history ph ON ph.season_id=p_season
      AND ph.round_number=f.round_number AND ph.player_id=fl.player_id
    GROUP BY f.round_number,t.id,t.name,t.created_at,pr.display_name
    HAVING count(DISTINCT fl.player_id)=5 AND count(ph.player_id)=5
  ),
  snapshots AS (
    SELECT g.*,6000000::bigint+
      (sum(g.earned) OVER (PARTITION BY g.id ORDER BY g.rnd
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW))::bigint AS capital
    FROM gains g
  )
  SELECT snap.rnd,
         row_number() OVER (PARTITION BY snap.rnd ORDER BY snap.earned DESC,snap.created_at ASC,snap.id ASC),
         snap.id,snap.name,snap.alias,snap.earned,snap.capital
  FROM snapshots snap
  ORDER BY snap.rnd DESC,snap.earned DESC,snap.created_at ASC,snap.id ASC;
END;
$function$;
REVOKE ALL ON FUNCTION public.fantasy_broker_round_leaderboard(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fantasy_broker_round_leaderboard(uuid) TO authenticated;
