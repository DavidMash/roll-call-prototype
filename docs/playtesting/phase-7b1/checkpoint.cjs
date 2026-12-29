// Reuse the verified offline reconstruction up to the last required probe.
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const root='artifacts/phase-7b1/', source='docs/playtesting/phase-7a'
const contents=fs.readFileSync(source+'/replay.ts','utf8')
 .replace('let n=30;n<=36','let n=34;n<=34')
 .replace('[408,520,988,1003,1814,2231,2261,2334,2342,2692]','[452,2337]')
 .replaceAll('writeFileSync(root+',"writeFileSync('"+root+"'+")
 .replace('openSync(root+',"openSync('"+root+"'+")
esbuild.buildSync({stdin:{resolveDir:path.resolve(source),contents,loader:'ts'},bundle:true,platform:'node',format:'esm',outfile:root+'extract.mjs'})
import(pathToURL(root+'extract.mjs'))
function pathToURL(file){return require('node:url').pathToFileURL(path.resolve(file)).href}
