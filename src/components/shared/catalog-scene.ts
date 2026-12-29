// Orthographic product study. Intersect solid and hollow cylinders and sheet faces
// analytically so the coil and pipe bores stay round at every viewing angle.
export const vertex = `#version 300 es
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
}`;

export const fragment = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float phase;
out vec4 color;
vec3 eye, ray, normal, point;
float depth = 1e4;
float finish = 0.;
float shade = 1.;

void hit(float t, vec3 n, float material, float light){
  if(t >= depth) return;
  depth = t;
  normal = n;
  point = eye + ray*t;
  finish = material;
  shade = light;
}

void cylinder(vec3 center, float lengthX, float r, float bore){
  vec3 o = eye-center;
  float t = (-lengthX-o.x)/ray.x;
  float radius = length(o.yz+t*ray.yz);
  if(radius < r && (bore==0. || radius > bore)){
    float rings = r > 50. ? .94+.06*cos(radius*2.15) : 1.;
    float rim = bore==0. ? r-radius : min(r-radius, radius-bore);
    hit(t,vec3(-1,0,0),1.,rings + .45*exp(-rim*1.8));
  }
  float a = dot(ray.yz,ray.yz);
  float b = dot(o.yz,ray.yz);
  float crossD = o.y*ray.z-o.z*ray.y;
  float disc = a*r*r-crossD*crossD;
  if(disc < 0.) return;
  t = (-b-sqrt(disc))/a;
  vec3 p = o+ray*t;
  if(abs(p.x)<lengthX){
    if(bore==0.){
      // Solid reinforcing steel with oblique ribs and a continuous longitudinal seam.
      vec3 n = vec3(0.,p.yz/r);
      float seam = dot(n.yz,vec2(.92,-.392));
      float u = fract((p.x+lengthX-10.*seam)/15.);
      float rib = smoothstep(.16,.29,u)-smoothstep(.32,.57,u);
      float crest = smoothstep(.989,.999,seam);
      vec3 slope = vec3(1.,-.8,.34);
      float edge = smoothstep(.06,.2,u)-2.*smoothstep(.21,.39,u)+smoothstep(.45,.61,u);
      hit(t,normalize(n-.52*edge*slope*(1.-crest)),4.,.7+.48*rib+.35*crest);
      return;
    }
    float band = abs(abs(p.x)-lengthX*.64);
    float strap = r > 50. ? 1.-.62*(1.-smoothstep(1.5,2.4,band)) : 1.;
    hit(t,vec3(0.,p.yz/r),0.,strap*(.87+.13*p.y/r));
  }
  if(bore==0.) return;
  disc = a*bore*bore-crossD*crossD;
  if(disc<0.) return;
  t = (-b+sqrt(disc))/a;
  p = o+ray*t;
  if(abs(p.x)<lengthX)
    hit(t,vec3(0.,-p.yz/bore),2.,exp(-(p.x+lengthX)/bore));
}

void sheet(vec3 center, float light){
  vec3 o = eye-center;
  vec3 dim = vec3(105.,2.2,68.);
  vec3 a = (-dim-o)/ray, b = (dim-o)/ray;
  vec3 nearT = min(a,b), farT = max(a,b);
  float t = max(max(nearT.x,nearT.y),nearT.z);
  if(t>min(min(farT.x,farT.y),farT.z)) return;
  vec3 p = o+t*ray;
  vec3 bevel = max(abs(p)-dim+.65,0.)*sign(p);
  hit(t, normalize(bevel),3.,light);
}

float panel(float x, float center, float width, float blur){
  return 1.-smoothstep(width,width+blur,abs(x-center));
}

void main(){
  vec2 uv = (gl_FragCoord.xy/size-.5)*vec2(556.4,321.);
  float yaw = .86+.018*sin(phase);
  float tilt = .415+.006*cos(phase);
  vec3 right = vec3(sin(yaw),0.,cos(yaw));
  vec3 back = vec3(cos(yaw),0.,-sin(yaw));
  vec3 up = vec3(0.,1.,0.);
  vec3 vertical = up*cos(tilt)+back*sin(tilt);
  ray = back*cos(tilt)-up*sin(tilt);
  eye = right*uv.x+vertical*uv.y-500.*ray;

  cylinder(vec3(-68.,42.,-111.),60.,73.,29.);
  for(int row=0;row<3;row++){
    for(int j=0;j<3;j++){
      if(j+row>=3) break;
      float z = (float(j)+float(row)*.5-1.)*33.;
      cylinder(vec3(163.,-3.+28.65*float(row),-7.+z),99.,16.5,13.2);
    }
  }
  for(int i=0;i<3;i++){
    float offset = float(i)-1.;
    cylinder(vec3(-157.,-52.-offset*9.,-21.+offset*23.),102.,11.5,0.);
  }
  const float gap = 9.;
  for(int i=0;i<4;i++){
    sheet(vec3(31.,-57.+float(i)*gap,124.),i==3?1.:.55);
  }

  if(depth>9999.){ color=vec4(0.); return; }
  vec3 ref = reflect(ray,normal);
  float sky = ref.y;
  float x = point.x*.006+point.z*.004+sin(phase)*.095;
  float v = .32+.25*sky;
  v += .45*panel(sky,.76+.035*sin(phase),.05,.26)+.18*panel(sky,.38,.01,.10);
  v += .48*panel(sky,-.75,.07,.24)+.23*panel(sky,-.95,.05,.08);
  v += .09*cos(x*4.);
  if(finish==4.) v=.13+.73*v;
  if(finish==1.){
    v=.59+.32*panel(x,-.82,.12,.25)+.31*panel(x,.36,.1,.25);
    v+=.13*cos(point.y*.065);
  }
  if(finish==2.) v=.01+.38*shade*(.6+.38*normal.y);
  else if(finish==3. && normal.y>.99)
    v=.48+.48*panel(x,.26,.04,.49)+.39*panel(x,1.32,.04,.42);
  // Directional brushing along each rolled or cut surface.
  float axis = finish==3. ? point.z : point.y;
  float grain = sin(axis*1.21)+.5*sin(axis*1.86);
  if(finish!=2.) v += grain*.007;
  if(finish!=2.) v*=shade;
  vec3 steel = mix(vec3(.022,.085,.17),vec3(.94,.98,1.),clamp(v,0.,1.));
  steel += vec3(.1,.065,.03)*smoothstep(.76,1.,v);
  color=vec4(steel,1.);
}`;
