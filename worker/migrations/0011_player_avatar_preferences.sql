alter table player_profile add column avatar_source text not null default 'google'
  check (avatar_source in ('google', 'themed'));
alter table player_profile add column avatar_theme_key text
  check (avatar_theme_key in ('die-1','die-2','die-3','die-4','die-5','die-6',
    'flame','hand','forge','hexer','bonfire','inferno'));
alter table player_profile add column display_name_source text not null default 'generated'
  check (display_name_source in ('generated', 'google', 'custom'));

update player_profile set avatar_theme_key = avatar_key;
update player_profile set display_name_source = 'custom'
  where display_name != 'Player ' || substr(public_id, 1, 6);
