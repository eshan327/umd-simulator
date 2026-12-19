import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>JSON.parse(readFileSync(new URL('./data/'+name+'.json',import.meta.url),'utf8'))
const h=read('grade').rowsNorthToSouthCm
const width=h[0].length
const {indices,sampleIds}=read('compact')

test('orientation, terrain controls and district geometry',()=>{
  assert.deepEqual([width,h.length],[601,241])
  assert.ok(h[120][87]>1150 && Math.abs(h[120][450])<100)
  const shells=read('shells')
  assert.equal(shells.length,20)
  assert.equal(shells.reduce((s,b)=>s+b.xyz.length/9,0),2004)
  assert.equal(shells.find(f=>f.id===458078).xyz.length/9,204)
  assert.equal(read('walks').length,687)
  assert.equal(read('paving').length,73)
  assert.equal(read('pads').filter(f=>f.id===49005).length,1)
})

test('compact mesh covers every source sample within 4 cm and has no flipped faces',()=>{
  const z=h.flat(), visited=new Uint8Array(z.length)
  let maxError=0,area=0
  const orient=(ax,ay,bx,by,cx,cy)=>(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
  for(let i=0;i<indices.length;i+=3){
    const [a,b,c]=indices.slice(i,i+3).map(j=>sampleIds[j])
    const ax=a%width,ay=Math.floor(a/width),bx=b%width,by=Math.floor(b/width),cx=c%width,cy=Math.floor(c/width)
    const d=orient(ax,ay,bx,by,cx,cy)
    assert.ok(d<0)
    area-=d/2
    for(let y=Math.min(ay,by,cy);y<=Math.max(ay,by,cy);y++)
      for(let x=Math.min(ax,bx,cx);x<=Math.max(ax,bx,cx);x++){
        const u=orient(bx,by,cx,cy,x,y),v=orient(cx,cy,ax,ay,x,y),w=d-u-v
        if(u>0||v>0||w>0)continue
        const target=y*width+x
        maxError=Math.max(maxError,Math.abs(z[target]-(u*z[a]+v*z[b]+w*z[c])/d))
        visited[target]=1
      }
  }
  assert.equal(area,600*240)
  assert.ok(visited.every(Boolean))
  assert.ok(maxError<=4.000001)
})
