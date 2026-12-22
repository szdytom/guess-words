import { Wllama } from './runtime.js'
const engine = new Wllama({default:new URL('wllama.wasm',location.href).href})
async function fetchFile(name) {
  const r = await fetch(name)
  if (!r.ok) throw Error(name+' '+r.status)
  return r
}
async function init() {
  // Keep complete parts across page loads, even if a later request fails.
  const cache = await self.caches?.open('qwen-q8-06507c7b').catch(()=>null)
  const parts = []
  let loaded = 0, reported = 0
  async function part(i) {
    const name = 'q8-'+String(i).padStart(2,'0')
    const hit = await cache?.match(name)
    const response = hit || await fetchFile(name)
    const stream = response.body.pipeThrough(new TransformStream({
      transform(chunk, controller) {
        loaded += chunk.byteLength
        if (loaded-reported >= 250000 || loaded===639150592) {
          reported = loaded
          postMessage({loaded})
        }
        controller.enqueue(chunk)
      }
    }))
    const blob = await new Response(stream).blob()
    const expected = i===12 ? 639150592-12*47*1048576 : 47*1048576
    if(blob.size!==expected) {
      await cache?.delete(name)
      throw Error('incomplete '+name)
    }
    if(cache && !hit) await cache.put(name,new Response(blob)).catch(()=>{})
    parts[i] = blob
  }
  for (let i=0;i<13;i+=3) {
    await Promise.all(Array.from({length:Math.min(3,13-i)},(_,k)=>part(i+k)))
  }
  postMessage({progress:'正在启动 Qwen3…'})
  const model = new Blob(parts)
  if(model.size!==639150592) throw Error('incomplete model')
  await engine.loadModel([model],{embeddings:true,pooling_type:'last',n_ctx:512,n_batch:512,n_threads:1})
  postMessage({progress:'正在加载词库…'})
  const index = new Float32Array(await (await fetchFile('center.bin')).arrayBuffer())
  const [words,py,pairs] = await (await fetchFile('lexicon.json')).json()
  if(index.length!==(words.length+1)*1024) throw Error('index')
  const entry = i => [words[i],py[i]]
  return async clues => {
    const scores = []
    for(const s of clues){
      const input = 'Instruct: Given a Chinese description, retrieve the two-character Chinese word it describes.\nQuery: '+s
      const res = await engine.createEmbedding({input})
      const vec = res.data[0].embedding
      if(vec.length!==1024) throw Error('embedding')
      const norm = Math.hypot(...vec)
      const centered = vec.map((x,k)=>x/norm-index[k])
      const len = Math.hypot(...centered)
      scores.push(words.map((w,j)=>{
        if(s.includes(w[0])||s.includes(w[1])) return -Infinity
        let dot=0
        for(let k=0;k<1024;k++) dot+=centered[k]*index[(j+1)*1024+k]
        return dot/len
      }))
    }
    return pairs.map(([a,b])=>({a,b,score:scores[0][a]+scores[1][b]}))
      .filter(x=>Number.isFinite(x.score)).sort((x,y)=>y.score-x.score)
      .slice(0,3).map(({a,b})=>[entry(a),entry(b)])
  }
}
let solve
self.onmessage = async ({data})=>{
  try {
    if(data === 'init') {
      solve = await init()
      postMessage({ready:true})
      return
    }
    postMessage({progress:'正在猜词…'})
    postMessage({rows:await solve(data)})
  } catch(error) {
    console.error(error)
    postMessage({error:true})
  }
}
