// 一次提交整棵闪电树。每段保留白热芯、彩色电离层和稀薄的外围光晕。
out vec2 local;
flat out vec4 shape,tint;
flat out float aspect;
void main(){
 vec2 d0=a.zw-a.xy;
 float L=max(.01,length(d0));
 vec2 dir=d0/L;
 float R=b.x*6.+1.;
 float x=uv.x*(L+2.*R)-R,y=(uv.y*2.-1.)*R;
 vec2 point=a.xy+dir*x+vec2(-dir.y,dir.x)*y;
 local=vec2(x,y);aspect=L;shape=b;tint=c;
 gl_Position=project(vec3(point,0.));
}
// FRAGMENT
in vec2 local;
flat in vec4 shape,tint;
flat in float aspect;
void main(){
 vec2 q=vec2(local.x-clamp(local.x,0.,aspect),local.y);
 float r=length(q)/max(.5,shape.x);
 float endFade=1.-.91*smoothstep(.0,max(1.,shape.x*1.15),abs(q.x));
 float v=shape.y*endFade;
 float core=exp2(-r*r*4.5);
 float channel=exp2(-r*1.5);
 float spill=exp2(-r*.64)*(1.-smoothstep(2.6,6.,r));
 vec3 flux=vec3(1.,1.,1.)*core*tint.a+tint.rgb*(1.16*channel+.23*spill);
 emitLight(flux*v,sat(core*v*.65),shape.z);
}
