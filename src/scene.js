import * as T from "three";
import { panelTexture, wordmarkTexture, xHalves } from "./art.js";
import { galleryMotion } from "./progress.js";
import { projects, services } from "./projects.js";

const quadVertex = `
varying vec2 screen;
void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const meshVertex = `
varying vec2 surface;
varying vec3 normalView;
varying vec3 eye;
void main(){
  surface=uv;
  vec4 point=modelViewMatrix*vec4(position,1.);
  eye=-point.xyz;
  normalView=normalMatrix*normal;
  gl_Position=projectionMatrix*point;
}
`;
const noiseSize = 128;
const noise = `
uniform sampler2D noiseMap;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float cloud(vec2 p){
  vec2 f=fract(p);
  return texture2D(noiseMap,(floor(p)+.5+f*f*(3.-2.*f))/${noiseSize.toFixed(1)}).r;
}
`;
const wallShader = `
varying vec2 surface;
uniform sampler2D words,logo,workA,workB;
uniform vec3 cursor;
uniform vec3 accentA,accentB;
uniform float time,proof,page,demand,service,hero,narrow;
${noise}
void main(){
  vec2 uv=surface;
  vec2 grid=uv*vec2(135.,76.);
  vec2 f=abs(fract(grid+.5)-.5);
  float fine=1.-smoothstep(.016,.10-.045*hero,min(f.x,f.y));
  vec2 major=abs(fract(grid/7.+.5)-.5);
  float crosses=(1.-smoothstep(.005,.02,min(major.x,major.y)))*(1.-smoothstep(.023,.095,max(major.x,major.y)));
  vec2 tiles=uv*vec2(14.,9.);
  vec2 tile=fract(tiles);
  vec2 boundaries=min(tile,1.-tile);
  float seam=smoothstep(.012,.055,min(boundaries.x,boundaries.y));
  float grain=hash(floor(gl_FragCoord.xy))-.5;
  float flow=cloud(uv*vec2(5.,3.)+vec2(time*.13,-time*.09));
  float stain=flow*cloud(uv*vec2(28.,18.)-time*.05);
  float variation=.27+.65*hash(floor(tiles))+.17*sin(tile.x*7.);
  float cycle=time*.57;
  float mode=mod(floor(cycle),3.);
  float next=mod(mode+1.,3.);
  float swap=smoothstep(.74,.98,fract(cycle));
  vec3 weights=mix(vec3(1.)-step(vec3(.1),abs(mode-vec3(0,1,2))),
                   vec3(1.)-step(vec3(.1),abs(next-vec3(0,1,2))),swap);
  float waves=smoothstep(.42,.58,fract(flow*4.+uv.y+time*.18));
  vec3 atmosphere=weights.x*vec3(.025,.25,.43)*flow
    +weights.y*vec3(.42)*waves
    +weights.z*(vec3(.015,.28,.22)*flow+vec3(.34,.11,.018)*smoothstep(.72,.91,stain));
  float band=smoothstep(.10,.30,demand)*(1.-smoothstep(.90,1.,demand));
  float shutter=smoothstep(.2,.55,hash(floor(tiles)+floor(cycle+tile.y*.21)));
  vec2 fragment=fract(uv*vec2(2.6,9.)+vec2(time*.035+floor(uv.y*9.)*.37,0.));
  float imprint=texture2D(logo,fragment).a*.074*(1.-band);
  vec3 wall=(vec3(.008,.012,.021)+(atmosphere*.48+imprint)*shutter)*variation;
  wall*=1.-band*.48;
  vec3 accent=mix(accentA,accentB,smoothstep(uv.x-.12,uv.x+.12,page));
  vec3 glow=accent*(.025+.16*stain);
  if(proof>.005 && service<.5){
    vec2 artUv=mix(uv,(floor(tiles)+.5)/vec2(14.,9.),.74);
    vec3 art=mix(texture2D(workA,artUv).rgb,texture2D(workB,artUv).rgb,
                 smoothstep(uv.x-.1,uv.x+.1,page));
    wall=mix(wall,art*.22+glow*.45,proof*.72);
  }
  vec2 field=uv*mix(vec2(6.,11.),vec2(1.7,3.3),service)+vec2(demand*.8,0.);
  field.x+=floor(field.y)*.23;
  float workBand=texture2D(words,fract(field)).a;
  wall+=workBand*vec3(.13,.15,.17)*band*shutter;
  wall+=cursor.z*exp(-dot(uv-cursor.xy,uv-cursor.xy)*28.)*vec3(.016,.037,.045)*(1.-seam);
  wall=mix(wall,vec3(.006,.007,.009)+glow*.32,service);
  wall+=workBand*vec3(.58,.61,.64)*service*demand;
  seam=mix(seam,1.,narrow*.42);
  vec3 ink=wall*seam+vec3((fine*.050+crosses*.105)*(1.-hero*.36-narrow*.12)+grain*.012);
  gl_FragColor=vec4(max(ink,0.),1.);
}
`;
const glassShader = `
varying vec2 surface;
varying vec3 normalView,eye;
uniform sampler2D behind;
uniform vec2 resolution;
uniform float time,opacity,proof,hero,narrow;
${noise}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  vec3 n=normalize(normalView);
  vec3 v=normalize(eye);
  float drift=cloud(surface*5.+time*.13);
  float fog=cloud(surface*vec2(13.,11.)+drift*2.);
  float frost=smoothstep(.31,.68,fog);
  float speck=hash(floor(gl_FragCoord.xy));
  vec2 bend=n.xy*(.074-.036*abs(n.z))+vec2(fog-.5,drift-.5)*frost*.051;
  vec3 light=vec3(texture2D(behind,uv+bend*1.23).r,texture2D(behind,uv+bend).g,texture2D(behind,uv+bend*.74).b);
  vec3 scatter=texture2D(behind,uv+bend+vec2(speck-.5,hash(gl_FragCoord.yx)-.5)*frost*.025).rgb;
  float rim=pow(1.-abs(dot(n,v)),2.);
  float highlight=pow(max(0.,dot(n,normalize(vec3(.36,.48,1.)))),23.);
  vec3 tint=mix(vec3(.012,.066,.065),vec3(.037,.030,.066),proof);
  tint=mix(tint,vec3(.006,.012,.016),hero)*(1.-narrow*.26);
  vec3 color=mix(light,scatter,.38*frost)*1.12+tint*(frost+.45);
  vec3 reflected=reflect(-v,n);
  float edgeLight=smoothstep(.33,.94,abs(reflected.x)) * rim;
  float green=drift;
  color+=rim*vec3(.16,.24,.34)*(1.-hero*narrow*.22)+highlight*.031+speck*.017;
  vec3 edgeTint=mix(vec3(.16,.046,.48),vec3(.05,.34,.23),green);
  float lights=mix(fog,drift,smoothstep(-.4,.4,reflected.y));
  color+=edgeLight*edgeTint*.57;
  color+=rim*smoothstep(.32,.74,lights)*vec3(.29,.30,.31);
  color+=mix(vec3(.005,.049,.032),vec3(.012,.023,.073),hero)*green*frost;
  gl_FragColor=vec4(color,opacity);
}
`;
const reelVertex = `
varying vec2 surface;
varying vec3 normalView,eye;
varying float full;
uniform float travel,unroll,peel,aspect;
void main(){
  vec2 local=uv-.5;
  float x=local.x+travel*1.26;
  float angle=x*2.1+(1.-unroll)*3.2;
  float wave=unroll*(1.-peel)*2.65;
  vec3 pos=vec3(x*8.2-.55,local.y*4.6-.02,sin(angle)*wave);
  vec4 mv=modelViewMatrix*vec4(pos,1.);
  vec4 clip=projectionMatrix*mv;
  full=smoothstep(0.,1.,peel*1.45-uv.x*.45);
  vec2 crop=aspect>1.7778 ? vec2(1.,1.7778/aspect) : vec2(aspect/1.7778,1.);
  surface=mix(uv,.5+local*crop,full);
  normalView=normalMatrix*normalize(vec3(-cos(angle)*wave*.26,0.,1.));
  eye=-mv.xyz;
  gl_Position=mix(clip,vec4(local*2.,0.,1.),full);
}
`;
const panelShader = `
varying vec2 surface;
varying vec3 normalView,eye;
uniform sampler2D artwork;
uniform float opacity,velocity,dim,accentPulse;
uniform vec3 accentColor;
#ifdef REEL
varying float full;
#endif
void main(){
  vec3 n=normalize(normalView),v=normalize(eye);
  float facing=abs(dot(v,n));
  vec2 p=surface-.5;
  vec2 parallax=(v-n*dot(v,n)).xy*.055;
  vec2 uv=.5+p*.93-parallax+vec2(velocity*.012,0.);
  vec2 warp=p*dot(p,p)*.034;
  vec3 color=vec3(texture2D(artwork,uv-warp*1.2).r,texture2D(artwork,uv-warp).g,texture2D(artwork,uv-warp*.7).b);
  vec2 rim=max(abs(p)-vec2(.486,.478),0.);
  float mask=1.-smoothstep(.012,.020,length(rim));
  float edge=1.-smoothstep(.30,.54,max(abs(p.x-parallax.x),abs(p.y)));
  color*=mix(.59,1.,edge)*dim;
  color+=pow(1.-facing,2.)*.08;
  color+=accentColor*accentPulse*smoothstep(.455,.495,max(abs(p.x),abs(p.y)))*.8;
  #ifdef REEL
  color=mix(color,texture2D(artwork,surface).rgb*dim,full);
  mask=mix(mask,1.,full);
  #endif
  gl_FragColor=vec4(pow(max(color,0.),vec3(.81)),opacity*mask);
}
`;
const compositeShader = `
varying vec2 screen;
uniform sampler2D scene,serviceBuffer;
uniform float paper,dive,aspect;
uniform vec3 wake;
uniform vec2 wakeAxis;
void main(){
  if(wake.z<.001){
    if(dive>=.999){
      gl_FragColor=texture2D(serviceBuffer,screen);
      return;
    }
    if(paper<.001 && dive<.001){
      gl_FragColor=texture2D(scene,screen);
      return;
    }
  }
  vec2 distanceToWake=(screen-wake.xy)*vec2(aspect,1.);
  float along=dot(distanceToWake,wakeAxis);
  float impulse=wake.z*exp(-max(0.,dot(distanceToWake,distanceToWake)-along*along*.68)*39.);
  vec2 uv=clamp(screen-distanceToWake*impulse*.045,0.,1.);
  vec2 q=abs(fract((uv-.5)*vec2(7.75,4.85)+.5)-.5);
  float marks=(1.-smoothstep(.001,.007,min(q.x,q.y)))*(1.-smoothstep(.02,.033,max(q.x,q.y)));
  float edge=smoothstep(.28,.72,length((uv-.5)*vec2(1.03,1.3)));
  vec3 white=vec3(1.)-vec3(.086,.035,.029)*edge-vec3(.12,.16,.17)*marks;
  float cut=uv.y*.77+uv.x*.23;
  float reveal=smoothstep(cut-.070,cut+.070,paper*1.16-.08);
  vec3 before=mix(texture2D(scene,uv).rgb,white,reveal);
  vec3 lit=mix(before,texture2D(serviceBuffer,uv).rgb,dive);
  gl_FragColor=vec4(lit+vec3(.018,.035,.047)*impulse,1.);
}
`;
const bladeShader = `
varying vec2 surface;
uniform sampler2D services;
uniform vec2 resolution;
uniform float cover,opacity,time;
${noise}
void main(){
  float frost=cloud(surface*vec2(8.,19.)+time*.5);
  vec3 light=vec3(.033,.061,.083)+frost*vec3(.12,.17,.21);
  light=mix(light,texture2D(services,gl_FragCoord.xy/resolution).rgb,cover);
  gl_FragColor=vec4(light,opacity);
}
`;

const ease = (n, a, b) => T.MathUtils.smoothstep(n, a, b);
const lerp = T.MathUtils.lerp;
const uniforms = (values) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, { value }]),
  );

function bentSurface(width, height, radius, segments = 48) {
  const geometry = new T.PlaneGeometry(width, height, segments, 1);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const theta = p.getX(i) / radius;
    p.setX(i, Math.sin(theta) * radius);
    p.setZ(i, (Math.cos(theta) - 1) * radius);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function halfGeometry(points) {
  const depth = 1.04;
  const geometry = new T.ExtrudeGeometry(
    new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))),
    {
      depth,
      bevelEnabled: true,
      bevelSize: 0.068,
      bevelThickness: 0.078,
      bevelSegments: 3,
    },
  );
  geometry.translate(0, 0, -depth / 2);
  const p = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, 0.5 + p.getX(i) / 4.8, 0.5 + p.getY(i) / 4.1);
  return geometry;
}

function createNoiseMap() {
  const values = new Uint8Array(noiseSize * noiseSize);
  let seed = 17;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    values[i] = seed >>> 24;
  }
  const texture = new T.DataTexture(values, noiseSize, noiseSize, T.RedFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function mountScene(element) {
  const renderer = new T.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.autoClear = false;
  element.append(renderer.domElement);
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const serviceTarget = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const camera = new T.PerspectiveCamera(45, 1, 0.1, 100);
  const serviceCamera = new T.PerspectiveCamera(45, 1, 0.1, 100);
  const ortho = new T.OrthographicCamera(-7, 7, 4, -4, 0.1, 100);
  const quadCamera = new T.Camera();
  const openingScene = new T.Scene();
  let openingTarget;
  let openingMotion;
  let openingTimer = 0;
  const stage = new T.Scene(),
    glassScene = new T.Scene(),
    proofScene = new T.Scene(),
    serviceScene = new T.Scene();
  const shapes = new Set();
  const materials = new Set();
  const noiseMap = createNoiseMap();
  const textures = new Set([noiseMap]);
  const mesh = (scene, geometry, material) => {
    shapes.add(geometry);
    materials.add(material);
    const result = new T.Mesh(geometry, material);
    scene.add(result);
    return result;
  };
  const shader = (fragment, values, vertex = meshVertex, options = {}) =>
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: uniforms(values),
      ...options,
    });
  const quad = (scene, fragment, values) =>
    mesh(
      scene,
      new T.PlaneGeometry(2, 2),
      shader(fragment, values, quadVertex, {
        depthTest: false,
        depthWrite: false,
      }),
    );
  const cover = quad(glassScene, compositeShader, {
    scene: target.texture,
    serviceBuffer: serviceTarget.texture,
    paper: 0,
    dive: 0,
    aspect: 1,
    wake: new T.Vector3(0.5, 0.5, 0),
    wakeAxis: new T.Vector2(),
  });
  cover.frustumCulled = false;
  const opening = quad(
    openingScene,
    `
    varying vec2 screen;
    uniform sampler2D picture;
    uniform float amount, aspect;
    void main() {
      vec2 center = screen - .5;
      float distance = length(center * vec2(aspect, 1.));
      float offset = (distance - amount * 1.35) * 11.;
      float ring = exp(-offset * offset);
      vec2 uv = .5 + center * (1. - (1. - amount) * .36)
        - center * ring * (1. - amount) * .23;
      vec3 color = texture2D(picture, uv).rgb;
      gl_FragColor = vec4(color * (1. + ring * (1. - amount) * .55), 1.);
    }
  `,
    { picture: null, amount: 1, aspect: 1 },
  );
  function trackTexture(texture) {
    textures.add(texture);
    return texture;
  }
  const word = trackTexture(wordmarkTexture());
  const workItems = [...projects, ...services];
  const accents = workItems.map(
    ({ artwork }) => new T.Color(artwork.palette[1]),
  );
  function prepareArtwork(panel, item) {
    const uniform = panel.material.uniforms.artwork;
    if (uniform.value) return;
    uniform.value = trackTexture(panelTexture(item));
  }

  const wallGeo = bentSurface(29, 30, -10);
  const wall = (scene, words) =>
    mesh(
      scene,
      wallGeo,
      shader(wallShader, {
        noiseMap,
        accentA: accents[0],
        accentB: accents[0],
        words,
        logo: word,
        workA: word,
        workB: word,
        cursor: cover.material.uniforms.wake.value,
        time: 0,
        proof: 0,
        page: 0,
        demand: 0,
        service: 0,
        hero: 0,
        narrow: 0,
      }),
    );
  const backWall = wall(stage, trackTexture(wordmarkTexture("WORKS")));
  backWall.position.z = -8;
  let serviceWall;
  const title = mesh(
    stage,
    new T.PlaneGeometry(22, 4.8),
    new T.MeshBasicMaterial({
      map: word,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      color: 0xffffff,
    }),
  );
  title.position.set(0, 0.95, -6.4);

  title.renderOrder = 2;
  const mark = new T.Group();
  glassScene.add(mark);
  const res = new T.Vector2();
  const glass = shader(
    glassShader,
    {
      behind: target.texture,
      noiseMap,
      resolution: res,
      time: 0,
      opacity: 1,
      proof: 0,
      hero: 0,
      narrow: 0,
    },
    meshVertex,
    { transparent: true, depthWrite: false },
  );
  const upper = mesh(mark, halfGeometry(xHalves[0]), glass),
    lower = mesh(mark, halfGeometry(xHalves[1]), glass);
  const outlines = new T.Group();
  const linesMaterial = new T.LineBasicMaterial({
    color: 0xe0f8fe,
    transparent: true,
    opacity: 0,
  });
  materials.add(linesMaterial);
  const edges = [upper, lower].map((half) => {
    const geometry = new T.EdgesGeometry(half.geometry, 22);
    shapes.add(geometry);
    const lines = new T.LineSegments(geometry, linesMaterial);
    outlines.add(lines);
    return lines;
  });
  const blade = mesh(
    glassScene,
    new T.PlaneGeometry(1, 8),
    shader(
      bladeShader,
      {
        services: serviceTarget.texture,
        noiseMap,
        resolution: res,
        cover: 0,
        opacity: 0,
        time: 0,
      },
      meshVertex,
      { transparent: true, side: T.DoubleSide, depthWrite: false },
    ),
  );
  glassScene.add(outlines);

  const panelOptions = { transparent: true, depthWrite: false };
  let artwork;
  let reels;
  let renderProof = false;
  function createProofPanels() {
    const geometry = bentSurface(7.6, 4.275, 21);
    return projects.map((_, index) =>
      mesh(
        proofScene,
        geometry,
        shader(
          panelShader,
          {
            artwork: null,
            opacity: 1,
            velocity: 0,
            dim: 1,
            accentPulse: 0,
            accentColor: accents[index],
          },
          meshVertex,
          panelOptions,
        ),
      ),
    );
  }
  function createServiceReels() {
    serviceWall = wall(serviceScene, trackTexture(wordmarkTexture("SERVICES")));
    serviceWall.position.z = -9;
    serviceWall.material.uniforms.narrow.value =
      backWall.material.uniforms.narrow.value;
    const geometry = new T.PlaneGeometry(1, 1, 40, 1);
    return services.map((_, index) => {
      const panel = mesh(
        serviceScene,
        geometry,
        shader(
          panelShader,
          {
            artwork: null,
            opacity: 1,
            velocity: 0,
            dim: 0.68,
            accentPulse: 0,
            accentColor: new T.Color(),
            travel: 0,
            unroll: 0,
            peel: 0,
            aspect: 1,
          },
          reelVertex,
          { ...panelOptions, defines: { REEL: 1 }, depthTest: false },
        ),
      );
      panel.frustumCulled = false;
      if (index === services.length - 1) panel.renderOrder = 2;
      return panel;
    });
  }

  const ray = new T.Raycaster();
  const pickPoint = new T.Vector2();
  const pointer = new T.Vector2();
  const pointerWake = new T.Vector2();
  const tilt = new T.Euler();
  const spin = new T.Quaternion();
  const level = new T.Quaternion();
  const yawAxis = new T.Vector3(0, 1, 0);
  const wake = cover.material.uniforms.wake.value;
  const wakeAxis = cover.material.uniforms.wakeAxis.value;
  let drag = 0;
  let dragTarget = 0;
  let pointerInside = false;
  let wordmarkOpacity = 1;
  let lastScroll = scrollY;
  let scrollVelocity = 0;
  const seam = new T.Vector3(2.38, -2.04, 0).normalize();
  const splitDirection = new T.Vector3(-seam.y, seam.x, 0);
  const projection = new T.Matrix4();
  const initial = {
    hero: 1,
    demand: 0,
    turn: 0,
    work: 0,
    workIn: 0,
    workOut: 0,
    paper: 0,
    method: 0,
    dive: 0,
    service: 0,
    cognexa: 0,
  };
  const state = { ...initial };
  let destination = initial;
  let width = 0;
  let height = 0;
  let aspect = 1;
  let frame = 0;
  let prev = 0;
  let prevTick = 0;
  let renderScale = 0.75;
  let framePressure = 0;
  let visible = false,
    lost = false;
  let seeded = false;
  let painted = false;
  function resize() {
    const { clientWidth, clientHeight } = element;
    if (!clientWidth || !clientHeight) return;
    const pixelRatio =
      Math.min(devicePixelRatio, clientWidth <= 768 ? 1.25 : 1.5) * renderScale;
    if (
      width === clientWidth &&
      height === clientHeight &&
      renderer.getPixelRatio() === pixelRatio
    )
      return;
    width = clientWidth;
    height = clientHeight;
    aspect = width / height;
    const narrow = 1 - ease(aspect, 0.55, 1.2);
    backWall.material.uniforms.narrow.value = narrow;
    if (serviceWall) serviceWall.material.uniforms.narrow.value = narrow;
    glass.uniforms.narrow.value = narrow;
    cover.material.uniforms.aspect.value = aspect;
    renderer.setDrawingBufferSize(width, height, pixelRatio);
    renderer.getDrawingBufferSize(res);
    const backdropScale = width <= 768 ? 0.8 : 1;
    target.setSize(
      Math.max(1, Math.round(res.x * backdropScale)),
      Math.max(1, Math.round(res.y * backdropScale)),
    );
    openingTarget?.setSize(res.x, res.y);
    serviceTarget.setSize(Math.max(1, res.x >> 1), Math.max(1, res.y >> 1));
    camera.aspect = serviceCamera.aspect = aspect;
    serviceCamera.fov = 37 + 16 / aspect;
    serviceCamera.position.z = 10;
    serviceCamera.updateProjectionMatrix();
    ortho.left = -4.6 * aspect;
    ortho.right = 4.6 * aspect;
    ortho.top = 4.6;
    ortho.bottom = -4.6;
    ortho.updateProjectionMatrix();
  }
  function move(event) {
    if (event.pointerType !== "mouse") return;
    const x = event.clientX / innerWidth - 0.5;
    const y = 0.5 - event.clientY / innerHeight;
    if (pointerInside) {
      const proximity = 1 - ease(Math.hypot(x, y), 0.1, 0.43);
      const sensitivity = proximity * (destination.turn ? 0.035 : 0.16);
      tilt.x -= (y - pointer.y) * sensitivity;
      tilt.y += (x - pointer.x) * sensitivity;
    }
    pointer.set(x, y);
    if (!pointerInside) pointerWake.copy(pointer);
    pointerInside = true;
  }
  function leave(event) {
    if (event.relatedTarget) return;
    pointerInside = false;
    pointer.set(0, 0);
  }
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || lost) return;
    const elapsed = prev ? now - prev : 16;
    if (prevTick) {
      // Sample display callbacks even when an idle update is skipped.
      const interval = now - prevTick;
      const slow = interval > 30;
      framePressure = lerp(
        framePressure,
        slow ? 1 : interval < 20 ? -1 : 0,
        slow ? 0.22 : 0.04,
      );
      const nextScale =
        framePressure > 0.6
          ? Math.max(0.5, renderScale - 0.25)
          : framePressure < -0.8
            ? Math.min(1, renderScale + 0.25)
            : renderScale;
      if (nextScale !== renderScale) {
        renderScale = nextScale;
        framePressure = 0;
        resize();
      }
    }
    prevTick = now;
    const y = scrollY;
    const resting = destination.hero && !pointerInside && y === lastScroll;
    if (prev && renderScale === 0.5 && resting && elapsed < 32) {
      request();
      return;
    }
    const dt = Math.min(0.05, elapsed / 1000);
    prev = now;
    const scrollDelta = (y - lastScroll) / Math.max(1, dt * 60);
    scrollVelocity = lerp(
      scrollVelocity,
      T.MathUtils.clamp(scrollDelta, -30, 30),
      1 - Math.exp(-dt * 8),
    );
    lastScroll = y;
    tilt.x *= Math.exp(-dt * 2);
    tilt.y *= Math.exp(-dt * 2);
    const wakeStrength = pointerInside
      ? Math.min(1, pointerWake.distanceTo(pointer) * 5)
      : 0;
    if (wakeStrength > 0.01)
      wakeAxis
        .set((pointer.x - pointerWake.x) * aspect, pointer.y - pointerWake.y)
        .normalize();
    drag = lerp(drag, dragTarget, 1 - Math.exp(-dt * 14));
    if (pointerInside) pointerWake.lerp(pointer, 1 - Math.exp(-dt * 6));
    wake.set(
      pointerWake.x + 0.5,
      pointerWake.y + 0.5,
      lerp(wake.z, wakeStrength, 1 - Math.exp(-dt * 9)),
    );
    const previousWork = galleryMotion(state.work);
    for (const key of Object.keys(state))
      state[key] = lerp(
        state[key],
        destination[key],
        1 - Math.exp(-dt * (key === "work" ? 9 : key === "hero" ? 5 : 7)),
      );
    const {
      hero,
      demand,
      turn,
      workIn,
      workOut,
      paper,
      method,
      dive,
      service,
      cognexa,
    } = state;
    const work = galleryMotion(state.work);
    const time = now * 0.001;
    const entrance = openingMotion
      ? T.MathUtils.clamp(
          (now - openingMotion.start) / openingMotion.duration,
          0,
          1,
        )
      : 0;
    const introZoom = openingTarget ? hero * (1 - entrance) ** 3 : 0;
    const portrait = aspect < 1;
    const wide = ease(width, 1024, 1280);
    const open = ease(dive, 0.08, 0.6);
    const coverage = ease(dive, 0.56, 0.91);
    const serviceVisible = ease(dive, 0.87, 0.997);
    const renderServices = dive > 0.02;
    const velocity = Math.max(
      -1,
      Math.min(1, (work - previousWork) / Math.max(0.016, dt)),
    );

    camera.position.set(
      lerp(camera.position.x, pointer.x * 0.65, dt * 3),
      lerp(camera.position.y, pointer.y * 0.42, dt * 3),
      10 - hero * 0.5,
    );
    camera.lookAt(0, 0, 0);
    camera.fov = 35 + 18 / aspect - hero * 4;
    camera.updateProjectionMatrix();
    if (workOut > 0.001) {
      for (let i = 0; i < 16; i++)
        projection.elements[i] = lerp(
          camera.projectionMatrix.elements[i],
          ortho.projectionMatrix.elements[i],
          workOut,
        );
      camera.projectionMatrix.copy(projection);
      camera.projectionMatrixInverse.copy(projection).invert();
    }
    wordmarkOpacity = lerp(
      wordmarkOpacity,
      destination.hero,
      1 - Math.exp(-dt * 11),
    );
    title.material.opacity = wordmarkOpacity;
    const shortLandscape = !portrait && width <= 900 && height <= 480;
    const portraitWordmark = lerp(0.34, 0.38, ease(width, 400, 820));
    title.scale.set(
      portrait
        ? portraitWordmark
        : shortLandscape
          ? 0.32
          : 0.62 + introZoom * lerp(0.1, 0.3, wide),
      portrait || shortLandscape
        ? 0.36
        : 0.64 + introZoom * lerp(0.06, 0.25, wide),
      1,
    );
    title.position.set(
      0.35 * demand + (shortLandscape ? 3.6 : 0),
      portrait ? lerp(2.35, 1.35, ease(height, 568, 667)) : 0.78,
      -6.4,
    );
    const index = Math.min(projects.length - 1, Math.floor(work));
    const proofStrength = workIn * (1 - workOut);
    renderProof = proofStrength > 0.01;
    if (renderProof) artwork ??= createProofPanels();
    if (renderServices) reels ??= createServiceReels();
    const wallUniforms = backWall.material.uniforms;
    wallUniforms.workA.value =
      artwork?.[index].material.uniforms.artwork.value ?? word;
    wallUniforms.workB.value =
      artwork?.[index + 1]?.material.uniforms.artwork.value ??
      wallUniforms.workA.value;
    for (const [room, serviceMode] of [
      [backWall, 0],
      [renderServices ? serviceWall : null, 1],
    ]) {
      if (!room) continue;
      const u = room.material.uniforms;
      u.time.value = time;
      u.proof.value = serviceMode ? 1 : proofStrength;
      u.service.value = serviceMode;
      u.hero.value = serviceMode ? 0 : hero;
      u.demand.value = serviceMode ? 1 - serviceVisible : demand;
      u.page.value = work - index;
      u.accentA.value = serviceMode
        ? accents[projects.length + Math.round(service)]
        : accents[index];
      u.accentB.value = serviceMode
        ? u.accentA.value
        : accents[Math.min(projects.length - 1, index + 1)];
    }

    spin.setFromEuler(tilt);
    mark.quaternion.premultiply(spin);
    spin.setFromAxisAngle(yawAxis, -dt * turn * (0.5 + scrollVelocity * 0.06));
    mark.quaternion.premultiply(spin);
    const returnRate = lerp(2, lerp(0.08, 0.02, workIn), turn);
    mark.quaternion.slerp(level, 1 - Math.exp(-dt * returnRate));
    mark.position.set(0, portrait ? -0.12 : -0.16, 0);
    const size =
      (portrait ? lerp(1.1, 1.17, ease(width, 390, 820)) : 1.1) +
      introZoom * 0.4;
    mark.scale.setScalar(size);
    upper.position.copy(splitDirection).multiplyScalar(open * 1.55);
    lower.position.copy(upper.position).multiplyScalar(-1);
    glass.uniforms.time.value = time;
    glass.uniforms.proof.value = proofStrength;
    glass.uniforms.hero.value = hero;
    glass.uniforms.opacity.value = (1 - paper) * (0.96 - 0.14 * workIn);
    mark.visible = glass.uniforms.opacity.value > 0.012;
    outlines.rotation.set(
      -method * 0.19,
      method * 0.38 + dive * 0.36,
      -dive * 0.22,
    );
    outlines.quaternion.slerp(mark.quaternion, 1 - ease(paper, 0.1, 0.9));
    outlines.scale.copy(mark.scale);
    edges[0].position.copy(upper.position);
    edges[1].position.copy(lower.position);
    linesMaterial.opacity =
      paper * (1 - serviceVisible) * (0.12 + method * 0.52);
    outlines.visible = linesMaterial.opacity > 0.003;
    blade.visible = open > 0.003 && serviceVisible < 0.99;
    blade.rotation.copy(outlines.rotation);
    blade.rotateZ(Math.atan2(-seam.x, seam.y));
    blade.rotateY(((1 - open) * Math.PI) / 2);
    blade.scale.set(0.018 + coverage * 19, 1 + coverage * 4, 1);
    blade.material.uniforms.opacity.value = open * (1 - serviceVisible);
    blade.material.uniforms.cover.value = ease(open, 0.28, 0.87);
    blade.material.uniforms.time.value = time;

    if (renderProof)
      artwork.forEach((panel, index) => {
        const offset = index - work - drag;
        const pulse = panel.material.uniforms.accentPulse;
        pulse.value = Math.max(0, pulse.value - dt * 3.5);
        const opacity =
          (1 - ease(Math.abs(offset), 0.69, 1.96)) * proofStrength;
        panel.visible = opacity > 0.01;
        if (!panel.visible) return;
        prepareArtwork(panel, projects[index]);
        panel.position.set(
          Math.sin(offset) * 10.6 + 0.18,
          (portrait ? -0.36 : 0.03) - offset * 0.95,
          (Math.cos(offset) - 1) * 4.7,
        );
        panel.rotation.y = offset * 0.6;
        const focus = 1 - Math.min(Math.abs(offset), 1);
        panel.scale.setScalar(lerp(0.9, portrait ? 1.02 : 1.1, focus));
        panel.material.uniforms.opacity.value = opacity;
        panel.material.uniforms.velocity.value = velocity;
      });

    const peel = ease(cognexa, 0.06, 0.9);
    if (renderServices) {
      for (const [index, panel] of reels.entries()) {
        const distance = index - service;
        const endCard = index === services.length - 1;
        const u = panel.material.uniforms;
        u.travel.value = distance - (endCard ? 0 : peel * 0.44);
        u.unroll.value = open;
        u.peel.value = endCard ? peel : 0;
        u.aspect.value = aspect;
        u.opacity.value =
          (1 - ease(Math.abs(distance), 0.7, 1.74)) * (endCard ? 1 : 1 - peel);
        u.dim.value = endCard ? lerp(0.68, 0.14, peel) : 0.7;
        u.opacity.value *= 1 - ease(cognexa, 0.84, 0.995);
        panel.visible = u.opacity.value > 0.01;
        if (panel.visible) prepareArtwork(panel, services[index]);
      }
    }

    // A completed paper wipe covers the backdrop, including the cursor offset.
    if (mark.visible || (paper < 0.999 && serviceVisible < 0.999)) {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(stage, camera);
    }
    if (renderServices) {
      renderer.setRenderTarget(serviceTarget);
      renderer.clear();
      renderer.render(serviceScene, serviceCamera);
    }
    cover.material.uniforms.paper.value = paper;
    cover.material.uniforms.dive.value = serviceVisible;
    if (openingTarget && (entrance >= 1 || !destination.hero)) {
      openingTarget.dispose();
      openingTarget = undefined;
      opening.material.uniforms.picture.value = null;
    }
    renderer.setRenderTarget(openingTarget ?? null);
    renderer.clear();
    renderer.render(glassScene, camera);
    if (renderProof) {
      renderer.clearDepth();
      renderer.render(proofScene, camera);
    }
    if (openingTarget) {
      opening.material.uniforms.amount.value = 1 - (1 - entrance) ** 3;
      opening.material.uniforms.aspect.value = aspect;
      renderer.setRenderTarget(null);
      renderer.render(openingScene, quadCamera);
    }
    if (!painted) {
      painted = true;
      renderer.domElement.dataset.ready = "";
    }
    if (openingTarget && openingMotion.start === Infinity) {
      const timestamp = performance.now();
      openingMotion.start = Math.max(timestamp, openingMotion.earliestStart);
      openingMotion.onFirstFrame?.(openingMotion.start - timestamp);
    }
    if (!openingTarget) openingMotion = undefined;
    request();
  }
  function request() {
    if (!visible || document.hidden || lost || frame) return;
    const start = openingMotion?.start;
    const delay = Number.isFinite(start) ? start - performance.now() : 0;
    if (destination.hero && delay > 0) {
      if (!openingTimer)
        openingTimer = setTimeout(() => {
          openingTimer = 0;
          resetFrameTime();
          request();
        }, delay);
      return;
    }
    clearTimeout(openingTimer);
    openingTimer = 0;
    frame = requestAnimationFrame(draw);
  }
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(element);
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) resetFrameTime();
    request();
  });
  intersection.observe(element);
  renderer.domElement.addEventListener("webglcontextlost", () => {
    lost = true;
    element.dispatchEvent(new Event("sceneunavailable"));
  });
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerout", leave, { passive: true });
  function resetFrameTime() {
    prev = 0;
    prevTick = 0;
    framePressure = 0;
  }
  function visibilityChanged() {
    resetFrameTime();
    request();
  }
  document.addEventListener("visibilitychange", visibilityChanged);
  resize();
  return {
    reveal(duration, delay = 0, onFirstFrame) {
      openingTarget ??= new T.WebGLRenderTarget(res.x, res.y);
      opening.material.uniforms.picture.value = openingTarget.texture;
      openingMotion = {
        start: Infinity,
        duration,
        earliestStart: performance.now() + delay,
        onFirstFrame,
      };
    },
    pulseProject(index) {
      artwork ??= createProofPanels();
      artwork[index].material.uniforms.accentPulse.value = 1;
    },
    setDrag(value) {
      dragTarget = value;
    },
    projectAt(x, y) {
      const { left, top, width, height } = element.getBoundingClientRect();
      if (
        !visible ||
        !renderProof ||
        !width ||
        !height ||
        x < left ||
        y < top ||
        x > left + width ||
        y > top + height
      )
        return -1;
      pickPoint.set(((x - left) / width) * 2 - 1, 1 - ((y - top) / height) * 2);
      ray.setFromCamera(pickPoint, camera);
      const hit = ray.intersectObjects(
        proofScene.children.filter(
          (panel) =>
            panel.visible && panel.material.uniforms.opacity.value > 0.12,
        ),
      )[0];
      return hit ? artwork.indexOf(hit.object) : -1;
    },
    setProgress(next) {
      destination = next;
      if (!next.hero && openingTimer) request();
      if (!seeded) {
        Object.assign(state, next);
        wordmarkOpacity = next.hero;
        seeded = true;
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      clearTimeout(openingTimer);
      openingTarget?.dispose();
      sizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerout", leave);
      document.removeEventListener("visibilitychange", visibilityChanged);
      shapes.forEach((value) => value.dispose());
      materials.forEach((value) => value.dispose());
      textures.forEach((value) => value.dispose());
      target.dispose();
      serviceTarget.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
