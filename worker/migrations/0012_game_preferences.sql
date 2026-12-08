create table if not exists player_game_preferences (
  user_id text primary key references "user"(id) on delete cascade,
  speed text not null check (speed in ('normal','fast','instant')),
  dice_renderer text not null check (dice_renderer in ('animated','classic')),
  dice_display text not null check (dice_display in ('pips','numerals'))
);
