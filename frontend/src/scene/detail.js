// Surface detail computed on the graphics card, so windows, grass, sand and stone need no image files.
const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vnoise(p)*0.55+vnoise(p*2.1+7.0)*0.3+vnoise(p*4.3+3.0)*0.15; }
// 1 inside [a,b] with edges softened to one pixel
float inside(float a,float b,float x){ float w=fwidth(x)+1e-4; return smoothstep(a-w,a+w,x)*(1.0-smoothstep(b-w,b+w,x)); }
`;
const VARYINGS = 'varying vec3 vLocal; varying vec3 vHalf; varying vec3 vSide; varying vec3 vWorld; varying vec3 vBase;\n';

export const withDetail = (material, key, code, uniforms = {}) => {
  const point = material.isMeshBasicMaterial ? '#include <color_fragment>' : '#include <emissivemap_fragment>';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const declare = Object.keys(uniforms).map((name) => `uniform float ${name};\n`).join('');
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VARYINGS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 dScale = vec3(1.0); vec4 dWorld = vec4(position, 1.0); vBase = vec3(0.0);
        #ifdef USE_INSTANCING
          dScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vBase = instanceMatrix[3].xyz; dWorld = instanceMatrix * dWorld;
        #endif
        vLocal = position * dScale; vHalf = dScale * 0.5; vSide = normal; vWorld = (modelMatrix * dWorld).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${VARYINGS}${declare}${NOISE}`)
      .replace(point, `${point}\n{ vec3 c = diffuseColor.rgb;\n${code}\ndiffuseColor.rgb = c; }`);
  };
  material.customProgramCacheKey = () => key;
  return material;
};

export const HOUSE = /* glsl */`
  float seed = h21(vBase.xz);
  if (vSide.y > 0.5) {
    float edge = min(vHalf.x - abs(vLocal.x), vHalf.z - abs(vLocal.z));
    c = mix(c, vec3(0.42,0.40,0.37), 0.75) * (0.65 + 0.6 * fbm(vWorld.xz * 0.5));
    c *= mix(1.25, 1.0, smoothstep(0.2, 0.32, edge)) * mix(0.55, 1.0, smoothstep(0.3, 1.1, edge) + step(edge, 0.28));
  } else {
    float u = abs(vSide.x) > 0.5 ? vLocal.z : vLocal.x; float y = vWorld.y;
    vec2 g = vec2(u / 2.9, y / 3.2); vec2 cell = floor(g); vec2 f = fract(g);
    float far = smoothstep(0.35, 0.9, max(fwidth(g.x), fwidth(g.y)));
    float r = h21(cell + seed * 91.0 + vSide.xz * 7.0);
    float win = inside(0.24, 0.76, f.x) * inside(0.3, r > 0.8 ? 0.95 : 0.74, f.y) * step(0.12, r);
    win = mix(win, 0.22, far);
    c *= 0.72 + 0.42 * fbm(vec2(u * 0.9 + seed * 40.0, y * 0.22));
    c *= 1.0 - 0.3 * inside(0.0, 0.07, f.y) * (1.0 - far);
    c *= mix(0.45, 1.0, smoothstep(0.0, 3.5, y));
    c = mix(c, vec3(0.035,0.05,0.06), win); roughnessFactor = mix(roughnessFactor, 0.12, win);
    totalEmissiveRadiance += win * step(0.6, h21(cell * 1.7 + seed * 33.0)) * night * mix(vec3(1.0,0.55,0.2), vec3(0.85,0.9,1.0), step(0.75, seed)) * 0.8;
  }`;

