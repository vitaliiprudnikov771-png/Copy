import type {BrawlMeta} from '../src/chesstars/types/meta';

const brawlers=Array.from({length:48},(_,index)=>({id:16000000+index,name:`TEST_BRAWLER_${index+1}`}));

export function makeMeta():BrawlMeta{
  const mapBrawlers=brawlers.map((brawler,index)=>({
    ...brawler,
    games:500+index*10,
    wins:250+index*4,
    win_rate:0.5+(index%7)*0.005,
    smoothed_wr:0.5+(index%7)*0.005,
    use_rate:0.01+(48-index)*0.0005,
    score:90-index*0.8,
    pick_order:(index%3===0?'FIRST':index%3===1?'MIDDLE':'LAST') as 'FIRST'|'MIDDLE'|'LAST',
    matchups:[]
  }));
  const modeBrawlers=mapBrawlers.map(({id,name,games,wins,win_rate,smoothed_wr,use_rate})=>({
    id,name,games,wins,win_rate,smoothed_wr,use_rate,matchups:[]
  }));
  return {
    schema_version:5,
    updated_at:'2026-12-01T00:00:00Z',
    season_start:'2026-11-01',
    total_battles:100_000,
    min_tier:20,
    params:{
      bayes_prior_weight:50,matchup_smoothing_c:20,matchup_min_samples:8,
      map_matchup_min_samples:8,map_matchup_trust_samples:15,decay_half_life_days:30,
      matchup_min_eff_samples:8,matchup_min_abs_delta:0.02,
      same_mode_weight:0.6,same_mode_cap:40,other_mode_weight:0.3,other_mode_cap:25
    },
    brawlers,
    maps:[{map_name:'Test Map',mode:'brawlBall',total_games:50_000,brawlers:mapBrawlers,matchup_table:[]}],
    modes:[{mode:'brawlBall',total_games:100_000,brawlers:modeBrawlers,matchup_table:[]}],
    global_matchups:[],
    roles:{version:1,roles:[]}
  };
}
