/**
 * Small programs that run on the graphics card, written in its own language (GLSL). A "plugin" adds a few lines to
 * Babylon's standard material, so that we keep its lighting and shadows and change only what we need.
 */
import {
  Color3, Constants, Effect, MaterialPluginBase, RawTexture2DArray, ShaderMaterial, ShaderStore, Texture, Vector3,
  type BaseTexture, type PBRMaterial, type Scene, type UniformBuffer,
} from '@babylonjs/core';
import { MOUNTAIN_EDGE } from './MountainShape';
import { asset, pixels } from '../game/Assets';

/** Direction in which sunlight travels: low, from the north-north-west. tools/art/sky.py turns the sky to match (328 degrees). */
export const SUN = new Vector3(0.505, -0.30, -0.808).normalize();
const vec = (v: Vector3) => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;

/**
 * Mist that is thicker near the ground and glows around the sun. It replaces Babylon's even fog everywhere at once.
 * The glow fades with the fog colour, so it disappears underground, where the fog is almost black.
 */
export function installMist(): void {
  ShaderStore.IncludesShadersStore.fogFragment = `
#ifdef FOG
#ifdef PBR
vec3 mistRay=vPositionW-vEyePosition.xyz; float mistFar=length(mistRay); vec3 mistDir=mistRay/max(mistFar,.001);
float mistCold=step(${MOUNTAIN_EDGE.toFixed(1)},vPositionW.x); // On the mountain the mist lies on ground that is itself 45 m up, and the low sun hardly colours it.
float mistRise=mistRay.y*.045, mistLow=exp(-max(vEyePosition.y-45.*mistCold,-2.)*.045);
float mistDepth=mistFar*mistLow*(abs(mistRise)>.001?(1.-exp(-mistRise))/mistRise:1.);
float fog=exp(-pow(mistDepth*vFogInfos.w,1.35));
float mistSun=max(dot(mistDir,${vec(SUN.scale(-1))}),0.);
color.rgb=mix(vFogColor*(vec3(1.)+vec3(2.3,1.15,.42)*(1.-mistCold*.8)*pow(mistSun,7.)*smoothstep(.03,.12,vFogColor.r)),color.rgb,clamp(fog,0.,1.));
#else
color.rgb=mix(vFogColor,color.rgb,CalcFogFactor());
#endif
#endif
`;
}

/** Grass and branches lean and flutter in the wind, more towards their tips. */
export class WindPlugin extends MaterialPluginBase {
  static time = 0;
  /** `reach` is how far the tips move, in metres. `byHeight` suits a tree: the top moves, the foot does not. */
  constructor(material: PBRMaterial, private readonly reach: number, private readonly byHeight: boolean) { super(material, 'Wind', 210, { WIND: false }); this._enable(true); }
  override getClassName(): string { return 'WindPlugin'; }
  override prepareDefines(defines: Record<string, unknown>): void { defines.WIND = true; }
  override getUniforms() { return { ubo: [{ name: 'windTime', size: 1, type: 'float' }, { name: 'windReach', size: 2, type: 'vec2' }], vertex: '#ifdef WIND\nuniform float windTime; uniform vec2 windReach;\n#endif' }; }
  override bindForSubMesh(ubo: UniformBuffer): void { ubo.updateFloat('windTime', WindPlugin.time); ubo.updateFloat2('windReach', this.byHeight ? 0 : this.reach, this.byHeight ? this.reach : 0); }
  override getCustomCode(type: string) {
    if (type !== 'vertex') return null;
    return { CUSTOM_VERTEX_UPDATE_WORLDPOS: `
      float sway=uvUpdated.y*uvUpdated.y*windReach.x+clamp(positionUpdated.y*.09,0.,1.2)*windReach.y;
      float gust=sin(windTime*.9+worldPos.x*.11+worldPos.z*.07)*.6+sin(windTime*2.3+worldPos.x*.5+worldPos.z*.35)*.3+sin(windTime*5.1+worldPos.x*2.1+worldPos.y*1.7)*.12;
      worldPos.xyz+=vec3(.8,-.12,.45)*(gust+.35)*sway; vPositionW=worldPos.xyz;` };
  }
}

/**
 * The ground: five scanned surfaces (mud, ash, grass, pine needles, cobbles) mixed by a painted map. Where two meet, the one
 * whose stones stand higher shows through first, which looks far more natural than a plain fade.
 */
