import { cp, mkdir, rm } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('dist-server', { recursive: true, force: true });
await mkdir('dist-server/migrations', { recursive: true });
await build({
  entryPoints: ['server/start.ts'],
  outfile: 'dist-server/start.js',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  packages: 'external',
  sourcemap: true,
});
await cp('server/migrations/0001_accounts_and_active_saves.sql',
  'dist-server/migrations/0001_accounts_and_active_saves.sql');
await cp('server/migrations/0002_run_explorer_and_playtest_notes.sql',
  'dist-server/migrations/0002_run_explorer_and_playtest_notes.sql');
await cp('server/migrations/0003_scenario_completions.sql',
  'dist-server/migrations/0003_scenario_completions.sql');
await cp('server/migrations/0004_player_records.sql',
  'dist-server/migrations/0004_player_records.sql');
await cp('server/migrations/0005_unified_run_summaries.sql',
  'dist-server/migrations/0005_unified_run_summaries.sql');
await cp('server/migrations/0006_player_profiles_and_achievements.sql',
  'dist-server/migrations/0006_player_profiles_and_achievements.sql');
await cp('server/migrations/0007_player_tip_progress.sql',
  'dist-server/migrations/0007_player_tip_progress.sql');
await cp('server/migrations/0008_player_avatar_preferences.sql',
  'dist-server/migrations/0008_player_avatar_preferences.sql');
await cp('server/migrations/0009_game_preferences.sql',
  'dist-server/migrations/0009_game_preferences.sql');
await cp('server/migrations/0010_account_welcome.sql', 'dist-server/migrations/0010_account_welcome.sql');
await cp('server/migrations/0011_save_upload_parts.sql', 'dist-server/migrations/0011_save_upload_parts.sql');
await cp('server/migrations/0012_active_scenario_save.sql', 'dist-server/migrations/0012_active_scenario_save.sql');
await cp('server/migrations/0013_note_diagnostics.sql', 'dist-server/migrations/0013_note_diagnostics.sql');
