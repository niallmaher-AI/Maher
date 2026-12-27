/**
 * Small programs that run on the graphics card, written in its own language (GLSL). A "plugin" adds a few lines to
 * Babylon's standard material, so that we keep its lighting and shadows and change only what we need.
 */
import {
  Color3, Constants, Effect, MaterialPluginBase, RawTexture2DArray, ShaderMaterial, ShaderStore, Texture, Vector3,
  type BaseTexture, type PBRMaterial, type Scene, type UniformBuffer, RegisterClass } from '@babylonjs/core';
import { MOUNTAIN_EDGE } from './MountainShape';
import { asset, pixels } from '../game/Assets';

/** Where the sun stands in the photographed sky, in degrees clockwise from north. tools/art/sky.py turned the picture to match. */
export const PHOTO_SUN = 328;
const RAD = Math.PI / 180;
/** Direction towards something in the sky. */
export function towards(bearing: number, height: number, out = new Vector3()): Vector3 { const b = bearing * RAD, h = height * RAD; return out.set(Math.sin(b) * Math.cos(h), Math.sin(h), Math.cos(b) * Math.cos(h)); }

/**
 * The mist shader needs to know where the sun is and how strongly the mist glows around it. Every material already receives
 * two fog numbers, "start" and "end", that this kind of fog does not use, so they carry the news.
 */
export function tellMist(scene: Scene, bearing: number, height: number, glow: number): void { scene.fogStart = ((bearing % 360) + 360) % 360 * RAD + 10 * Math.round(Math.max(0, glow) * 100); scene.fogEnd = height * RAD; }

/**
 * Mist that is thicker near the ground and glows around the sun. It replaces Babylon's even fog everywhere at once.
 * The glow fades with the fog colour, so it disappears underground, where the fog is almost black.
 */
