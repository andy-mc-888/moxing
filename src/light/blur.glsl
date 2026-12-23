in vec2 st;
uniform sampler2D sourceTex,overTex;
uniform vec2 pixelSize;
uniform int firstPass;
out vec4 color;
vec3 tap(vec2 p){
 vec3 c=texture(sourceTex,p).rgb;
 if(firstPass==1){
   c+=texture(overTex,p).rgb;
   // 溢出只取亮芯。宽面积的水面、冰面和衣服保留自己的明度。
   float peak=max(max(c.r,c.g),c.b);
   c*=smoothstep(.44,1.32,peak)/(1.+.23*peak);
 }
 return c;
}
void main(){
 vec2 d=pixelSize*1.26;
 vec3 c=tap(st)*4.;
 c+=tap(st+d)+tap(st-d)+tap(st+vec2(d.x,-d.y))+tap(st+vec2(-d.x,d.y));
 vec2 f=d*1.77;
 c+=tap(st+vec2(f.x,0.))+tap(st-vec2(f.x,0.))+tap(st+vec2(0.,f.y))+tap(st-vec2(0.,f.y));
 color=vec4(c/12.,1.);
}
