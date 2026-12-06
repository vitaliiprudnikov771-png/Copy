import { buildIndex } from './chesstars/data/metaIndex';
import { validateMeta, type BrawlMeta } from './chesstars/types/meta';
import type { MetaIndex } from './chesstars/data/metaIndex';

const DEFAULT_META_URL = 'https://raw.githubusercontent.com/Dhik0/ChesStars-Web/main/public/data/brawl_meta.json';
const MAX_META_BYTES = 24 * 1024 * 1024;
const CACHE_MS = 15 * 60 * 1000;

export interface MetaSnapshot {
  meta: BrawlMeta;
  index: MetaIndex;
  fetchedAt: number;
  stale: boolean;
  etag?: string;
}
let snapshot: MetaSnapshot | null = null;
let refreshInFlight: Promise<MetaSnapshot> | null = null;

async function refreshMeta(): Promise<MetaSnapshot> {
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),20_000);
  const headers: Record<string,string> = {accept:'application/json'};
  if(snapshot?.etag) headers['if-none-match']=snapshot.etag;
  try {
    const response = await fetch(process.env.META_DATA_URL||DEFAULT_META_URL,{
      method:'GET',headers,signal:controller.signal
    });
    if(response.status===304&&snapshot){
      snapshot={...snapshot,fetchedAt:Date.now(),stale:false};
      return snapshot;
    }
    if(!response.ok) throw new Error(`Metadata request failed: HTTP ${response.status}`);
    const length=Number(response.headers.get('content-length')??'0');
    if(length>MAX_META_BYTES) throw new Error('Metadata payload exceeds the configured size limit.');
    const body=await response.text();
    if(Buffer.byteLength(body,'utf8')>MAX_META_BYTES) throw new Error('Metadata payload exceeds the configured size limit.');
    const meta=validateMeta(JSON.parse(body) as unknown);
    if(meta.schema_version!==5) throw new Error(`Expected metadata schema v5, received v${meta.schema_version}.`);
    if(meta.maps.length===0||meta.brawlers.length<10) throw new Error('Metadata passed schema validation but does not contain a usable draft pool.');
    snapshot={meta,index:buildIndex(meta),fetchedAt:Date.now(),stale:false,etag:response.headers.get('etag')??undefined};
    return snapshot;
  } finally {clearTimeout(timeout);}
}
export async function getMetaSnapshot():Promise<MetaSnapshot>{
  if(snapshot&&Date.now()-snapshot.fetchedAt<CACHE_MS) return snapshot;
  if(refreshInFlight) return refreshInFlight;
  refreshInFlight=refreshMeta().catch(error=>{
    if(snapshot){
      console.warn('[draft-engine] metadata refresh failed; using last-known-good snapshot:',error);
      snapshot={...snapshot,fetchedAt:Date.now(),stale:true};
      return snapshot;
    }
    throw error;
  }).finally(()=>{refreshInFlight=null;});
  return refreshInFlight;
}
