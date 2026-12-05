-- Milestone 4A: a provider may be marked as a crisis-card number.
-- The crisis card shows a number only when this is true AND the provider has
-- verified_on and verified_how filled in from a logged call.
alter table providers
  add column if not exists crisis_card boolean not null default false;

create index if not exists providers_crisis_card_idx
  on providers (crisis_card)
  where crisis_card = true;