export function installMist(): void {
  ShaderStore.IncludesShadersStore.fogFragment = `
#ifdef FOG
#ifdef PBR
vec3 mistRay=vPositionW-vEyePosition.xyz; float mistFar=length(mistRay); vec3 mistDir=mistRay/max(mistFar,.001);
float mistCold=step(${MOUNTAIN_EDGE.toFixed(1)},vPositionW.x); // On the mountain the mist lies on ground that is itself 45 m up.
float mistRise=mistRay.y*.045, mistLow=exp(-max(vEyePosition.y-45.*mistCold,-2.)*.045);
float mistDepth=mistFar*mix(mistLow*(abs(mistRise)>.001?(1.-exp(-mistRise))/mistRise:1.),1.,.5); // Mostly near the ground, with a little haze at every height.
float fog=exp(-pow(mistDepth*vFogInfos.w,1.35));
float mistGlow=floor(vFogInfos.y*.1), mistTurn=vFogInfos.y-mistGlow*10.; mistGlow*=.01;
float mistSun=max(dot(mistDir,vec3(sin(mistTurn)*cos(vFogInfos.z),sin(vFogInfos.z),cos(mistTurn)*cos(vFogInfos.z))),0.);
color.rgb=mix(vFogColor*(vec3(1.)+vec3(2.3,1.15,.42)*mistGlow*pow(mistSun,7.)*smoothstep(.03,.12,vFogColor.r)),color.rgb,clamp(fog,0.,1.));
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
  override getUniforms() { return { ubo: [{ name: 'groundWeather', size: 3, type: 'vec3' }], fragment: '#ifdef GROUND\nuniform vec3 groundWeather;\n#endif' }; }
  override bindForSubMesh(ubo: UniformBuffer): void {
    ubo.updateFloat3('groundWeather', outside.wet, outside.rain, WindPlugin.time % 1000);
    ubo.setTexture('groundMap', this.map); ubo.setTexture('groundColours', this.colours); ubo.setTexture('groundNormals', this.normals); }
  override getCustomCode(type: string) {
    if (type !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        uniform sampler2D groundMap; uniform highp sampler2DArray groundColours; uniform highp sampler2DArray groundNormals;
        float groundRough=.95;
        // Two overlapping copies at different sizes and angles hide the repeat that a single tiled picture would show.
        // Rings spreading where raindrops land in standing water.
        vec2 groundRings(vec2 p,float t){ vec2 sum=vec2(0.);
          for(int k=0;k<2;k++){ vec2 q=p*(2.6+float(k)*1.3)+float(k)*7.3, cell=floor(q); float h=fract(sin(dot(cell,vec2(41.3,289.1)))*43758.5), age=fract(t*1.1+h); vec2 d=fract(q)-vec2(.3+.4*h,.3+.4*fract(h*17.)); float r=length(d);
            sum+=d/max(r,.01)*sin((r-age*.34)*55.)*smoothstep(.09,0.,abs(r-age*.34))*(1.-age); } return sum; }
        void groundLayer(vec2 p,float layer,float tile,float far,out vec3 c,out vec3 n){
          vec2 a=p/tile,b=mat2(.8,.6,-.6,.8)*p/(tile*2.7);
          c=mix(texture(groundColours,vec3(a,layer)).rgb,texture(groundColours,vec3(b,layer)).rgb,.35+far*.35); c*=c;
          n=texture(groundNormals,vec3(a,layer)).xyz*2.-1.; n.y=-n.y; vec3 m=texture(groundNormals,vec3(b,layer)).xyz*2.-1.; n.xy+=m.xy*.5;
        }`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `{
        vec2 gp=vPositionW.xz; vec4 paint=texture(groundMap,gp/${GROUND_SIZE.toFixed(1)}+.5); float far=smoothstep(6.,45.,length(vPositionW-vEyePosition.xyz));
        vec3 c0,c1,c2,c3,c4,n0,n1,n2,n3,n4; groundLayer(gp,0.,2.6,far,c0,n0); groundLayer(gp,1.,2.9,far,c1,n1); c1*=vec3(.62,.58,.55); groundLayer(gp,2.,3.4,far,c2,n2); groundLayer(gp,3.,2.7,far,c3,n3); c3*=mix(vec3(1.),vec3(.40,.50,.34),smoothstep(1.5,7.,vPositionW.y)); /* Undergrowth on the wooded hills. */ groundLayer(gp,4.,2.4,far,c4,n4);
        float cobble=clamp((paint.r-.8)*5.,0.,1.), mud=paint.r*(1.-cobble), rest=1.-paint.r;
        vec4 w=vec4(mud,paint.g*rest,paint.b*rest*(1.-paint.g),(1.-paint.b)*rest*(1.-paint.g)); vec4 h=vec4(c0.g,c1.g*.6,c2.g*1.2,c3.g*1.1)*2.2+w; float hc=c4.g*3.2+cobble;
        float top=max(max(max(h.x*step(.01,w.x),h.y*step(.01,w.y)),max(h.z*step(.01,w.z),h.w*step(.01,w.w))),hc*step(.01,cobble))-.22;
        w=max(h-top,0.)*step(.01,w); float wc=max(hc-top,0.)*step(.01,cobble); float sum=w.x+w.y+w.z+w.w+wc+.0001; w/=sum; wc/=sum;
        surfaceAlbedo=c0*w.x+c1*w.y+c2*w.z+c3*w.w+c4*wc*1.25;
        vec3 gn=n0*w.x+n1*w.y+n2*w.z+n3*w.w+n4*wc*1.3;
        // paint.a: 0 dry, up to .5 burned black, above .5 standing water.
        float soot=clamp(paint.a*2.,0.,1.)*step(paint.a,.5), wet=clamp(paint.a*2.-1.,0.,1.); surfaceAlbedo*=1.-soot*.78;
        float rained=groundWeather.x; float pool=smoothstep(.35,.8,wet+(.12-dot(surfaceAlbedo,vec3(.4)))*1.5+rained*.34*paint.r); surfaceAlbedo*=(1.-.6*smoothstep(0.,.5,wet))*(1.-.38*rained); gn.xy*=1.-pool*.97; groundRough=mix(mix(mix(.94,.62,rained),.55,smoothstep(0.,.6,wet)),.05,pool);
        if(groundWeather.y>.02&&far<.6) gn.xy+=groundRings(gp,groundWeather.z)*.5*groundWeather.y*pool*(1.-far);
        normalW=normalize(normalW+vec3(gn.x,0.,gn.y)*(1.15-far*.45));
        }`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS: 'metallicRoughness=vec2(0.,groundRough);',
    };
  }
}

/**
 * Close detail for ground whose colours are painted in one large picture, as in Chapters Two, Five, Six, Seven and Eight. On its own such a
 * picture is a blur underfoot. This lays the grain of two scanned surfaces over it, turf (or snow) where the picture's fourth channel
 * is high and bare earth (or rock) where it is low, and keeps the painted colours. The grain fades with distance, where it would only shimmer.
 */
