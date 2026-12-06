import {describe,expect,it} from 'vitest';
import {buildIndex} from '../src/chesstars/data/metaIndex';
import {buildDraftAnalysis} from '../src/draft-service';
import {makeMeta} from './fixture';

const meta=makeMeta();
const index=buildIndex(meta);
const base={
  map:'Test Map',mode:'brawl ball',firstPick:'RED' as const,
  blueBans:['TEST_BRAWLER_1','TEST_BRAWLER_2','TEST_BRAWLER_3'],
  redBans:['TEST_BRAWLER_4','TEST_BRAWLER_5','TEST_BRAWLER_6'],
  bluePicks:[] as string[],redPicks:[] as string[],
  limit:10,includePairs:true,language:'en' as const
};

describe('draft service state validation',()=>{
  it('normalizes map/mode and returns a Blue double-pick pair table when Red starts',()=>{
    const result=buildDraftAnalysis({...base,redPicks:['TEST_BRAWLER_7']},meta,index) as any;
    expect(result.phase).toBe('PICK');
    expect(result.currentPicker).toBe('BLUE');
    expect(result.nextBlueGlobalPickNumber).toBe(2);
    expect(result.doublePick).toBe(true);
    expect(result.pairRanking.pairs.length).toBeGreaterThanOrEqual(10);
    const used=result.pairRanking.pairs.flatMap((pair:any)=>[pair.first.id,pair.second.id]);
    expect(new Set(used).size).toBe(used.length);
  });
  it('projects Red consecutive replies before the next Blue turn without recording them as observed',()=>{
    const result=buildDraftAnalysis({...base,firstPick:'BLUE',bluePicks:['TEST_BRAWLER_7']},meta,index) as any;
    expect(result.currentPicker).toBe('RED');
    expect(result.projection.type).toBe('PROJECTED_RED_RESPONSES');
    expect(result.projection.scenarioCount).toBeGreaterThan(1);
    expect(result.projection.redResponses.length).toBeGreaterThan(0);
    expect(result.ranking.topPicks.length).toBe(10);
    expect(result.ranking.topPicks.every((item:any)=>item.availabilityAcrossProjectedLines>=0)).toBe(true);
  });
  it('returns unique Top 10 candidates',()=>{
    const result=buildDraftAnalysis({...base,redPicks:['TEST_BRAWLER_7']},meta,index) as any;
    const ids=result.ranking.topPicks.map((item:any)=>item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('returns Blue ban recommendations until Blue has filled three bans',()=>{
    const result=buildDraftAnalysis({
      map:'Test Map',firstPick:'BLUE',blueBans:['TEST_BRAWLER_1'],
      redBans:['TEST_BRAWLER_4','TEST_BRAWLER_5','TEST_BRAWLER_6'],language:'en'
    },meta,index) as any;
    expect(result.phase).toBe('BLUE_BAN');
    expect(result.topBlueBanRecommendations.length).toBe(10);
    expect(result.blueBansRemaining).toBe(2);
  });
  it('waits for observed Red bans after Blue bans are complete',()=>{
    const result=buildDraftAnalysis({
      map:'Test Map',firstPick:'BLUE',blueBans:base.blueBans,
      redBans:['TEST_BRAWLER_4'],language:'en'
    },meta,index) as any;
    expect(result.phase).toBe('WAITING_FOR_RED_BANS');
    expect(result.redBansRemaining).toBe(2);
  });
  it('rejects pick counts that violate 1-2-2-1',()=>{
    expect(()=>buildDraftAnalysis({...base,firstPick:'BLUE',redPicks:['TEST_BRAWLER_7']},meta,index)).toThrow(/1-2-2-1/);
  });
  it('rejects duplicated and banned picks',()=>{
    expect(()=>buildDraftAnalysis({...base,redPicks:['TEST_BRAWLER_7'],bluePicks:['TEST_BRAWLER_7']},meta,index)).toThrow(/cannot be picked/);
    expect(()=>buildDraftAnalysis({...base,redPicks:['TEST_BRAWLER_1']},meta,index)).toThrow(/banned brawler/);
  });
  it('allows cross-team blind ban duplicates but rejects same-team duplicates',()=>{
    const result=buildDraftAnalysis({
      ...base,blueBans:['TEST_BRAWLER_1','TEST_BRAWLER_2','TEST_BRAWLER_3'],
      redBans:['TEST_BRAWLER_1','TEST_BRAWLER_5','TEST_BRAWLER_6']
    },meta,index) as any;
    expect(result.phase).toBe('PICK');
    expect(()=>buildDraftAnalysis({
      ...base,blueBans:['TEST_BRAWLER_1','TEST_BRAWLER_1','TEST_BRAWLER_3']
    },meta,index)).toThrow(/more than once/);
  });
  it('waits for the final Red pick when Blue has already filled all three slots',()=>{
    const result=buildDraftAnalysis({
      ...base,firstPick:'BLUE',
      bluePicks:['TEST_BRAWLER_7','TEST_BRAWLER_8','TEST_BRAWLER_9'],
      redPicks:['TEST_BRAWLER_10','TEST_BRAWLER_11']
    },meta,index) as any;
    expect(result.phase).toBe('WAITING_FOR_FINAL_RED_PICK');
    expect(result.bluePicksComplete).toBe(true);
    expect(result.redPicksRemaining).toBe(1);
  });
  it('returns a complete state after all six picks',()=>{
    const result=buildDraftAnalysis({
      ...base,firstPick:'RED',
      redPicks:['TEST_BRAWLER_7','TEST_BRAWLER_8','TEST_BRAWLER_9'],
      bluePicks:['TEST_BRAWLER_10','TEST_BRAWLER_11','TEST_BRAWLER_12']
    },meta,index) as any;
    expect(result.phase).toBe('COMPLETE');
  });
});
