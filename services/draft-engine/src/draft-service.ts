import {
  applyPick,
  banRecommendations,
  createDraft,
  pickRecommendations,
  sideOfPick,
  totalPicked,
  type Candidate,
  type DraftState,
  type EngineI18n,
  type Side
} from './chesstars/utils/draftEngine';
import { buildIndex, type MetaIndex } from './chesstars/data/metaIndex';
import { brawlerName, normalizeName, ROLE_NAME_ALIAS } from './chesstars/i18n/gameData';
import { translate } from './chesstars/i18n/translate';
import type { Lang } from './chesstars/i18n/langs';
import type { BrawlMeta } from './chesstars/types/meta';

export type BrawlerInput = string | number;
export interface DraftInput {
  map: string;
  mode?: string;
  firstPick: 'BLUE' | 'RED';
  blueBans?: BrawlerInput[];
  redBans?: BrawlerInput[];
  bluePicks?: BrawlerInput[];
  redPicks?: BrawlerInput[];
  limit?: number;
  includePairs?: boolean;
  language?: Lang;
}
interface Branch { state: DraftState; redResponses: number[] }
interface CandidateAggregate {
  candidate: Candidate;
  count: number;
  sums: Record<'score'|'mapScore'|'baseWR'|'useRate'|'base'|'counter'|'comp'|'orderAdj'|'total', number>;
  reasons: Map<string, {tone: string; text: string}>;
  tags: Map<string, {tone: string; text: string}>;
  matchup: Map<number, {
    name: string; count: number; delta: number; samples: number;
    sources: Map<string, number>; hasSampleCount: number;
  }>;
}

const MODE_ALIASES: Record<string, string> = {
  bounty: 'bounty', brawlball: 'brawlBall', knockout: 'knockout',
  hotzone: 'hotZone', gemgrab: 'gemGrab', heist: 'heist'
};
const round = (n: number, digits = 2): number => {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
};
function makeI18n(language: Lang): EngineI18n {
  return {
    t: (key, params) => translate(language, key, params),
    brawler: name => brawlerName(language, name)
  };
}
function resolveMap(idx: MetaIndex, raw: string) {
  const key = normalizeName(raw);
  const map = idx.meta.maps.find(item => normalizeName(item.map_name) === key);
  if (!map) throw new Error(`Unknown map "${raw}". Use a current map name from the game rotation.`);
  return map;
}
function resolveMode(raw: string | undefined, mapMode: string): string {
  if (!raw?.trim()) return mapMode;
  const key = MODE_ALIASES[normalizeName(raw)] ?? raw.trim();
  if (key !== mapMode) throw new Error(`Map mode mismatch: this map belongs to "${mapMode}", not "${raw}".`);
  return key;
}
function resolveBrawler(idx: MetaIndex, raw: BrawlerInput): number {
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw) || !idx.brawlerById.has(raw)) throw new Error(`Unknown brawler ID: ${raw}`);
    return raw;
  }
  const value = raw.trim();
  if (!value) throw new Error('Brawler name cannot be empty.');
  if (/^\d+$/.test(value) && idx.brawlerById.has(Number(value))) return Number(value);
  let key = normalizeName(value);
  key = ROLE_NAME_ALIAS[key] ?? key;
  const found = idx.brawlerByName.get(key);
  if (!found) throw new Error(`Unknown brawler "${raw}". Use its official English name or numeric ID.`);
  return found.id;
}
function resolveTeam(idx: MetaIndex, values: BrawlerInput[] | undefined, label: string): number[] {
  const ids = (values ?? []).map(value => resolveBrawler(idx, value));
  if (ids.length > 3) throw new Error(`${label} can contain at most 3 brawlers.`);
  if (new Set(ids).size !== ids.length) throw new Error(`${label} contains the same brawler more than once.`);
  return ids;
}
function isPickPrefixValid(state: DraftState): boolean {
  const total = totalPicked(state);
  let expectedBlue = 0;
  let expectedRed = 0;
  for (let pick = 1; pick <= total; pick += 1) {
    if (sideOfPick(state, pick) === 'ally') expectedBlue += 1;
    else expectedRed += 1;
  }
  return expectedBlue === state.ally.length && expectedRed === state.enemy.length;
}
function makeState(input: DraftInput, idx: MetaIndex): DraftState {
  const map = resolveMap(idx, input.map);
  const mode = resolveMode(input.mode, map.mode);
  if (!idx.modeByName.has(mode)) throw new Error(`Unknown game mode "${mode}".`);
  const blueBans = resolveTeam(idx, input.blueBans, 'blueBans');
  const redBans = resolveTeam(idx, input.redBans, 'redBans');
  const bluePicks = resolveTeam(idx, input.bluePicks, 'bluePicks');
  const redPicks = resolveTeam(idx, input.redPicks, 'redPicks');

  const picked = [...bluePicks, ...redPicks];
  if (new Set(picked).size !== picked.length) throw new Error('A brawler cannot be picked by both teams or repeated in one team.');
  const banned = new Set([...blueBans, ...redBans]);
  if (picked.some(id => banned.has(id))) throw new Error("A banned brawler cannot appear in either team's picks.");
  if (picked.length > 0 && (blueBans.length !== 3 || redBans.length !== 3)) {
    throw new Error('Picks cannot begin until all 3 Blue and all 3 Red bans are recorded.');
  }

  const state = createDraft(map.map_name, mode, input.firstPick === 'BLUE' ? 'ally' : 'enemy');
  state.ally = bluePicks;
  state.enemy = redPicks;
  state.bans = [
    blueBans[0] ?? null, blueBans[1] ?? null, blueBans[2] ?? null,
    redBans[0] ?? null, redBans[1] ?? null, redBans[2] ?? null
  ];
  if (!isPickPrefixValid(state)) {
    throw new Error('Pick counts do not match the 1-2-2-1 snake order for the selected first-pick team.');
  }
  return state;
}
function setBluePickActive(state: DraftState): DraftState {
  return {...state, active: {kind: 'ally', index: state.ally.length}};
}
function setBlueBanActive(state: DraftState): DraftState {
  const index = state.bans.slice(0, 3).findIndex(value => value === null);
  return {...state, active: {kind: 'ban', index: index < 0 ? 2 : index}};
}

