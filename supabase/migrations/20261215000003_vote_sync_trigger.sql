-- Fase 3: Trigger seguro para sincronizar votos comunitarios y moderación automática
-- Si una oferta acumula >= 5 votos negativos y supera al doble de positivos, se oculta sola.

create or replace function private_sync_offer_votes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_offer_id uuid;
  pos_count integer;
  neg_count integer;
begin
  target_offer_id := coalesce(new.offer_id, old.offer_id);

  select
    coalesce(sum(case when vote = 1 then 1 else 0 end), 0),
    coalesce(sum(case when vote = -1 then 1 else 0 end), 0)
  into pos_count, neg_count
  from public.offer_votes
  where offer_id = target_offer_id;

  update public.offers
  set
    upvotes = greatest(1, pos_count),
    downvotes = neg_count,
    status = case
      when neg_count >= 5 and neg_count > pos_count * 2 then 'hidden'
      else status
    end
  where id = target_offer_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_sync_offer_votes on public.offer_votes;
create trigger trg_sync_offer_votes
  after insert or update or delete on public.offer_votes
  for each row
  execute function private_sync_offer_votes();
