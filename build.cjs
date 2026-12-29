const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname, "src", file), "utf8");
const web = process.argv.includes("--web");
const dir = web ? path.join(__dirname, "dist") : __dirname;
const output = path.join(dir, "index.html");
const sounds = ["bulutsu", "kristal", "derinlik"].map(name => "audio/" + name + ".mp3");
const tracks = sounds.map(url => {
  const data = fs.readFileSync(path.join(__dirname,"src",url));
  if (!web) return "data:audio/mpeg;base64," + data.toString("base64");
  const version = require("node:crypto").createHash("sha256").update(data).digest("hex").slice(0,16);
  return url + "?v=" + version;
});
const modules = [
  ["engine.js", {shader: "world.glsl"}],
  ["ice.js", {post: "post.glsl", iceVertex: "ice.vert", iceFrag: "ice.frag", sky: "sky.frag"}],
  ["pyramid.js", {tetraSky: "pySky.glsl", tetraVertex: "pyramid.vert", tetraFrag: "pyramid.frag", tetraPost: "pyPost.glsl"}],
  ["klein.js", {klein: "klein.glsl"}],
  ["dodeca.js", {dodeca: "dodeca.glsl"}],
  ["five.js", {five: "five.glsl"}],
  ["carambollage.js", {carambollage: "carambollage.glsl"}],
  ["flag.js", {flagVertex:"flag.vert",flagInk:"flag.frag",flagLight:"flag-light.glsl"}],
  ["growth.js", {growthVertex:"growth.vert",growthFrag:"growth.frag",growthPost:"growth-post.glsl"}],
  ["escher.js", {stairsFrag:"escher.frag"}],
  ["axis.js", {axisVertex:"axis.vert",axisInk:"axis.frag",axisLight:"axis-light.glsl"}],
  ["palettes.js", {}],
  ["atmosphere.js", {scatter:"scatter.glsl", composite:"atmosphere.glsl", dustVertex:"dust.vert", dustFrag:"dust.frag"}],
  ["audio.js", {}],
  ["pulse.js", {}],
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
  if (file === "audio.js") {
    source = inject(source, "tracks", JSON.stringify(tracks));
  }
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
  if (web) {
    const z = require("node:zlib");
    for (const [suffix,decode] of [[".br",z.brotliDecompressSync],[".gz",z.gunzipSync]]) {
      if (decode(fs.readFileSync(output+suffix)).toString()!==html) throw Error("Stale file "+suffix);
    }
    for (const url of sounds) {
      if (!fs.readFileSync(path.join(dir,url)).equals(fs.readFileSync(path.join(__dirname,"src",url)))) throw Error(url);
    }
  }
  console.log("index.html ve kaynaklar eşleşiyor.");
} else {
  if (web) {
    fs.mkdirSync(path.join(dir, "audio"), {recursive:true});
    for (const url of sounds) fs.copyFileSync(path.join(__dirname,"src",url),path.join(dir,url));
  }
  fs.writeFileSync(output, html);
  if (web) {
    const z = require("node:zlib");
    fs.writeFileSync(output+".br",z.brotliCompressSync(html));
    fs.writeFileSync(output+".gz",z.gzipSync(html,{level:9}));
  }
  console.log(output);
}
