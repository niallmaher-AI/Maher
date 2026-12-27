/**
 * THREE LOOKS TO CHOOSE FROM. This is a sample: once one has been chosen, the other two go.
 *
 *   http://localhost:5173/                  the game as it is now
 *   http://localhost:5173/?style=painted    painted realism: natural people, brushwork instead of photographs, planned colours
 *   http://localhost:5173/?style=bold       bolder illustration: flat bands of light and ink lines, like a picture book
 *
 * Two things make a look: the pictures on surfaces (tools/art/paint.py makes the painted ones), and one last pass over the
 * finished picture. Story, controls and saved games are the same in all three.
 */
import { Effect, PostProcess, type Camera, type Scene } from '@babylonjs/core';

type StyleId = 'now' | 'painted' | 'bold';
/** `relief`: how deep grooves look. `fill`: light from the sky, which lifts the shadows. `rim`: light along the edges of people. */
interface Look { relief: number; fill: number; rim: number }
const LOOKS: Record<StyleId, Look> = { now: { relief: 1, fill: 1, rim: 0 }, painted: { relief: 0.55, fill: 2.1, rim: 0.3 }, bold: { relief: 0.2, fill: 1.9, rim: 0.12 } };

const asked = globalThis.location ? new URLSearchParams(location.search).get('style') : null;
const id: StyleId = asked === 'painted' || asked === 'bold' ? asked : 'now';
export const STYLE = LOOKS[id];
export const PAINTED = id !== 'now';
/** A little sky light along the edges of people, so that they stand out from what is behind them. */
export const RIM = STYLE.rim ? `finalEmissive+=(surfaceAlbedo*.8+vec3(.10,.12,.15))*pow(1.-clamp(dot(normalW,viewDirectionW),0.,1.),3.)*(.35+.65*clamp(normalW.y+.35,0.,1.))*${STYLE.rim.toFixed(2)}*3.*(1.-moonEdge*.6);` : '';

let pass: PostProcess | null = null;
/** The last pass. It must be made again whenever the other effects are, so that it stays last. */
export function paintOver(scene: Scene, camera: Camera): void {
  if (!PAINTED) return; pass?.dispose(camera); const bold = id === 'bold';
  Effect.ShadersStore.paintFragmentShader = `precision highp float; varying vec2 vUV; uniform sampler2D textureSampler; uniform vec2 dot1; ${bold ? 'uniform sampler2D depths;' : ''}
    float grey(vec3 c){return dot(c,vec3(.3,.59,.11));}
    ${bold ? `float ink(vec2 d){ float c=texture2D(depths,vUV).r, k=max(c,.0005);
      float a=texture2D(depths,vUV+vec2(d.x,0.)).r,b=texture2D(depths,vUV-vec2(d.x,0.)).r,e=texture2D(depths,vUV+vec2(0.,d.y)).r,f=texture2D(depths,vUV-vec2(0.,d.y)).r;
      return smoothstep(.035,.09,max(abs(a+b-2.*c),abs(e+f-2.*c))/k)*(1.-smoothstep(.10,.22,c)); }` : ''}
    void main(){
      // The same brush as in tools/art/paint.py, but small: it ties people and places together.
      vec3 best=vec3(0.); float low=9.; for(int q=0;q<4;q++){ vec2 s=vec2(q==1||q==3?1.:-1.,q>1?1.:-1.); vec3 m=vec3(0.); float g2=0.; for(int i=0;i<3;i++)for(int j=0;j<3;j++){ vec3 c=texture2D(textureSampler,vUV+s*vec2(float(i),float(j))*dot1).rgb; m+=c; g2+=grey(c)*grey(c); } m/=9.; float g=grey(m), v=g2/9.-g*g; if(v<low){low=v;best=m;} }
      vec3 c=mix(texture2D(textureSampler,vUV).rgb,best,${bold ? '1.' : '.8'}); float l=grey(c);
      ${bold ? `float n=5.5, step1=(floor(l*n)+smoothstep(.35,.65,fract(l*n)))/n; c*=mix(1.,step1/max(l,.01),.75); l=grey(c); c=mix(vec3(l),c,1.45); c=mix(c,c*c*(3.-2.*c),.35);
      c=mix(c,vec3(.07,.05,.07),ink(dot1*1.3)*.85);`
    : `c=mix(vec3(l),c,1.1); c=pow(c,vec3(.93)); c+=mix(vec3(-.004,.012,.030),vec3(.030,.014,-.014),smoothstep(.12,.62,l)); // Shadows lean to blue-green, light to honey.
      c=mix(c,c*c*(3.-2.*c),.12);`}
      gl_FragColor=vec4(c,1.);
    }`;
  const depths = bold ? scene.enableDepthRenderer(camera, false).getDepthMap() : null;
  const p = pass = new PostProcess('paint', 'paint', ['dot1'], bold ? ['depths'] : null, 1, camera);
  p.onApply = (e) => { const s = Math.max(1, p.height / 1080); e.setFloat2('dot1', s / p.width, s / p.height); if (depths) e.setTexture('depths', depths); };
}
