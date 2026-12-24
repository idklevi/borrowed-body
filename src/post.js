import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function makePost(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1,1), .22, .5, .75); composer.addPass(bloom);
  const grade = new ShaderPass({ uniforms:{tDiffuse:{value:null},uGreen:{value:0},uTime:{value:0}},
    vertexShader:`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:/* glsl */`uniform sampler2D tDiffuse; uniform float uGreen,uTime; varying vec2 v;
      void main(){ vec2 p=v; float k=uGreen*(1.-uGreen)*4.;
        p.x+=k*.05*(fract(sin(floor(v.y*40.)+floor(uTime*20.))*43758.5)-.5);   // glitch only mid-switch
        vec3 c=texture2D(tDiffuse,p).rgb; float l=dot(c,vec3(.3,.6,.1));
        c=mix(c,vec3(.05,1.5,.12)*pow(l,.8)*1.5+vec3(0.,.012,.002),uGreen);
        c*=1.-.55*pow(length(v-.5)*1.25,2.); gl_FragColor=vec4(c,1.); }`});
  composer.addPass(grade); composer.addPass(new OutputPass());
  return { composer, grade };
}