export class GrainPlugin extends MaterialPluginBase {
  constructor(material: PBRMaterial, private readonly map: BaseTexture, private readonly area: { minX: number; maxX: number; minZ: number; maxZ: number }, private readonly turf: { colour: BaseTexture; normal: BaseTexture }, private readonly earth: { colour: BaseTexture; normal: BaseTexture }, /** How strongly the first surface shows, from 0 to 1. Snow is nearly smooth. */ private readonly strength = 1) { super(material, 'Grain', 225, { GRAIN: false }); this._enable(true); }
  override getClassName(): string { return 'GrainPlugin'; }
  override prepareDefines(defines: Record<string, unknown>): void { defines.GRAIN = true; }
  override isReadyForSubMesh(): boolean { return [this.map, this.turf.colour, this.turf.normal, this.earth.colour, this.earth.normal].every((t) => t.isReady()); }
  override getSamplers(samplers: string[]): void { samplers.push('grainMap', 'turfColour', 'turfNormal', 'earthColour', 'earthNormal'); }
  override getUniforms() { return { ubo: [{ name: 'grainArea', size: 4, type: 'vec4' }, { name: 'turfStrength', size: 1, type: 'float' }], fragment: '#ifdef GRAIN\nuniform vec4 grainArea; uniform float turfStrength;\n#endif' }; }
  override bindForSubMesh(ubo: UniformBuffer): void {
    const { minX, maxX, minZ, maxZ } = this.area; ubo.updateFloat4('grainArea', minX, minZ, 1 / (maxX - minX), 1 / (maxZ - minZ)); ubo.updateFloat('turfStrength', this.strength);
    ubo.setTexture('grainMap', this.map); ubo.setTexture('turfColour', this.turf.colour); ubo.setTexture('turfNormal', this.turf.normal); ubo.setTexture('earthColour', this.earth.colour); ubo.setTexture('earthNormal', this.earth.normal);
  }
  override getCustomCode(type: string) {
    if (type !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `
        uniform sampler2D grainMap; uniform sampler2D turfColour; uniform sampler2D turfNormal; uniform sampler2D earthColour; uniform sampler2D earthNormal;
        // How much lighter or darker, and warmer or colder, this point is than the surface is on the whole.
        vec3 grainOf(sampler2D s,vec2 a,vec2 b,float far){ vec3 all=textureLod(s,vec2(.5),12.).rgb; vec3 c=mix(texture2D(s,a).rgb,texture2D(s,b).rgb,.35+far*.35); c/=max(all,vec3(.02)); c*=c; return mix(vec3(dot(c,vec3(.33))),c,.35); }`,
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `{
        vec2 at=vPositionW.xz; float turfy=texture2D(grainMap,(at-grainArea.xy)*grainArea.zw).a, away=smoothstep(8.,60.,length(vPositionW-vEyePosition.xyz));
        vec2 ta=at/3.2,tb=mat2(.8,.6,-.6,.8)*at/8.6,ea=at/2.6,eb=mat2(.8,.6,-.6,.8)*at/7.; vec3 t=mix(vec3(1.),grainOf(turfColour,ta,tb,away),turfStrength),e=grainOf(earthColour,ea,eb,away);
        turfy=clamp((turfy-.5)*2.6+.5+(dot(t,vec3(.33))-dot(e,vec3(.33)))*.5,0.,1.); // Where the two meet, whichever stands higher shows first.
        surfaceAlbedo*=mix(vec3(1.),clamp(mix(e,t,turfy),vec3(.25),vec3(2.4)),1.-away*.55);
        vec3 gn=mix(texture2D(earthNormal,ea).xyz,mix(vec3(.5,.5,1.),texture2D(turfNormal,ta).xyz,turfStrength),turfy)*2.-1.; normalW=normalize(normalW+vec3(gn.x,0.,-gn.y)*(1.-away*.6)); }`,
    };
  }
}

/** The weather as surfaces feel it. Atmosphere.ts keeps these up to date, and the plugins below read them. */
export const outside = { wet: 0, rain: 0, cover: 0, night: 0 };

