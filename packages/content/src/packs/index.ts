import type { Pack } from './kit.ts';
import { base } from './base.ts';
import * as quests_gate from './quests/gate.ts';
import * as quests_plaza from './quests/plaza.ts';
import * as quests_anvil from './quests/anvil.ts';
import * as quests_lamp from './quests/lamp.ts';
import * as quests_wheat from './quests/wheat.ts';
import * as quests_river from './quests/river.ts';
import * as quests_meadow from './quests/meadow.ts';
import * as quests_forest from './quests/forest.ts';
import * as legends_a from './legends/a.ts';
import * as legends_b from './legends/b.ts';
import * as rumors_city from './rumors/city.ts';
import * as rumors_wild from './rumors/wild.ts';
import * as letters_city from './letters/city.ts';
import * as letters_wild from './letters/wild.ts';
import * as people_west from './people/west.ts';
import * as people_east from './people/east.ts';
import * as fellows_lone from './fellows/lone.ts';
import * as fellows_teams from './fellows/teams.ts';
import * as things_raw from './things/raw.ts';
import * as things_food from './things/food.ts';
import * as things_tool from './things/tool.ts';
import * as things_keep from './things/keep.ts';
import * as gear_blades from './gear/blades.ts';
import * as gear_wear from './gear/wear.ts';
import * as gear_charms from './gear/charms.ts';
import * as recipes_smith from './recipes/smith.ts';
import * as recipes_cook from './recipes/cook.ts';
import * as nooks_city from './nooks/city.ts';
import * as scenes_more from './scenes/more.ts';
import * as tunes from './tunes.ts';
import * as stories from './stories.ts';
import * as orders from './orders.ts';
import * as nooks_wild from './nooks/wild.ts';
import * as road_more from './road/more.ts';

/** 所有分冊。鍵是檔名；編號必須以檔名最後一段開頭。這個檔一次寫好，之後沒有人要改它。 */
export const PACKS: Record<string, Pack> = {
  'quests/gate': quests_gate,
  'quests/plaza': quests_plaza,
  'quests/anvil': quests_anvil,
  'quests/lamp': quests_lamp,
  'quests/wheat': quests_wheat,
  'quests/river': quests_river,
  'quests/meadow': quests_meadow,
  'quests/forest': quests_forest,
  'legends/a': legends_a,
  'legends/b': legends_b,
  'rumors/city': rumors_city,
  'rumors/wild': rumors_wild,
  'letters/city': letters_city,
  'letters/wild': letters_wild,
  'people/west': people_west,
  'people/east': people_east,
  'fellows/lone': fellows_lone,
  'fellows/teams': fellows_teams,
  'things/raw': things_raw,
  'things/food': things_food,
  'things/tool': things_tool,
  'things/keep': things_keep,
  'gear/blades': gear_blades,
  'gear/wear': gear_wear,
  'gear/charms': gear_charms,
  'recipes/smith': recipes_smith,
  'recipes/cook': recipes_cook,
  'nooks/city': nooks_city,
  'scenes/more': scenes_more,
  'tunes': tunes,
  'stories': stories,
  'orders': orders,
  'nooks/wild': nooks_wild,
  'road/more': road_more,
};
/** 原本就在世界裡的東西：地方、店、五位街角的人、店主、舊物品、狼窩、兩招劍技。 */
export const BASE: Pack = base;
