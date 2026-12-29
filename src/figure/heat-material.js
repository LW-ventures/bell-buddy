import * as THREE from 'three';

// One ramp for the whole app: body, charts and calendar read the same scale (see ramp.js for the CSS side).
export const rampGLSL = `
vec3 ramp(float t){
  t = clamp(t, 0., 1.);
  vec3 c = mix(vec3(.035,.016,.13), vec3(.17,.055,.50), smoothstep(0., .2, t));
  c = mix(c, vec3(.56,.07,.60), smoothstep(.17, .4, t));
  c = mix(c, vec3(.94,.23,.22), smoothstep(.38, .6, t));
  c = mix(c, vec3(1., .64, .13), smoothstep(.58, .8, t));
  return mix(c, vec3(1., .965, .80), smoothstep(.78, 1., t));
}`;

/** Thermal camera look. uHeat holds one value per muscle group, 0 = cold, 1 = week's target reached. */
export function heatMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uHeat: { value: new Float32Array(7) }, uHips: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec4 heatA; attribute vec4 heatB;
      uniform float uHeat[7], uHips;
      varying float vHeat, vAo; varying vec3 vN, vV, vP;
      void main(){
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed, 1.);
        // The hips are the upper end of the legs in the resting figure
        float hip = smoothstep(.74, .95, position.y);
        vHeat = heatA.x*uHeat[0] + heatA.y*uHeat[1] + heatA.z*uHeat[2] + heatA.w*uHeat[3] + heatB.x*uHeat[4] + heatB.y*mix(uHeat[5], uHips, hip) + heatB.z*uHeat[6];
        vAo = heatB.w; vN = normalMatrix * objectNormal; vV = -mv.xyz; vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime;
      varying float vHeat, vAo; varying vec3 vN, vV, vP;
      ${rampGLSL}
      float n3(vec3 p){ return sin(p.x*41. + sin(p.y*29.)*1.3) * sin(p.y*37. + p.z*23.) * sin(p.z*43. + p.x*17.); }
      void main(){
        vec3 n = normalize(vN), v = normalize(vV);
        float f = clamp(dot(n, v), 0., 1.);
        // Thermal cameras see skin facing them warmer, edges and folds cooler
        float relief = .5 + .5*dot(n, normalize(vec3(-.35, .75, .55)));
        float t = .13 + vHeat*.8;
        t *= mix(.46, 1., pow(f, .55)) * mix(.62, 1.03, smoothstep(.35, 1., vAo)) * mix(.84, 1.05, relief);
        t += .014 * n3(vP) + .008 * sin(uTime*1.1 + vP.y*5.) * vHeat;
        // Cold muscles keep their relief, otherwise they turn into flat silhouettes
        float cold = (.1 + .17*pow(f, 1.4)) * mix(.6, 1.1, relief) * mix(.55, 1., vAo);
        gl_FragColor = vec4(ramp(max(t, cold)), 1.);
      }`,
  });
}

/** Cold iron: almost black, the body only shows as a faint rim. */
export function ironMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uGrip: { value: 0 } },
    vertexShader: `varying vec3 vN, vV; varying float vY; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalMatrix*normal; vV = -mv.xyz; vY = position.y; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform float uGrip; varying vec3 vN, vV; varying float vY; ${rampGLSL}
      void main(){ vec3 n = normalize(vN); float f = clamp(dot(n, normalize(vV)), 0., 1.);
        float t = .02 + .24*pow(1.-f, 2.2) + .05*pow(max(dot(n, normalize(vec3(-.4,.8,.45))), 0.), 6.);
        t += uGrip*smoothstep(1.2, 1.6, vY)*(.3 + .2*f);
        gl_FragColor = vec4(ramp(t), 1.); }`,
  });
}
