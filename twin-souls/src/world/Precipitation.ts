/**
 * Rain and snow. One shape holds thousands of tiny cards, and the graphics card moves them all, so they cost the processor
 * nothing. The cards fill a box around the camera: one that falls out of the bottom comes back in at the top.
 *
 * A small picture of the roofs, seen from above, says how high the cover is at each place, so that rain stops at a roof.
 */
import { Color3, Constants, Effect, Mesh, RawTexture, ShaderMaterial, Texture, Vector3, VertexData, type Camera, type Scene } from '@babylonjs/core';
import { randomFrom } from './Noise';
import type { Air } from './Weather';

export interface Roof { x: number; z: number; /** Half the size along each side. */ w: number; d: number; turn: number; top: number }
const DROPS = 3200, MAP = 512, TALLEST = 64;

export class Precipitation {
  private readonly mesh: Mesh;
  private readonly look: ShaderMaterial;
  private cover: RawTexture;
  private readonly wind = new Vector3();
  /** How far everything has fallen and blown so far. */
  private readonly drift = new Vector3();
  private time = 0;

  constructor(scene: Scene, private readonly camera: Camera) {
    Effect.ShadersStore.fallingVertexShader = `precision highp float;attribute vec3 position;attribute vec2 uv;
      uniform mat4 viewProjection;uniform vec3 eye,wind,drift;uniform vec4 place;uniform vec2 amount;uniform float time,base;uniform sampler2D cover;varying vec2 v;varying float fade;
      void main(){
        float pick=fract(position.x*91.7+position.y*37.3+position.z*53.9), snow=step(amount.x,.001), much=max(amount.x,amount.y);
        vec3 box=mix(vec3(26.,15.,26.),vec3(20.,12.,20.),snow), fall=mix(vec3(0.,-15.,0.),vec3(0.,-1.15-.6*pick,0.),snow)+wind*mix(1.,.8,snow);
        vec3 at=position*box+drift-vec3(0.,.6*pick*time*snow,0.); at.xz+=snow*vec2(sin(time*(.7+pick)+pick*40.),cos(time*(.6+pick)+pick*70.))*.35;
        vec3 rel=mod(at-eye,box)-box*.5; vec3 p=eye+rel; float away=length(rel);
        vec2 m=(p.xz-place.xy)/place.zw; float roof=all(greaterThan(m,vec2(0.)))&&all(lessThan(m,vec2(1.)))?texture2D(cover,m).r*${TALLEST.toFixed(1)}+base:-999.;
        vec3 look=rel/max(away,.01), along=mix(normalize(fall),normalize(cross(look,vec3(1.,0.,.01))),snow), side=normalize(cross(along,look));
        float size=mix(.0055+away*.0006,.012+.016*fract(pick*7.),snow), high=mix(.30+.25*pick,size,snow);
        float show=step(pick,much)*step(roof,p.y);
        v=uv; fade=smoothstep(.6,2.2,away)*(1.-smoothstep(box.x*.36,box.x*.5,away))*min(1.,much*1.5);
        gl_Position=viewProjection*vec4(p+(side*(uv.x-.5)*size*2.+along*(uv.y-.5)*high*2.)*show,1.); if(show<.5)gl_Position=vec4(2.,2.,2.,1.);
      }`;
    Effect.ShadersStore.fallingFragmentShader = `precision highp float;varying vec2 v;varying float fade;uniform vec3 colour;uniform vec2 amount;
      void main(){ vec2 c=v*2.-1.; float rain=(1.-abs(c.x))*(1.-c.y*c.y)*.27, flake=smoothstep(1.,.25,length(c))*.9; gl_FragColor=vec4(colour,(amount.x>.001?rain:flake)*fade); }`;
    const m = this.look = new ShaderMaterial('falling', scene, 'falling', { attributes: ['position', 'uv'], uniforms: ['viewProjection', 'eye', 'wind', 'drift', 'place', 'amount', 'time', 'base', 'colour'], samplers: ['cover'], needAlphaBlending: true });
    m.backFaceCulling = false; m.disableDepthWrite = true; m.alphaMode = Constants.ALPHA_COMBINE;
    this.cover = this.picture(scene, new Uint8Array(MAP * MAP * 4)); this.setRoofs([], { minX: 0, minZ: 0, size: 1 }, 0);

    const r = randomFrom(19), positions: number[] = [], uvs: number[] = [], indices: number[] = [];
    for (let i = 0; i < DROPS; i++) { const p = [r(), r(), r()], o = i * 4; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { positions.push(...p); uvs.push(u, v); } indices.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const data = new VertexData(); data.positions = positions; data.uvs = uvs; data.indices = indices;
    this.mesh = new Mesh('falling', scene); data.applyToMesh(this.mesh); this.mesh.material = m; this.mesh.alwaysSelectAsActiveMesh = true; this.mesh.isPickable = false; this.mesh.setEnabled(false);
  }
  private picture(scene: Scene, data: Uint8Array): RawTexture { const t = RawTexture.CreateRGBATexture(data, MAP, MAP, scene, false, false, Texture.NEAREST_SAMPLINGMODE); t.wrapU = t.wrapV = Texture.CLAMP_ADDRESSMODE; return t; }

  /** Paints the roofs into the picture. `ground` is a height below all of them. */
  setRoofs(roofs: Roof[], area: { minX: number; minZ: number; size: number }, ground: number): void {
    const data = new Uint8Array(MAP * MAP * 4), cell = area.size / MAP;
    for (const r of roofs) {
      const reach = Math.hypot(r.w, r.d), c = Math.cos(r.turn), s = Math.sin(r.turn), from = (v: number, min: number) => Math.max(0, Math.floor((v - reach - min) / cell)), to = (v: number, min: number) => Math.min(MAP - 1, Math.ceil((v + reach - min) / cell));
      for (let j = from(r.z, area.minZ); j <= to(r.z, area.minZ); j++) for (let i = from(r.x, area.minX); i <= to(r.x, area.minX); i++) {
        const dx = area.minX + (i + 0.5) * cell - r.x, dz = area.minZ + (j + 0.5) * cell - r.z;
        if (Math.abs(dx * c - dz * s) <= r.w && Math.abs(dx * s + dz * c) <= r.d) { const k = (j * MAP + i) * 4; data[k] = Math.max(data[k], Math.min(255, Math.ceil((r.top - ground) / TALLEST * 255))); }
      }
    }
    this.cover.update(data); this.look.setTexture('cover', this.cover); this.look.setVector4('place', { x: area.minX, y: area.minZ, z: area.size, w: area.size } as never); this.look.setFloat('base', ground);
  }

  update(dt: number, air: Air, light: Color3, outdoors: boolean): void {
    const on = outdoors && Math.max(air.rain, air.snow) > 0.02; this.mesh.setEnabled(on); if (!on) return;
    this.time = (this.time + dt) % 3600; const m = this.look, eye = this.camera.globalPosition, rain = air.rain > air.snow;
    this.wind.set(1.3 + air.wind * 1.4, 0, 0.7 + air.wind * 0.8);
    const box = rain ? [26, 15, 26] : [20, 12, 20], k = rain ? 1 : 0.8; // The same sizes as in the program above.
    this.drift.set((this.drift.x + this.wind.x * k * dt) % box[0], (this.drift.y - (rain ? 15 : 1.15) * dt) % box[1], (this.drift.z + this.wind.z * k * dt) % box[2]);
    m.setFloat('time', this.time); m.setVector3('drift', this.drift); m.setVector3('eye', eye); m.setVector3('wind', this.wind); m.setVector2('amount', { x: rain ? air.rain : 0, y: rain ? 0 : air.snow } as never); m.setColor3('colour', light);
  }
}
