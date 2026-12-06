import {createServer} from 'node:http';
import {createMcpHandler,McpServer} from '@modelcontextprotocol/server';
import {toNodeHandler} from '@modelcontextprotocol/node';
import * as z from 'zod/v4';
import {buildDraftAnalysis,type BrawlerInput} from './draft-service';
import {getMetaSnapshot} from './meta-loader';

const brawlerInput=z.union([
  z.number().int().positive(),
  z.string().trim().min(1).max(64)
]);
const schema=z.object({
  map:z.string().trim().min(1).max(120).describe('Exact map name from the current Brawl Stars map rotation.'),
  mode:z.string().trim().min(1).max(40).optional().describe('Mode key or display name; omitted mode is inferred from the map.'),
  firstPick:z.enum(['BLUE','RED']).describe('Which team selects the first brawler. The user is always BLUE.'),
  blueBans:z.array(brawlerInput).max(3).default([]),
  redBans:z.array(brawlerInput).max(3).default([]),
  bluePicks:z.array(brawlerInput).max(3).default([]),
  redPicks:z.array(brawlerInput).max(3).default([]),
  limit:z.number().int().min(1).max(10).default(10),
  includePairs:z.boolean().default(true),
  language:z.enum(['en','zh-CN','zh-TW']).default('en')
}).strict();

const handler=createMcpHandler(()=>{
  const server=new McpServer({name:'brawl-draft-engine',version:'0.1.0'});
  server.registerTool('get_draft_recommendations',{
    title:'Get live Brawl Stars draft recommendations',
    description:[
      'Use after each observed ban or pick to recalculate the user BLUE team draft.',
      'Returns source-engine ban suggestions or the next BLUE-pick Top 10.',
      'When RED must move before BLUE, explores up to three leading RED meta threats per RED pick until BLUE is next.',
      'All entries in projection.redResponses are hypothetical scenario branches, never observed enemy picks.',
      'On a BLUE double-pick turn, pairRanking contains up to 20 globally disjoint pairs. After the first BLUE pick is observed, call again for single-slot recommendations.',
      'Pass only observed bans and picks in the input. The user is always BLUE; firstPick only means who selects the first brawler.'
    ].join(' '),
    inputSchema:schema,
    annotations:{readOnlyHint:true,idempotentHint:true,openWorldHint:false}
  },async(input:{
    map:string;mode?:string;firstPick:'BLUE'|'RED';blueBans:BrawlerInput[];redBans:BrawlerInput[];
    bluePicks:BrawlerInput[];redPicks:BrawlerInput[];limit:number;includePairs:boolean;
    language:'en'|'zh-CN'|'zh-TW'
  })=>{
    try{
      const snapshot=await getMetaSnapshot();
      const result=buildDraftAnalysis(input,snapshot.meta,snapshot.index);
      return {content:[{type:'text',text:JSON.stringify({
        engineVersion:'0.1.0',
        metadata:{
          schemaVersion:snapshot.meta.schema_version,
          updatedAt:snapshot.meta.updated_at,
          totalBattles:snapshot.meta.total_battles,
          brawlerCount:snapshot.meta.brawlers.length,
          mapCount:snapshot.meta.maps.length,
          modeCount:snapshot.meta.modes.length,
          staleSnapshot:snapshot.stale
        },
        ...result
      })}]};
    }catch(error){
      return {isError:true,content:[{type:'text',text:error instanceof Error?error.message:'Draft analysis failed.'}]};
    }
  });
  return server;
},{responseMode:'json'});

const nodeHandler=toNodeHandler(handler);
const allowedHosts=new Set((process.env.ALLOWED_HOSTS??'').split(',').map(v=>v.trim().toLowerCase()).filter(Boolean));
const MAX_CONTENT_LENGTH=64*1024;
const WINDOW_MS=60_000;
const MAX_REQUESTS_PER_WINDOW=600;
let windowStarted=Date.now();
let requestCount=0;

function isAllowedHost(header:string|undefined):boolean{
  if(!header)return false;
  const host=header.split(':')[0]?.toLowerCase()??'';
  return host.endsWith('.onrender.com')||allowedHosts.has(host);
}

const httpServer=createServer((req,res)=>{
  const url=new URL(req.url??'/','http://localhost');
  if(req.method==='GET'&&url.pathname==='/health'){
    res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
    res.end(JSON.stringify({status:'ok',service:'brawl-draft-engine',version:'0.1.0'}));
    return;
  }
  if(url.pathname!=='/mcp'){
    res.writeHead(404,{'content-type':'application/json; charset=utf-8'});
    res.end(JSON.stringify({error:'Not found'}));
    return;
  }
  if(!isAllowedHost(req.headers.host)){
    res.writeHead(403,{'content-type':'application/json; charset=utf-8'});
    res.end(JSON.stringify({error:'Host is not allowed'}));
    return;
  }
  const contentLength=Number(req.headers['content-length']??0);
  if(Number.isFinite(contentLength)&&contentLength>MAX_CONTENT_LENGTH){
    res.writeHead(413,{'content-type':'application/json; charset=utf-8'});
    res.end(JSON.stringify({error:'Request body is too large'}));
    return;
  }
  const now=Date.now();
  if(now-windowStarted>=WINDOW_MS){windowStarted=now;requestCount=0;}
  requestCount+=1;
  if(requestCount>MAX_REQUESTS_PER_WINDOW){
    res.writeHead(429,{'content-type':'application/json; charset=utf-8','retry-after':'60'});
    res.end(JSON.stringify({error:'Rate limit exceeded'}));
    return;
  }
  void nodeHandler(req,res);
});

const port=Number(process.env.PORT??10000);
httpServer.listen(port,'0.0.0.0',()=>console.log(`[brawl-draft-engine] MCP listening on 0.0.0.0:${port}/mcp`));

async function shutdown(signal:string):Promise<void>{
  console.log(`[brawl-draft-engine] received ${signal}, shutting down`);
  httpServer.close();
  await handler.close();
  process.exit(0);
}
process.on('SIGINT',()=>void shutdown('SIGINT'));
process.on('SIGTERM',()=>void shutdown('SIGTERM'));