export const LAND = /* glsl */`
  vec2 p = vWorld.xz; float big = fbm(p * 0.014); float mid = vnoise(p * 0.33); float fine = vnoise(p * 2.7);
  c = mix(vec3(0.055,0.10,0.026), vec3(0.17,0.17,0.06), big) * (0.7 + 0.6 * mid) * (0.8 + 0.4 * fine);
  float town = smoothstep(-432.0, -424.0, p.x) * (1.0 - smoothstep(-105.0, -103.0, p.x));
  vec3 earth = mix(vec3(0.21,0.155,0.095), vec3(0.30,0.24,0.17), mid) * (0.75 + 0.5 * fine);
  c = mix(c, earth, town * smoothstep(0.62, 0.4, big));
  float lane = max(1.0 - inside(0.09, 0.91, fract((p.x + 104.0) / 34.0)), 1.0 - inside(0.05, 0.95, fract(p.y / 60.0)));
  c = mix(c, vec3(0.085,0.082,0.08) * (0.8 + 0.4 * fine), lane * town);
  vec2 q = abs(p - vec2(-1.0, 2.0)); float court = 1.0 - smoothstep(0.0, 0.5, max(q.x - 46.0, q.y - 32.0));
  vec2 tile = fract(p / 1.6); float joint = inside(0.03, 0.97, tile.x) * inside(0.03, 0.97, tile.y);
  c = mix(c, vec3(0.42,0.37,0.30) * (0.8 + 0.3 * mid) * mix(0.7, 1.0, joint), court);
  float drive = inside(-4.0, 4.0, p.y - 2.0 - 8.0 * sin((p.x + 47.0) * 0.05)) * inside(-82.0, -44.0, p.x);
  c = mix(c, vec3(0.10,0.10,0.10), drive);
  float walk = inside(-1.3, 1.3, p.x + 57.0 - 5.0 * sin(p.y * 0.045)) + inside(-1.1, 1.1, p.y - 46.0 - 4.0 * sin(p.x * 0.07)) * step(-80.0, p.x);
  c = mix(c, vec3(0.45,0.36,0.25), clamp(walk, 0.0, 1.0) * step(abs(p.y), 260.0));`;

export const SAND = /* glsl */`
  vec2 p = vWorld.xz; float ripple = vnoise(vec2(p.x * 1.9, p.y * 0.35)); float tracks = fbm(p * 0.8);
  c = mix(vec3(0.50,0.375,0.225), vec3(0.62,0.49,0.32), fbm(p * 0.06)) * (0.82 + 0.2 * ripple + 0.16 * tracks);
  float wet = smoothstep(-0.15, -0.95, vWorld.y + 0.25 * (vnoise(p * 0.12) - 0.5));
  c *= mix(1.0, 0.42, wet); roughnessFactor = mix(1.0, 0.2, wet);`;

export const ROAD = /* glsl */`
  float edge = 7.5 - abs(vLocal.x);
  c = vec3(0.062,0.063,0.066) * (0.75 + 0.5 * vnoise(vWorld.xz * vec2(0.9, 0.05))) * (0.85 + 0.3 * vnoise(vWorld.xz * 5.0));
  c = mix(c, vec3(0.62), inside(0.5, 0.7, edge)); c = mix(vec3(0.27,0.21,0.14), c, inside(0.15, 99.0, edge));`;

export const GLASS = /* glsl */`
  bool endWall = abs(vSide.x) > 0.5; float u = endWall ? vLocal.z + 9.0 : vLocal.x + 15.0;
  float pane = u / 1.5; vec2 id = vec2(floor(pane), vBase.y + vSide.x * 3.0 + vSide.z * 11.0);
  float r1 = h21(id); float r2 = h21(id + 4.7); float bay = h21(vec2(floor(u / 3.0), id.y + 2.0));
  normal = normalize(normal + (vec3(r1, r2, h21(id + 9.1)) - 0.5) * 0.045);
  float drapes = step(0.66, bay) * step(fract(u / 3.0), 0.25 + r2 * 0.6);
  c = mix(c * (0.6 + 0.5 * r1), vec3(0.50,0.47,0.42) * (0.8 + 0.25 * sin(u * 34.0)), drapes * 0.75);
  metalnessFactor = mix(metalnessFactor, 0.2, drapes); roughnessFactor = mix(roughnessFactor, 0.22, drapes);
  float frame = 1.0 - inside(0.035, 0.965, fract(pane)) * (1.0 - inside(0.62, 0.67, fract(vLocal.y / 3.0 + 0.5)) * step(0.5, r2));
  c = mix(c, vec3(0.05,0.055,0.06), frame * 0.85); metalnessFactor = mix(metalnessFactor, 0.3, frame);`;

