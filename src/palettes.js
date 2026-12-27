// Six equally spaced sRGB stops per swatch, shared by CSS and WebGL.
const colorRamps=[
 ['Solstice', '#020406 #071419 #13505a #66c4be #fff3cc #c08644'],
 ['Eclipse', '#030509 #09141f #23607a #8dd6df #f8dc9c #c07235'],
 ['Iris', '#06060f #10112a #4325a4 #ae8cff #fff0df #ff8b56'],
 ['Lagoon', '#03121e #063451 #076e8d #20d1c5 #d2ffce #ffc26c'],
 ['Ember', '#0f0610 #351127 #8e1a45 #f34e32 #ffae45 #fff0cb'],
 ['Glacier', '#040917 #0d1d46 #2248af #4b98ff #85eafa #f6ffff'],
 ['Orchid', '#100819 #320f48 #79237e #df3584 #ff9a93 #fff0be'],
 ['Classic', '#030817 #10183b #274b96 #38bdce #ffdbab #ed715f']
].map(([name,hex])=>{
 const stops=hex.split(' ');
 const rgb=new Float32Array(stops.flatMap(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255)));
 return {name,stops,rgb};
});
const rampStart=4; // The native map colour and the three original effects.
function sendPalette(u){
 gl.uniform1i(u.palette,palette);
 if(palette>=rampStart && u.colorRamp)gl.uniform3fv(u.colorRamp,colorRamps[palette-rampStart].rgb);
}
