-- Fork-only migrations use a separate name prefix so upstream can continue
-- adding numbered migrations without colliding with our history.
DO $$
BEGIN
  IF to_regclass('plugin_data_com_nkmakes_initiatives.initiative_projects') IS NOT NULL THEN
    UPDATE public.projects p
    SET settings = jsonb_set(p.settings, '{project_kind}', '"initiatives"')
    WHERE EXISTS (
      SELECT 1 FROM plugin_data_com_nkmakes_initiatives.initiative_projects ip
      WHERE ip.project_id = p.id
    );
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.paca_fork_register_initiative_project() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF NEW.settings->>'project_kind' = 'initiatives'
      AND to_regclass('plugin_data_com_nkmakes_initiatives.initiative_projects') IS NOT NULL THEN
    INSERT INTO plugin_data_com_nkmakes_initiatives.initiative_projects (project_id)
    VALUES (NEW.id) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS paca_fork_register_initiative_project ON public.projects;
CREATE TRIGGER paca_fork_register_initiative_project
AFTER INSERT ON public.projects FOR EACH ROW
EXECUTE FUNCTION public.paca_fork_register_initiative_project();

CREATE OR REPLACE FUNCTION public.paca_fork_restrict_initiative_project_cards() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF NEW.deleted_at IS NULL AND EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = NEW.project_id AND p.settings->>'project_kind' = 'initiatives'
  ) THEN
    RAISE EXCEPTION 'This project accepts Initiative cards only' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS paca_fork_restrict_initiative_project_cards ON public.tasks;
CREATE TRIGGER paca_fork_restrict_initiative_project_cards
BEFORE INSERT OR UPDATE OF project_id, deleted_at ON public.tasks FOR EACH ROW
EXECUTE FUNCTION public.paca_fork_restrict_initiative_project_cards();