export const ROOM = /* glsl */`
  float seed = h21(vBase.xy + vBase.z * 0.37); float u = vLocal.x / 2.6 + 0.5; float v = vLocal.y / 2.5 + 0.5;
  float lampAt = 0.25 + 0.5 * seed; float glow = exp(-6.0 * ((u - lampAt) * (u - lampAt) + (v - 0.86) * (v - 0.86)));
  c *= 0.32 + 0.35 * v + 1.1 * glow;
  float item = floor(u * 5.0); float shape = step(v, 0.12 + 0.26 * h21(vec2(item, seed * 57.0)));
  c *= mix(1.0, 0.32, shape);
  float drape = step(0.45, fract(seed * 7.3)) * step(u, 0.2 + 0.5 * fract(seed * 13.7));
  c = mix(c, vec3(0.62,0.42,0.24) * (0.55 + 0.2 * sin(u * 70.0)), drape);
  c *= inside(0.02, 0.485, u) + inside(0.515, 0.98, u);`;

export const STONE = /* glsl */`
  float u = abs(vSide.x) > abs(vSide.z) ? vWorld.z : vWorld.x; vec2 g = vSide.y > 0.5 ? vWorld.xz / 1.8 : vec2(u / 2.4 + 0.5 * floor(vWorld.y / 0.9), vWorld.y / 0.9);
  float joint = inside(0.015, 0.985, fract(g.x)) * inside(0.03, 0.97, fract(g.y));
  c *= (0.78 + 0.3 * h21(floor(g))) * (0.85 + 0.25 * vnoise(g * 6.0)) * mix(0.62, 1.0, joint);`;

export const LOBBY = /* glsl */`
  float u = abs(vSide.x) > abs(vSide.z) ? vWorld.z : vWorld.x; float shop = floor(u / 6.0); float y = clamp((vWorld.y - 1.2) / 5.2, 0.0, 1.0);
  float frame = inside(0.02, 0.98, fract(u / 2.0)) * inside(0.02, 0.7, y) + inside(0.74, 0.97, y) * inside(0.02, 0.98, fract(u / 2.0)) * 0.6;
  float goods = mix(1.0, 0.3, step(y, 0.1 + 0.3 * h21(vec2(floor(u / 0.9), 3.0))));
  totalEmissiveRadiance *= frame * goods * (0.15 + 1.1 * h21(vec2(shop, 8.0))) * (0.5 + 0.8 * y) * step(abs(vSide.y), 0.5);
  c *= 0.35 + 0.65 * frame;`;

export const PLASTER = /* glsl */`
  c *= 0.88 + 0.16 * vnoise(vWorld.xz * 0.7 + vWorld.y) ; if (vSide.y < -0.5) c *= 0.72;`;

export const LEAVES = /* glsl */`
  float leaf = vnoise(vWorld.xz * 2.6 + vWorld.y * 1.9) * vnoise(vWorld.zy * 3.1 + 5.0);
  c *= (0.35 + 1.9 * leaf) * mix(0.4, 1.1, smoothstep(-0.8, 1.0, vSide.y)) * (0.75 + 0.5 * h21(vBase.xz));
  normal = normalize(normal + (vec3(leaf * 2.0, vnoise(vWorld.yz * 3.0), 0.5) - 0.5) * 0.9);`;

export const SURF_SHADER = {
  vertexShader: 'varying vec2 vUvS; varying vec3 vW; void main(){ vUvS=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform float time; uniform vec3 light; varying vec2 vUvS; varying vec3 vW; ${NOISE}
    void main(){
      float d = vUvS.x * 34.0; float wob = fbm(vec2(vW.z * 0.045, time * 0.05)) * 9.0; float foam = 0.0;
      float lace = smoothstep(0.38, 0.72, fbm(vec2(vW.x * 0.75 + time * 0.3, vW.z * 0.5)));
      for (int i = 0; i < 3; i++) {
        float t = fract(time * 0.045 + float(i) / 3.0); float line = mix(34.0, 0.0, t) + wob - 4.0; float back = d - line;
        foam += (smoothstep(-0.5, 0.3, back) * (1.0 - smoothstep(0.4, 1.8, back)) + lace * 0.6 * smoothstep(0.0, 1.0, back) * (1.0 - smoothstep(2.0, 9.0, back))) * smoothstep(0.0, 0.35, t);
      }
      foam += lace * 0.7 * (1.0 - smoothstep(0.5, 4.5, d));
      gl_FragColor = vec4(light, clamp(foam, 0.0, 0.92) * (1.0 - smoothstep(27.0, 34.0, d)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
};
