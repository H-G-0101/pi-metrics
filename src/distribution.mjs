// Size distribution of confirmed second migrations (historical period).
// Cached in D1 and recomputed at most hourly, so the scan stays cheap.
export const DISTRIBUTION_TTL=3600000;
export async function refreshDistribution(env,now=Date.now()){
  if(!env.DB||env.HISTORICAL_ENABLED==='false')return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS second_distribution(id INTEGER PRIMARY KEY,updated_at INTEGER NOT NULL,data TEXT NOT NULL)').run();
  const cached=await env.DB.prepare('SELECT updated_at FROM second_distribution WHERE id=1').first();
  if(cached&&now-cached.updated_at<DISTRIBUTION_TTL)return;
  let row;
  try{
    // units are stroops: 1 Pi = 10,000,000
    row=await env.DB.prepare('SELECT COUNT(*) AS total,SUM(CAST(units AS INTEGER)>10000000000) AS a,SUM(CAST(units AS INTEGER)>50000000000) AS b,SUM(CAST(units AS INTEGER)>100000000000) AS c,SUM(CAST(units AS INTEGER)>200000000000) AS d FROM historical2026_events WHERE round=2').first();
  }catch(e){if(String(e.message).includes('no such table'))return;throw e;}
  const data={updatedAt:new Date(now).toISOString(),total:Number(row.total),over1k:Number(row.a||0),over5k:Number(row.b||0),over10k:Number(row.c||0),over20k:Number(row.d||0)};
  await env.DB.prepare('INSERT INTO second_distribution(id,updated_at,data) VALUES(1,?1,?2) ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at,data=excluded.data').bind(now,JSON.stringify(data)).run();
}
