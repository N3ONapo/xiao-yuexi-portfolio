/* Approved Morning sky + directional ocean. Based on original V5 noise; no scene, content, input or collision writes. */
window.createNeonEnvironment=function(context){
const ho=context.coast,Xe=context.scale,pn=context.texture,In=context.originalTexture,ha=context.farSea;
// Cache one small morning cloud field. Several overlapping lobes give each
// cluster its own silhouette. Keep gaps between clusters and the horizon.
const drawMorningClouds = (() => {
  const width = 768, height = 184;
  const clusters = [
    { light: .56, lobes: [[.07,.66,.075,.083],[.12,.61,.066,.12],[.17,.68,.072,.065]] },
    { light: .84, lobes: [[.25,.36,.083,.12],[.32,.27,.077,.17],[.39,.35,.082,.12],[.43,.41,.052,.064]] },
    { light: .46, lobes: [[.51,.73,.061,.055],[.56,.67,.051,.076],[.60,.73,.057,.045]] },
    { light: .64, lobes: [[.65,.43,.071,.092],[.70,.36,.054,.13],[.75,.43,.059,.075]] },
    { light: .78, lobes: [[.82,.24,.07,.11],[.89,.17,.074,.16],[.96,.25,.091,.10],[1.02,.31,.066,.065]] },
    { light: .49, lobes: [[.89,.70,.052,.049],[.93,.66,.034,.064],[.97,.70,.039,.042]] }
  ];
  let cached;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  function smooth(start, end, n) {
    const t = clamp((n - start) / (end - start));
    return t * t * (3 - 2 * t);
  }
  function hash(x, y) {
    let n = Math.imul(x + 71, 374761393) + Math.imul(y + 109, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const u = smooth(0, 1, x - ix), v = smooth(0, 1, y - iy);
    const a = hash(ix, iy), b = hash(ix, iy + 1);
    return (a + (hash(ix + 1, iy) - a) * u) * (1 - v) +
      (b + (hash(ix + 1, iy + 1) - b) * u) * v;
  }
  function createField() {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const u = x / width, v = y / height;
        const coarse = noise(u * 36, v * 15);
        const fine = noise(u * 91, v * 38);
        const warpedX = u + (coarse - .5) * .043;
        const warpedY = v + (noise(u * 24 + 5, v * 14 + 19) - .5) * .15;
        let density = 0, softness = 0, elevation = 0;
        for (const {light, lobes} of clusters) {
          for (const [cx, cy, rx, ry] of lobes) {
            const dx = (warpedX - cx) / rx, dy = (warpedY - cy) / ry;
            const body = 1 - dx * dx - dy * dy;
            if (body > density) {
              density = body;
              softness = light;
              elevation = dy;
            }
          }
        }
        const edge = density + (coarse - .5) * .38 + (fine - .5) * .18;
        const opacity = smooth(.065, .55, edge) * softness;
        if (!opacity) continue;
        const light = clamp(.63 - elevation * .36 + (coarse - .5) * .22);
        const i = (y * width + x) * 4;
        image.data[i] = 151 + light * 83;
        image.data[i + 1] = 185 + light * 50;
        image.data[i + 2] = 209 + light * 29;
        image.data[i + 3] = opacity * 214;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
  return (ctx, viewWidth, horizon) => {
    cached ??= createField();
    ctx.save();
    const gradient = ctx.createLinearGradient(0, 0, 0, horizon);
    gradient.addColorStop(0, '#75a8d6');
    gradient.addColorStop(.45, '#9cc4df');
    gradient.addColorStop(.80, '#b3d2df');
    gradient.addColorStop(1, '#aacbd9');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, viewWidth, horizon + 1);

    const glow = ctx.createRadialGradient(
      viewWidth * .69, horizon * .83, 0,
      viewWidth * .69, horizon * .83, Math.max(viewWidth * .32, horizon));
    glow.addColorStop(0, '#fff0cc38');
    glow.addColorStop(1, '#fff0cc00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, viewWidth, horizon);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cached, 0, 0, viewWidth, horizon);
    ctx.restore();
  };
})();

var OCEAN=(()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function smooth(a,b,x){let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function hash(x,y,seed){let n=Math.imul(x^seed,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function value(x,y,seed,period){let ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy;let u=tx*tx*(3-2*tx),v=ty*ty*(3-2*ty),mod=n=>((n%period)+period)%period;let a=hash(mod(ix),iy,seed),b=hash(mod(ix+1),iy,seed),c=hash(mod(ix),iy+1,seed),d=hash(mod(ix+1),iy+1,seed);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v}
function fbm(x,y,seed,p){let sum=0,weight=0.53;for(let i=0;i<5;i++){sum+=weight*value(x,y,seed+i*79,p);x*=2;y*=2;p*=2;weight*=.5}return sum}
function rgbMix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}

const size=512,world=74,frames=[],depth=new Float32Array(size*size),warp=new Float32Array(size*size),broad=new Float32Array(size*size),patch=new Float32Array(size*size);
let prepared=false,mode='original',skyMode='original',playing=true,lastFrame=-1,firstBuildMs=null,renderFrames=0;
const horizonUniform={value:0};
const stops=[[0,[136,205,194]],[.55,[105,188,190]],[1.7,[64,158,180]],[4.2,[41,126,160]],[10,[48,112,151]],[22,[55,109,146]]];
function prepare(){if(prepared)return;const begin=performance.now(),edges=ho.map(p=>Xe(p)(1.11733)).flatMap(p=>p.map((a,i)=>{const b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1];return [a[0],a[1],dx,dz,dx*dx+dz*dz]}));
// Same island contours as v19. No vertex, navigation or collision writes.
const noiseSize=128,noise=new Float32Array(noiseSize*noiseSize*3);
for(let y=0;y<noiseSize;y++)for(let x=0;x<noiseSize;x++){const p=(y*noiseSize+x)*3;noise[p]=fbm(x/128*16,y/128*5,74,16);noise[p+1]=fbm(x/128*5,y/128*4,153,5);noise[p+2]=fbm(x/128*28,y/128*11,311,28)}
for(let y=0;y<size;y++)for(let x=0;x<size;x++){const wx=(x+.5)/size*world-37,wz=(y+.5)/size*world-37,p=y*size+x;let nearest=1e9;for(const [ax,az,dx,dz,len]of edges){const t=clamp(((wx-ax)*dx+(wz-az)*dz)/len,0,1),d=(wx-ax-t*dx)**2+(wz-az-t*dz)**2;if(d<nearest)nearest=d}depth[p]=Math.sqrt(nearest);const q=((y>>2)*noiseSize+(x>>2))*3;warp[p]=noise[q];broad[p]=noise[q+1];patch[p]=noise[q+2]}
for(let frame=0;frame<8;frame++){const c=document.createElement('canvas');c.width=c.height=size;const z=c.getContext('2d'),im=z.createImageData(size,size),phase=frame/8*Math.PI*2;
for(let y=0;y<size;y++)for(let x=0;x<size;x++){const p=y*size+x,d=depth[p],wx=(x+.5)/size*world-37,wz=(y+.5)/size*world-37;let j=1;while(j<stops.length-1&&d>stops[j][0])j++;const a=stops[j-1],b=stops[j],t=smooth(a[0],b[0],d),col=a[1].map((v,k)=>v+(b[1][k]-v)*t);
// Anisotropic ridges, broken into short facets. Noise warps wave phase, not opacity blobs.
const wave=Math.sin(wz*5.1+wx*.72+(warp[p]-.5)*3.2-phase),wave2=Math.sin(wz*2.35-wx*.29+(patch[p]-.5)*2.0+phase),ridge=Math.pow(Math.max(0,wave),20)*(patch[p]>.43?1:.28),trough=Math.pow(Math.max(0,-wave),9),diffuse=(broad[p]-.46)*15;
const foamBand=Math.exp(-1*((d-.18-Math.sin(phase)*.045)/.10)**2),foam=foamBand*(smooth(.40,.55,patch[p])*.54+.05),sheen=ridge*(3+9*smooth(.4,4,d))-trough*2.5+wave2*1.2+diffuse;
const offset=p*4;for(let k=0;k<3;k++){let value=col[k]+sheen;value=value*(1-foam)+[207,237,224][k]*foam;im.data[offset+k]=clamp(Math.round(value/2)*2,0,255)}im.data[offset+3]=255}
z.putImageData(im,0,0);frames.push(c)}prepared=true;firstBuildMs=performance.now()-begin;}
function apply(index){const image=mode==='original'?In:frames[index];pn.image=image;pn.needsUpdate=true;if(!context.renderer())pn.userData.cpu.data=image.getContext('2d').getImageData(0,0,size,size).data;const useVertex=mode==='original';if(ha.material.vertexColors!==useVertex){ha.material.vertexColors=useVertex;ha.material.needsUpdate=true}ha.material.color.set(useVertex?'#ffffff':'#376d92');context.invalidate();lastFrame=index;}
function updateStatus(){const el=document.getElementById('ocean-status');if(el){el.textContent=(mode==='original'?'A / Original':'B / Directional ocean')+' · '+(context.renderer()?'WebGL':'CPU static')+' · '+(playing?'flow':'paused');el.dataset.mode=mode;el.dataset.buildMs=firstBuildMs===null?'':firstBuildMs.toFixed(2);el.dataset.phase=lastFrame;}}
return {horizonUniform,countRender(){renderFrames++},set(next){if(!context.renderer())return;mode=next;horizonUniform.value=mode==='ocean'?1:0;if(mode!=='original')prepare();apply(0);context.rebuildBackground();updateStatus()},setSky(next){if(!context.renderer())return;skyMode=next;context.rebuildBackground();context.invalidate();},usesCustomSky(){return skyMode==='morning'},decorateSky(canvas,w,h,horizon){if(mode!=='ocean'&&skyMode==='original')return;const ctx=canvas.getContext('2d');if(skyMode==='morning')drawMorningClouds(ctx,w,horizon);const gr=ctx.createLinearGradient(0,horizon*.50,0,horizon);gr.addColorStop(0,'#aacbd900');gr.addColorStop(1,'#aacbd9');ctx.fillStyle=gr;ctx.fillRect(0,horizon*.50,w,horizon*.50+1)},toggle(){playing=!playing;updateStatus()},tick(now){if(mode==='ocean'&&playing&&context.renderer()){const next=Math.floor(now/180)%8;if(next!==lastFrame){apply(next);updateStatus()}}},snapshot(){return {mode,skyMode,playing,renderer:context.renderer()?'webgl':'cpu',phase:lastFrame,firstBuildMs,actualRenderCalls:renderFrames,routeGraphConnected:window.__NEON?.assertAllRoutes(),collisionObjectUnchanged:window.__NEON?.walking===this.walkingReference}},walkingReference:null};
})();



for(const material of context.materials){const previousCompile=material.onBeforeCompile,previousKey=material.customProgramCacheKey();material.onBeforeCompile=function(shader,...args){previousCompile.call(this,shader,...args);shader.uniforms.uOceanMix=OCEAN.horizonUniform;shader.fragmentShader='uniform float uOceanMix;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>',"#include <dithering_fragment>\n#ifdef USE_MAP\nfloat atlasEdge=min(min(vMapUv.x,vMapUv.y),min(1.0-vMapUv.x,1.0-vMapUv.y));gl_FragColor.rgb=mix(vec3(0.2156863,0.4274510,0.5725490),gl_FragColor.rgb,mix(1.0,smoothstep(0.0,0.065,atlasEdge),uOceanMix));\n#endif\nfloat seaHaze=(1.0-smoothstep(0.0,uHorizon*0.11,max(0.0,uHorizon-gl_FragCoord.y)))*uOceanMix;gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.667,0.796,0.851),seaHaze);");};material.customProgramCacheKey=()=>previousKey+'-morning-ocean-v2';}
return OCEAN;
};
