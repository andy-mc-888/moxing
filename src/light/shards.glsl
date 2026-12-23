out vec3 position3;
out float axial;
flat out vec4 params,hue;
void main(){
 float phi=uv.x*TAU;
 float r=uv.y>.99?0.:b.x*(.84+uv.y*.25);
 vec3 p=vec3(cos(phi)*r,-a.w*uv.y,r*sin(phi));
 p.xz=spin(b.y)*p.xz;
 p.xy=spin(b.z)*p.xy;
 p.yz=spin(b.w)*p.yz;
 position3=p+a.xyz;
 axial=uv.y;params=c;hue=d;
 gl_Position=project(position3);
}
// FRAGMENT
in vec3 position3;
in float axial;
flat in vec4 params,hue;
void main(){
 vec3 normal=normalize(cross(dFdx(position3),dFdy(position3)));
 vec3 V=normalize(vec3(800.,450.,1450.)-position3);
 if(dot(normal,V)<0.)normal=-normal;
 vec2 plane=projected(position3);
 vec2 uv=toUV(plane+normal.xy*29.*(1.-axial*.56));
 float l=sat(dot(normal,normalize(vec3(-.38,-.78,.64))));
 float spec=pow(sat(dot(normal,normalize(vec3(.36,-.5,1.)))),32.);
 float edge=pow(1.-sat(dot(normal,V)),2.);
 vec3 cube=texture(worldTex,uv).rgb;
 vec4 through=texture(actorTex,uv);
 cube=mix(cube,cube*(1.-through.a)+through.rgb,smoothstep(0.,21.,position3.z));
 float split=grain(position3*.046);
 float face=.5+.5*normal.x;
 float facet=abs(dot(normal,normalize(vec3(-.62,-.79,.22))));
 vec3 col=mix(vec3(.003,.044,.131),hue.rgb*(.52+.27*face),l*l);
 col+=cube*cube*(.15+.13*face)+vec3(.076,.189,.21)*facet*facet;
 float vein=abs(grain(position3*vec3(.059,.033,.061)+.21*split)-.51);
 float crack=exp2(-vein*177.)*params.y;
 col+=vec3(.5,.83,1.)*(spec*1.91+edge*.32+pow(axial,3.)*.43+.08*split+crack*1.44);
 float a=params.x*(.58+.28*edge);
 emitLight(col*a,a,smoothstep(-21.,37.,position3.z)*.74);
}