/** Simulate up to 3 leading Red meta threats per Red slot until Blue picks next. */
function branchUntilBlue(initial: DraftState, idx: MetaIndex, i18n: EngineI18n, maxPerRedTurn = 3): Branch[] {
  const total = totalPicked(initial);
  if (total >= 6) return [];
  if (sideOfPick(initial, total + 1) === 'ally') {
    return [{state: setBluePickActive(initial), redResponses: []}];
  }
  const redState = {...initial, active: {kind: 'enemy' as const, index: initial.enemy.length}};
  const threats = pickRecommendations(idx, redState, maxPerRedTurn, i18n);
  const branches: Branch[] = [];
  for (const threat of threats) {
    const next = applyPick(redState, threat.id);
    for (const child of branchUntilBlue(next, idx, i18n, maxPerRedTurn)) {
      branches.push({state: child.state, redResponses: [threat.id, ...child.redResponses]});
    }
  }
  return branches;
}
function addCandidate(aggregate: CandidateAggregate, candidate: Candidate): void {
  aggregate.count += 1;
  aggregate.sums.score += candidate.score;
  aggregate.sums.mapScore += candidate.mapScore;
  aggregate.sums.baseWR += candidate.baseWR;
  aggregate.sums.useRate += candidate.useRate;
  aggregate.sums.base += candidate.breakdown.base;
  aggregate.sums.counter += candidate.breakdown.counter;
  aggregate.sums.comp += candidate.breakdown.comp;
  aggregate.sums.orderAdj += candidate.breakdown.orderAdj;
  aggregate.sums.total += candidate.breakdown.total;
  for (const reason of candidate.breakdown.reasons) aggregate.reasons.set(reason.text, {tone: reason.tone, text: reason.text});
  for (const tag of candidate.tags) aggregate.tags.set(tag.text, {tone: tag.tone, text: tag.text});
  for (const detail of candidate.counterDetails) {
    const item = aggregate.matchup.get(detail.opponentId) ?? {
      name: detail.opponentName, count: 0, delta: 0, samples: 0,
      sources: new Map<string, number>(), hasSampleCount: 0
    };
    item.count += 1;
    item.delta += detail.delta;
    item.samples += detail.samples;
    if (detail.hasSample) item.hasSampleCount += 1;
    item.sources.set(detail.source, (item.sources.get(detail.source) ?? 0) + 1);
    aggregate.matchup.set(detail.opponentId, item);
  }
}
function summarizeCandidate(id: number, aggregate: CandidateAggregate, totalBranches: number, language: Lang) {
  const divisor = aggregate.count || 1;
  const first = aggregate.candidate;
  const sourceByOpponent = (sources: Map<string, number>) =>
    [...sources.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'none';
  return {
    id,
    name: brawlerName(language, first.name),
    canonicalName: first.name,
    score: round(aggregate.sums.score / divisor),
    mapScore: round(aggregate.sums.mapScore / divisor),
    baseWinRate: round(aggregate.sums.baseWR / divisor, 4),
    useRate: round(aggregate.sums.useRate / divisor, 4),
    class: first.cls,
    pickOrder: first.pickOrder,
    position: first.position,
    hasData: first.hasData,
    availabilityAcrossProjectedLines: round(aggregate.count / Math.max(1, totalBranches), 3),
    evaluatedLines: aggregate.count,
    totalProjectedLines: totalBranches,
    tags: [...aggregate.tags.values()],
    reasons: [...aggregate.reasons.values()],
    breakdown: {
      base: round(aggregate.sums.base / divisor),
      counter: round(aggregate.sums.counter / divisor),
      composition: round(aggregate.sums.comp / divisor),
      orderAdjustment: round(aggregate.sums.orderAdj / divisor),
      total: round(aggregate.sums.total / divisor)
    },
    counterDetails: [...aggregate.matchup.entries()].map(([opponentId, detail]) => ({
      opponentId,
      opponentName: detail.name,
      deltaPp: round(detail.delta / detail.count),
      effectiveSamples: round(detail.samples / detail.count),
      coverageAcrossEvaluatedLines: round(detail.hasSampleCount / detail.count, 3),
      source: sourceByOpponent(detail.sources)
    }))
  };
}
function aggregatePicks(idx: MetaIndex, branches: Branch[], limit: number, language: Lang, i18n: EngineI18n) {
  const aggregates = new Map<number, CandidateAggregate>();
  for (const branch of branches) {
    const recommendations = pickRecommendations(idx, branch.state, idx.meta.brawlers.length, i18n);
    for (const candidate of recommendations) {
      const current = aggregates.get(candidate.id) ?? {
        candidate, count: 0,
        sums: {score:0,mapScore:0,baseWR:0,useRate:0,base:0,counter:0,comp:0,orderAdj:0,total:0},
        reasons: new Map(), tags: new Map(), matchup: new Map()
      };
      addCandidate(current, candidate);
      aggregates.set(candidate.id, current);
    }
  }
  return [...aggregates.entries()]
    .map(([id, aggregate]) => summarizeCandidate(id, aggregate, branches.length, language))
    .sort((a, b) => b.score - a.score ||
      b.availabilityAcrossProjectedLines - a.availabilityAcrossProjectedLines || a.id - b.id)
    .slice(0, limit);
}
function isBlueDoublePick(state: DraftState): boolean {
  const next = totalPicked(state) + 1;
  return next < 6 && sideOfPick(state, next) === 'ally' && sideOfPick(state, next + 1) === 'ally';
}
function aggregatePairs(idx: MetaIndex, branches: Branch[], language: Lang, i18n: EngineI18n, maxRows = 20) {
  type PairAgg = {first: Candidate; second: Candidate; count: number; score: number; firstScore: number; secondScore: number};
  const all = new Map<string, PairAgg>();
  for (const branch of branches) {
    const firstState = setBluePickActive(branch.state);
    const firstCandidates = pickRecommendations(idx, firstState, 30, i18n);
    for (const first of firstCandidates) {
      const afterFirst = applyPick(firstState, first.id);
      if (afterFirst.ally.length !== firstState.ally.length + 1) continue;
      if (sideOfPick(afterFirst, totalPicked(afterFirst) + 1) !== 'ally') continue;
      const secondCandidates = pickRecommendations(idx, afterFirst, 30, i18n);
      for (const second of secondCandidates) {
        if (first.id === second.id) continue;
        const key = `${first.id}>${second.id}`;
        const current = all.get(key) ?? {first,second,count:0,score:0,firstScore:0,secondScore:0};
        current.count += 1;
        current.score += 0.55 * first.score + 0.45 * second.score;
        current.firstScore += first.score;
        current.secondScore += second.score;
        all.set(key, current);
      }
    }
  }
  const ranked = [...all.values()].map(item => ({
    first: {id:item.first.id,name:brawlerName(language,item.first.name),canonicalName:item.first.name,engineScore:round(item.firstScore/item.count)},
    second: {id:item.second.id,name:brawlerName(language,item.second.name),canonicalName:item.second.name,engineScore:round(item.secondScore/item.count)},
    pairScore:round(item.score/item.count),
    availabilityAcrossProjectedLines:round(item.count/Math.max(1,branches.length),3),
    evaluatedLines:item.count,
    totalProjectedLines:branches.length
  })).sort((a,b) => b.pairScore-a.pairScore ||
    b.availabilityAcrossProjectedLines-a.availabilityAcrossProjectedLines ||
    a.first.id-b.first.id || a.second.id-b.second.id);

  // The full pair table must be globally disjoint, not merely unique per row.
  const used = new Set<number>();
  const disjoint: typeof ranked = [];
  for (const pair of ranked) {
    if (used.has(pair.first.id) || used.has(pair.second.id)) continue;
    disjoint.push(pair);
    used.add(pair.first.id);
    used.add(pair.second.id);
    if (disjoint.length >= maxRows) break;
  }
  return disjoint;
}

export function buildDraftAnalysis(input: DraftInput, meta: BrawlMeta, idx: MetaIndex = buildIndex(meta)) {
  const language = input.language ?? 'en';
  const i18n = makeI18n(language);
  const state = makeState(input, idx);
  const blueBans = input.blueBans ?? [];
  const redBans = input.redBans ?? [];

  if (blueBans.length < 3) {
    const bans = banRecommendations(idx, setBlueBanActive(state), input.limit ?? 10, i18n);
    return {
      phase:'BLUE_BAN', nextAction:'record_blue_ban', map:state.mapName, mode:state.mode,
      firstPick:input.firstPick, blueBansRemaining:3-blueBans.length,
      topBlueBanRecommendations:bans.map(candidate => ({
        id:candidate.id,name:brawlerName(language,candidate.name),canonicalName:candidate.name,
        score:round(candidate.score),mapScore:round(candidate.mapScore),useRate:round(candidate.useRate,4),
        hasData:candidate.hasData,reasons:candidate.breakdown.reasons
      }))
    };
  }
  if (redBans.length < 3) {
    return {
      phase:'WAITING_FOR_RED_BANS',nextAction:'record_red_bans',map:state.mapName,mode:state.mode,
      firstPick:input.firstPick,redBansRemaining:3-redBans.length,
      message:'Blue bans are complete. Record the observed Red bans before starting pick recommendations.'
    };
  }

  const totalPicks = totalPicked(state);
  if (totalPicks >= 6) {
    return {phase:'COMPLETE',nextAction:'review_final_draft',map:state.mapName,mode:state.mode,
      firstPick:input.firstPick,bluePicks:state.ally,redPicks:state.enemy};
  }

  const currentPicker: Side = sideOfPick(state,totalPicks+1);
  let nextBlueGlobalPickNumber: number | null = null;
  for(let n=totalPicks+1;n<=6;n++){
    if(sideOfPick(state,n)==='ally'){nextBlueGlobalPickNumber=n;break;}
  }
  if(nextBlueGlobalPickNumber===null){
    return {
      phase:'WAITING_FOR_FINAL_RED_PICK',
      nextAction:'record_final_red_pick',
      map:state.mapName,
      mode:state.mode,
      firstPick:input.firstPick,
      bluePicksComplete:true,
      redPicksRemaining:3-state.enemy.length,
      message:'Blue has completed all three picks. Record the final observed Red pick; there is no further Blue pick to recommend.'
    };
  }
  const branches = branchUntilBlue(state,idx,i18n);
  if (branches.length===0) throw new Error('The board is complete or no valid projected Red response line remains.');
  const languageLimit = Math.min(10,Math.max(1,input.limit??10));
  const topPicks = aggregatePicks(idx,branches,languageLimit,language,i18n);
  const doublePick = branches.every(branch=>isBlueDoublePick(branch.state));
  const projectedResponseCounts = new Map<number,number>();
  for (const branch of branches) for (const id of branch.redResponses) {
    projectedResponseCounts.set(id,(projectedResponseCounts.get(id)??0)+1);
  }
  const projectedRedResponses = [...projectedResponseCounts.entries()].map(([id,lines])=>({
    id,name:brawlerName(language,idx.brawlerById.get(id)?.name??String(id)),
    lines,totalLines:branches.length,shareOfLines:round(lines/branches.length,3)
  })).sort((a,b)=>b.lines-a.lines||a.id-b.id);

  return {
    phase:'PICK',nextAction:'pick_blue_brawler',map:state.mapName,mode:state.mode,firstPick:input.firstPick,
    observedPicks:{blue:state.ally.length,red:state.enemy.length},
    currentPicker:currentPicker==='ally'?'BLUE':'RED',
    nextBlueGlobalPickNumber,
    projection:{
      type:branches.some(branch=>branch.redResponses.length>0)?'PROJECTED_RED_RESPONSES':'DIRECT',
      scenarioCount:branches.length,redThreatCandidatesPerTurn:3,
      aggregation:'equal-weight scenarios; not probability or win-rate prediction',
      redResponses:projectedRedResponses
    },
    ranking:{
      source:'ChesStars draftEngine.ts',
      metric:'mean source-engine score over available projected response lines; availability is displayed separately',
      topPicks
    },
    doublePick:doublePick&&(input.includePairs??true),
    pairRanking:doublePick&&(input.includePairs??true)?{
      source:'derived two-slot planner; each slot evaluated by the original ChesStars engine',
      formula:'0.55 × first-slot engine score + 0.45 × second-slot engine score',
      disjointRows:true,pairs:aggregatePairs(idx,branches,language,i18n,20)
    }:null
  };
}
