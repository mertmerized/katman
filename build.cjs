const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "src", file), "utf8");
const output = path.join(__dirname, "index.html");
const modules = [
  ["engine.js", {shader: "world.glsl"}],
  ["ice.js", {post: "post.glsl", iceVertex: "ice.vert", iceFrag: "ice.frag", sky: "sky.frag"}],
  ["pyramid.js", {tetraSky: "pySky.glsl", tetraVertex: "pyramid.vert", tetraFrag: "pyramid.frag", tetraPost: "pyPost.glsl"}],
  ["klein.js", {klein: "klein.glsl"}],
  ["dodeca.js", {dodeca: "dodeca.glsl"}],
  ["five.js", {five: "five.glsl"}],
  ["carambollage.js", {carambollage: "carambollage.glsl"}],
  ["palettes.js", {}],
  ["atmosphere.js", {scatter:"scatter.glsl", composite:"atmosphere.glsl", dustVertex:"dust.vert", dustFrag:"dust.frag"}],
  ["ui.js", {}]
];
function inject(text, marker, content) {
  const tag = "/*" + marker + "*/";
  if (text.split(tag).length !== 2) throw Error("Expected one " + tag);
  return text.replace(tag, () => content);
}
const paletteShader = read("palettes.glsl");
const script = modules.map(([file, shaders]) => {
  let source = read(file);
  for (const [marker, name] of Object.entries(shaders)) {
    let shader = read(name);
    if (shader.includes("/*palettes*/")) shader = inject(shader, "palettes", paletteShader);
    source = inject(source, marker, shader);
  }
  return source;
}).join("\n");
new (require("node:vm").Script)(script, {filename:"Sonsuz.js"});
const html = inject(read("shell.html"), "script", script);
if (process.argv.includes("--check")) {
  if (fs.readFileSync(output, "utf8") !== html) throw Error("index.html kaynaklardan farklı. Değişiklikleri kontrol edin.");
  console.log("index.html ve kaynaklar eşleşiyor.");
} else {
  fs.writeFileSync(output, html);
  console.log(output);
}
