// 从人物自己的透明轮廓取样，以脚为轴把人向背光方向投到地面。
out vec2 samplePos;
out float altitude;
out float edge;
flat out vec2 density;
void main(){
 float v=uv.y,x=(uv.x-.5)*a.z;
 samplePos=a.xy+vec2(x,-v*a.w-b.z);
 altitude=v;edge=uv.x;
 vec2 p=a.xy+vec2(x*(1.+v*.31),0.)+v*b.xy;
 density=vec2(c.x,c.y);
 gl_Position=project(vec3(p,0.));
}
// FRAGMENT
in vec2 samplePos;
in float altitude;
in float edge;
flat in vec2 density;
void main(){
 vec2 st=toUV(samplePos);
 vec2 reach=px*(1.1+altitude*5.)*density.y;
 float shape=texture(actorTex,st).a*2.;
 shape+=texture(actorTex,st+reach).a+texture(actorTex,st-reach).a;
 reach.x=-reach.x;
 shape+=texture(actorTex,st+reach).a+texture(actorTex,st-reach).a;
 float alpha=shape/6.*density.x*(1.-.76*altitude)*smoothstep(0.,.13,min(edge,1.-edge));
 lamp=vec4(0.,0.,0.,alpha*(1.-smoothstep(.82,1.,altitude)));
}