/** Rain darkens a surface and makes it shine. Snow settles on whatever faces upwards. Nothing underground is touched. */
export class WeatherPlugin extends MaterialPluginBase {
  /** `snowy` is false for ground that is painted with its own snow. */
  constructor(material: PBRMaterial, private readonly snowy = true) { super(material, 'Weather', 230, { WEATHER: false }); this._enable(true); }
  override getClassName(): string { return 'WeatherPlugin'; }
  override prepareDefines(defines: Record<string, unknown>): void { defines.WEATHER = true; }
  override getUniforms() { return { ubo: [{ name: 'weatherOn', size: 2, type: 'vec2' }], fragment: '#ifdef WEATHER\nuniform vec2 weatherOn;\n#endif' }; }
  override bindForSubMesh(ubo: UniformBuffer): void { ubo.updateFloat2('weatherOn', outside.wet, this.snowy ? outside.cover : 0); }
  override getCustomCode(type: string) {
    if (type !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: 'float weatherWet=0.; float weatherSnow=0.;',
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `{ float open=step(-1.5,vPositionW.y); weatherWet=weatherOn.x*open*(.4+.6*clamp(normalW.y*1.4,0.,1.)); surfaceAlbedo*=1.-.42*weatherWet;
        weatherSnow=open*smoothstep(1.05-weatherOn.y,1.35-weatherOn.y,normalW.y+dot(surfaceAlbedo,vec3(.5)))*step(.01,weatherOn.y); surfaceAlbedo=mix(surfaceAlbedo,vec3(.60,.65,.74),weatherSnow*.92); }`,
      CUSTOM_FRAGMENT_UPDATE_METALLICROUGHNESS: 'metallicRoughness.g=mix(mix(metallicRoughness.g,.30,weatherWet*.8),.9,weatherSnow);',
    };
  }
}

/**
 * Moonlight along the edges of people who are some way off, so that nobody walks into a patrol they could not have seen.
 * It fades in with distance, because close up the ordinary light is enough.
 */
export class MoonEdgePlugin extends MaterialPluginBase {
  constructor(material: PBRMaterial) { super(material, 'MoonEdge', 240, { MOONEDGE: false }); this._enable(true); }
  override getClassName(): string { return 'MoonEdgePlugin'; }
  override prepareDefines(defines: Record<string, unknown>): void { defines.MOONEDGE = true; }
  override getUniforms() { return { ubo: [{ name: 'moonEdge', size: 1, type: 'float' }], fragment: '#ifdef MOONEDGE\nuniform float moonEdge;\n#endif' }; }
  override bindForSubMesh(ubo: UniformBuffer): void { ubo.updateFloat('moonEdge', outside.night); }
  override getCustomCode(type: string) {
    return type !== 'fragment' ? null : { CUSTOM_FRAGMENT_BEFORE_FINALCOLORCOMPOSITION: `{ float edge=pow(1.-clamp(dot(normalW,viewDirectionW),0.,1.),2.2)*(.6+.4*normalW.y), away=smoothstep(5.,12.,length(vPositionW-vEyePosition.xyz))*moonEdge;
      finalEmissive+=(surfaceAlbedo*vec3(.30,.36,.48)+vec3(.09,.125,.20)*edge*1.8)*away; }` };
  }
}

// The death films copy materials, and Babylon.js looks up by name whatever was plugged into the original.
RegisterClass('BABYLON.WeatherPlugin', WeatherPlugin); RegisterClass('BABYLON.MoonEdgePlugin', MoonEdgePlugin);

/**
 * The sky. At dawn and dusk it is mostly the photographed sunset, turned to follow the sun. At other hours it is painted:
 * a wash of colour, drifting clouds, stars and the moon. All of it sinks into the mist and a line of far hills.
 */