export const GROUND_LAYERS = ['mud', 'ash', 'grass', 'needles', 'flagstone'];
/** Width of the ground, in metres. */
export const GROUND_SIZE = 270;
export class GroundPlugin extends MaterialPluginBase {
  private colours: BaseTexture | null = null; private normals: BaseTexture | null = null;
  constructor(material: PBRMaterial, private readonly map: BaseTexture, scene: Scene) { super(material, 'Ground', 220, { GROUND: false }); this._enable(true); void this.load(scene); }
  private async load(scene: Scene): Promise<void> {
    const S = 1024, stack = async (suffix: string) => {
      const all = new Uint8Array(S * S * 4 * GROUND_LAYERS.length);
      (await Promise.all(GROUND_LAYERS.map((n) => pixels(`materials/${n}${suffix}.webp`, S)))).forEach((p, i) => all.set(p, i * S * S * 4));
      const t = new RawTexture2DArray(all, S, S, GROUND_LAYERS.length, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
      t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8; return t;
    };
    [this.colours, this.normals] = await Promise.all([stack(''), stack('_n')]);
  }
  override getClassName(): string { return 'GroundPlugin'; }
  override prepareDefines(defines: Record<string, unknown>): void { defines.GROUND = true; }
  override isReadyForSubMesh(): boolean { return !!this.colours && !!this.normals && this.map.isReady(); }
  override getSamplers(samplers: string[]): void { samplers.push('groundMap', 'groundColours', 'groundNormals'); }
  override bindForSubMesh(ubo: UniformBuffer): void { ubo.setTexture('groundMap', this.map); ubo.setTexture('groundColours', this.colours); ubo.setTexture('groundNormals', this.normals); }
  override getCustomCode(type: string) {
    if (type !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        uniform sampler2D groundMap; uniform highp sampler2DArray groundColours; uniform highp sampler2DArray groundNormals;
        float groundRough=.95;
        // Two overlapping copies at different sizes and angles hide the repeat that a single tiled picture would show.
        void groundLayer(vec2 p,float layer,float tile,float far,out vec3 c,out vec3 n){
          vec2 a=p/tile,b=mat2(.8,.6,-.6,.8)*p/(tile*2.7);
          c=mix(texture(groundColours,vec3(a,layer)).rgb,texture(groundColours,vec3(b,layer)).rgb,.35+far*.35); c*=c;
          n=texture(groundNormals,vec3(a,layer)).xyz*2.-1.; n.y=-n.y; vec3 m=texture(groundNormals,vec3(b,layer)).xyz*2.-1.; n.xy+=m.xy*.5;
        }`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `{
        vec2 gp=vPositionW.xz; vec4 paint=texture(groundMap,gp/${GROUND_SIZE.toFixed(1)}+.5); float far=smoothstep(6.,45.,length(vPositionW-vEyePosition.xyz));
        vec3 c0,c1,c2,c3,c4,n0,n1,n2,n3,n4; groundLayer(gp,0.,2.6,far,c0,n0); groundLayer(gp,1.,2.9,far,c1,n1); c1*=vec3(.62,.58,.55); groundLayer(gp,2.,3.4,far,c2,n2); groundLayer(gp,3.,2.7,far,c3,n3); groundLayer(gp,4.,2.4,far,c4,n4);
        float cobble=clamp((paint.r-.8)*5.,0.,1.), mud=paint.r*(1.-cobble), rest=1.-paint.r;
        vec4 w=vec4(mud,paint.g*rest,paint.b*rest*(1.-paint.g),(1.-paint.b)*rest*(1.-paint.g)); vec4 h=vec4(c0.g,c1.g*.6,c2.g*1.2,c3.g*1.1)*2.2+w; float hc=c4.g*3.2+cobble;
        float top=max(max(max(h.x*step(.01,w.x),h.y*step(.01,w.y)),max(h.z*step(.01,w.z),h.w*step(.01,w.w))),hc*step(.01,cobble))-.22;
        w=max(h-top,0.)*step(.01,w); float wc=max(hc-top,0.)*step(.01,cobble); float sum=w.x+w.y+w.z+w.w+wc+.0001; w/=sum; wc/=sum;
        surfaceAlbedo=c0*w.x+c1*w.y+c2*w.z+c3*w.w+c4*wc*1.25;
        vec3 gn=n0*w.x+n1*w.y+n2*w.z+n3*w.w+n4*wc*1.3;
        // paint.a: 0 dry, up to .5 burned black, above .5 standing water.
        float soot=clamp(paint.a*2.,0.,1.)*step(paint.a,.5), wet=clamp(paint.a*2.-1.,0.,1.); surfaceAlbedo*=1.-soot*.78;
        float pool=smoothstep(.35,.8,wet+(.12-dot(surfaceAlbedo,vec3(.4)))*1.5); surfaceAlbedo*=1.-.6*smoothstep(0.,.5,wet); gn.xy*=1.-pool*.97; groundRough=mix(mix(.94,.55,smoothstep(0.,.6,wet)),.05,pool);
        normalW=normalize(normalW+vec3(gn.x,0.,gn.y)*(1.15-far*.45));
        }`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS: 'metallicRoughness=vec2(0.,groundRough);',
    };
  }
}

/** The sky: a photographed sunset, darkened and cooled, sinking into the mist and a line of far hills. */
export function skyMaterial(scene: Scene): ShaderMaterial {
  Effect.ShadersStore.duskVertexShader = 'precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 d;void main(){d=position;gl_Position=worldViewProjection*vec4(position,1.);}';
  Effect.ShadersStore.duskFragmentShader = `precision highp float;varying vec3 d;uniform sampler2D sky;uniform vec3 mist;uniform float cold;
    float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
    float ridge(vec2 a,float s){return n1(a*3.+s)*.5+n1(a*7.+s)*.28+n1(a*19.+s)*.13+n1(a*47.+s)*.06;}
    void main(){
      vec3 n=normalize(d); float up=asin(clamp(n.y,-1.,1.)); vec2 flat2=normalize(n.xz+1e-5);
      vec3 c=texture2D(sky,vec2(fract(atan(n.x,n.z)/6.2831853),clamp(up/1.5707963,.004,.998))).rgb; c=pow(c,vec3(2.2)); float l=dot(c,vec3(.3,.59,.11));
      c=mix(vec3(l),c,.82)*vec3(.86,.72,.74)*(.42+l*1.9);
      float toSun=max(dot(n,${vec(SUN.scale(-1))}),0.); c=mix(c,dot(c,vec3(.3,.59,.11))*vec3(1.35,.84,.52),pow(toSun,5.)*.92); vec3 haze=mist*(vec3(1.)+vec3(2.3,1.15,.42)*(1.-cold*.8)*pow(toSun,7.));
      c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.62,.78,1.15),cold*.8); // Over the mountain: grey-blue, and thick with snow.
      float city=1.-smoothstep(.1,.75,dot(flat2,normalize(${vec(SUN.scale(-1))}.xz)));
      c=mix(haze,c,smoothstep(mix(.03,.23,city),mix(.24,.44,city),up)); c=mix(c,haze,cold*mix(1.,.45,smoothstep(.2,1.1,up))); c+=vec3(1.5,.75,.28)*(1.-cold*.9)*(pow(toSun,60.)*.5+pow(toSun,700.)*5.);
      c=mix(c,haze*vec3(.80,.79,.86),smoothstep(.006,-.006,up-(.07+.13*ridge(flat2,3.)))); c=mix(c,haze*vec3(.93,.93,.96),smoothstep(.006,-.006,up-(.02+.10*ridge(flat2,9.))));
      gl_FragColor=vec4(c,1.);}`;
  const m = new ShaderMaterial('dusk', scene, 'dusk', { attributes: ['position'], uniforms: ['worldViewProjection', 'mist', 'cold'], samplers: ['sky'] });
  const t = new Texture(asset('sky/dusk.webp'), scene, true); t.wrapV = Texture.CLAMP_ADDRESSMODE; m.setTexture('sky', t); m.setColor3('mist', new Color3(0.5, 0.45, 0.4)); m.setFloat('cold', 0); m.backFaceCulling = false;
  return m;
}

/** Fire: rising, tearing noise shaped into a flame. Each flame starts at a different moment, so no two match. */
export function flameMaterial(scene: Scene): ShaderMaterial {
  Effect.ShadersStore.flameVertexShader = `precision highp float;attribute vec3 position;attribute vec2 uv;
    #include<instancesDeclaration>
    uniform mat4 viewProjection;varying vec2 v;varying float seed;void main(){
    #include<instancesVertex>
    v=uv;seed=fract(finalWorld[3].x*.37+finalWorld[3].z*.73)*50.;gl_Position=viewProjection*finalWorld*vec4(position,1.);}`;
  Effect.ShadersStore.flameFragmentShader = `precision highp float;varying vec2 v;varying float seed;uniform float time;
    float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
    float f3(vec2 p){return n1(p)*.55+n1(p*2.1)*.3+n1(p*4.3)*.15;}
    void main(){
      float t=time*1.7+seed; vec2 p=vec2((v.x-.5)*2.,v.y); p.x+=(f3(vec2(p.x*1.3+seed,p.y*2.-t*1.1))-.5)*1.15*p.y;
      float body=1.-abs(p.x)*(1.35+p.y*1.9)-smoothstep(.25,1.,p.y)*.85; float tear=f3(vec2(p.x*3.2+seed,p.y*2.6-t*1.9));
      float f=clamp(body*1.25-(1.-tear)*(.35+p.y*1.15),0.,1.); f*=smoothstep(0.,.09,v.y);
      vec3 c=mix(vec3(.9,.10,.01),vec3(1.,.42,.06),smoothstep(.05,.35,f)); c=mix(c,vec3(1.,.86,.48),smoothstep(.35,.85,f));
      gl_FragColor=vec4(c*(.5+f*1.7),1.)*smoothstep(0.,.22,f);}`;
  const m = new ShaderMaterial('flame', scene, 'flame', { attributes: ['position', 'uv'], uniforms: ['world', 'viewProjection', 'time'], needAlphaBlending: true });
  m.alphaMode = Constants.ALPHA_ADD; m.backFaceCulling = false; m.disableDepthWrite = true; m.setFloat('time', 0);
  return m;
}
