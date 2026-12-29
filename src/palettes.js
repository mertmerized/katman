// Six equally spaced sRGB stops per swatch, shared by CSS and WebGL.
const colorRamps=[
 ['Solstice', '#020406 #071419 #13505a #66c4be #fff3cc #c08644'],
 ['Eclipse', '#030509 #09141f #23607a #8dd6df #f8dc9c #c07235'],
 ['Iris', '#06060f #10112a #4325a4 #ae8cff #fff0df #ff8b56'],
 ['Lagoon', '#03121e #063451 #076e8d #20d1c5 #d2ffce #ffc26c'],
 ['Ember', '#0f0610 #351127 #8e1a45 #f34e32 #ffae45 #fff0cb'],
 ['Glacier', '#040917 #0d1d46 #2248af #4b98ff #85eafa #f6ffff'],
 ['Orchid', '#100819 #320f48 #79237e #df3584 #ff9a93 #fff0be'],
 ['Classic', '#030817 #10183b #274b96 #38bdce #ffdbab #ed715f'],
 // Preserve surface shading with tinted shadows and highlights, ordered by brightness.
 ['Rose Mist', '#210915 #721e36 #ce374b #ff5858 #ff9999 #ffe1df'],
 ['Electric Shore', '#0b0c31 #2d2a89 #595cff #739cff #99d7ff #dcfdff'],
 ['Citrus Shine', '#291103 #853408 #dc6008 #ff930f #ffce31 #fffba0'],
 ['Digital Sky', '#021334 #003884 #0061ff #169eff #60efff #d2fcff'],
 ['Neon Lagoon', '#03251f #026045 #00ad67 #00ed83 #42f7d5 #bdffff'],
 ['Twilight Steel', '#041022 #102e4e #2a536e #557c93 #8fb2c5 #dbeaf0'],
 ['Deep Mint', '#061932 #0b3866 #196878 #3a9c91 #71d5ac #baffda'],
 ['Midnight Calm', '#070e29 #103783 #305ca6 #6083c3 #9bafd9 #e1e9ff']
].map(([name,hex])=>makeRamp(name,hex));
function makeRamp(name,hex){
 const stops=hex.split(' ');
 const rgb=new Float32Array(stops.flatMap(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255)));
 return {name,stops,rgb};
}
// Six-stop interpretations of the maps' lighting for use on other geometry.
const mapColors={
 escher:'#050821 #132638 #285464 #b78648 #efcf94 #fff4df',
 bakir:'#090e14 #292329 #743c2c #c27c4c #92cde4 #fff1d9',
 koch:'#030c1a #09294b #145ca2 #33a1e1 #a4efff #ffffff',
 sierpinski:'#10091e #351536 #873847 #d77936 #ffd579 #fff5d4',
 kleinian:'#031419 #073433 #126b55 #4bb799 #b6f4cd #ffe4a4',
 dodecahedron:'#040822 #0a1958 #1646a5 #327fe3 #63d8ff #f4ffff',
 kleinian5:'#190f21 #542339 #b94e50 #ed8771 #ffcdac #fff7dc',
 bayrak:'#170713 #580014 #a5001b #df0828 #ffdadd #ffffff',
 eksen:'#000000 #45000c #b2001b #ff1736 #ffbdc5 #ffffff',
 noron:'#020522 #103868 #197994 #5be6fa #ffae54 #fff6cf',
 carambollage:'#120e21 #452339 #286357 #62be97 #ff8568 #ffe5b8'
};
const rampStart=4; // The native map colour and the three original effects.
function sendPalette(u){
 gl.uniform1i(u.palette,palette);
 if(palette>=rampStart && u.colorRamp)gl.uniform3fv(u.colorRamp,colorRamps[palette-rampStart].rgb);
}
