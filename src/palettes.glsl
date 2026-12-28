// Store distance in local clearance units alongside the display colour.
// The atmosphere pass reads this channel. The opaque screen ignores it.
float airDepth(float distanceToEye){
 return min(1.,log2(1.+max(distanceToEye,0.))*.125);
}
// Apply only to the final display colour, after lighting and tone mapping.
uniform vec3 colorRamp[6];
vec3 gradePalette(vec3 rgb){
 if(palette<4)return rgb;
 vec3 c=clamp(rgb,0.,1.);
 float value=sqrt(dot(c*c,vec3(.27,.53,.20)));
 float t=5.*mix(value,max(c.r,max(c.g,c.b)),.13);
 int i=min(4,int(t));
 return mix(colorRamp[i],colorRamp[i+1],t-float(i));
}