export function skyMaterial(scene: Scene): ShaderMaterial {
  Effect.ShadersStore.duskVertexShader = 'precision highp float;attribute vec3 position;uniform mat4 worldViewProjection;varying vec3 d;void main(){d=position;gl_Position=worldViewProjection*vec4(position,1.);}';
  Effect.ShadersStore.duskFragmentShader = `precision highp float;varying vec3 d;uniform sampler2D sky;uniform vec3 mist,sunAt,moonAt,zenith,horizon,cloudLit,cloudDark;uniform float cold,turn,photo,glow,cloud,night,time;
    float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
    float ridge(vec2 a,float s){return n1(a*3.+s)*.5+n1(a*7.+s)*.28+n1(a*19.+s)*.13+n1(a*47.+s)*.06;}
    float puffs(vec2 p){float v=0.,k=.5;for(int i=0;i<6;i++){v+=n1(p)*k;p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;k*=.5;}return v;}
    float grey(vec3 c){return dot(c,vec3(.3,.59,.11));}
    void main(){
      vec3 n=normalize(d); float up=asin(clamp(n.y,-1.,1.)), toSun=max(dot(n,sunAt),0.); vec2 flat2=normalize(n.xz+1e-5);
      vec3 warm=vec3(2.3,1.15,.42)*glow, haze=mist*(vec3(1.)+warm*pow(toSun,7.));

      // Painted: colour, stars, moon, then clouds in front of them.
      vec3 c=mix(horizon,zenith,pow(clamp(n.y*1.15,0.,1.),.72)); c+=horizon*warm*.5*pow(toSun,10.);
      vec2 plane=n.xz/(max(n.y,0.)+.16); float body=puffs(plane*.85+vec2(time*.006,time*.0035)), edge=mix(.68,.26,cloud), cover=smoothstep(edge,edge+.13,body);
      if(night>.01){
        vec2 g=vec2(atan(n.x,n.z)*95.,up*95./1.)*vec2(cos(up),1.); vec2 cell=floor(g); float pick=h1(cell); vec2 off=fract(g)-.5-(vec2(h1(cell+7.),h1(cell+13.))-.5)*.6;
        float star=step(.90,pick)*smoothstep(.15,.0,length(off))*(.35+4.*pow(fract(pick*77.),5.))*(.8+.2*sin(time*2.+pick*90.)); float band=puffs(plane*1.7)*smoothstep(.55,.0,abs(dot(n,normalize(vec3(.75,.25,.6)))));
        c+=night*(1.-.8*smoothstep(.4,.9,cloud))*(vec3(.75,.85,1.)*star+vec3(.020,.026,.048)*band)*smoothstep(.05,.3,up);
        float m=acos(clamp(dot(n,moonAt),-1.,1.)); vec2 face=vec2(dot(n,normalize(cross(moonAt,vec3(0.,1.,0.)))),n.y-moonAt.y)*60.; float spots=.72+.4*puffs(face*1.3+5.);
        c=mix(c,vec3(1.25,1.32,1.45)*spots,night*smoothstep(.034,.031,m)); c+=night*vec3(.16,.22,.36)*(exp(-m*9.)*.55+exp(-m*32.)*.9);
      }
      float inner=puffs(plane*1.9+vec2(time*.009,4.)); vec3 puff=mix(cloudLit,cloudDark,clamp((body-.42)*2.1+(inner-.5)*.9,0.,1.)); puff+=cloudLit*(warm*.55+.35*(1.-night))*pow(toSun,9.)*(1.-cover*.6)+night*vec3(.10,.13,.2)*pow(max(dot(n,moonAt),0.),24.);
      c=mix(c,puff,cover*.94);

      // Photographed.
      vec3 p=texture2D(sky,vec2(fract(atan(n.x,n.z)/6.2831853+turn),clamp(up/1.5707963,.004,.998))).rgb; p=pow(p,vec3(2.2)); float l=grey(p);
      p=mix(vec3(l),p,.82)*vec3(.86,.72,.74)*(.42+l*1.9); p=mix(p,grey(p)*vec3(1.35,.84,.52),pow(toSun,5.)*.92); p=mix(p,grey(p)*vec3(.62,.78,1.15),cold*.6);
      c=mix(c,p,photo);

      // The haze stands higher away from the sun, where the photograph shows a town.
      float city=(1.-smoothstep(.1,.75,dot(flat2,normalize(sunAt.xz+1e-4))))*step(.01,photo), thick=smoothstep(.55,1.,cloud);
      c=mix(haze,c,smoothstep(mix(.03,.23,city),mix(.24,.44,city)+thick*.3,up)); c+=vec3(1.5,.75,.28)*glow*(pow(toSun,60.)*.5+pow(toSun,700.)*5.)+vec3(1.,.95,.8)*(1.-night)*(1.-cover)*max(0.,.6-glow)*smoothstep(-.02,.1,sunAt.y)*(pow(toSun,1500.)*14.+pow(toSun,90.)*.35);
      c=mix(c,haze*vec3(.80,.79,.86),smoothstep(.006,-.006,up-(.07+.13*ridge(flat2,3.)))); c=mix(c,haze*vec3(.93,.93,.96),smoothstep(.006,-.006,up-(.02+.10*ridge(flat2,9.))));
      gl_FragColor=vec4(c,1.);}`;
  const m = new ShaderMaterial('dusk', scene, 'dusk', { attributes: ['position'], uniforms: ['worldViewProjection', 'mist', 'sunAt', 'moonAt', 'zenith', 'horizon', 'cloudLit', 'cloudDark', 'cold', 'turn', 'photo', 'glow', 'cloud', 'night', 'time'], samplers: ['sky'] });
  const t = new Texture(asset('sky/dusk.webp'), scene, true); t.wrapV = Texture.CLAMP_ADDRESSMODE; t.anisotropicFilteringLevel = 1; // More would draw a line where the picture's two ends meet.
  m.setTexture('sky', t); m.setColor3('mist', new Color3(0.5, 0.45, 0.4)); m.setFloat('cold', 0); m.backFaceCulling = false;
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
