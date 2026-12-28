// Ejecutar desde la raíz con una exportación sin datos personales de inventario.sql.
const fs=require('node:fs'),ts=require('typescript'),Module=require('module'),assert=require('node:assert/strict')
const React=require('react'),dom=require('react-dom/server')
for(const ext of ['.ts','.tsx']) require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f)
const load=Module._load
Module._load=function(id,...args){if(id==='server-only')return {};return load.call(this,id.startsWith('@/')?process.cwd()+'/src/'+id.slice(2):id,...args)}
const gh=require('@/lib/content/github'),p=require('@/lib/formation/presentacion'),{enlazarRemisiones}=require('@/lib/formation/remisiones'),{MarkdownArticle}=require('@/components/formation/MarkdownArticle')
const root='../diplomados/'
global.fetch=async url=>{
 const path=decodeURIComponent(new URL(url).pathname.split('/contents/')[1])
 const local=root+path
 return {ok:true,json:async()=>fs.statSync(local).isDirectory()?fs.readdirSync(local,{withFileTypes:true}).map(e=>({name:e.name,type:e.isFile()?'file':'dir',path:path+'/'+e.name})):{encoding:'base64',content:fs.readFileSync(local,'base64')}}
}
;(async()=>{
const all=[],links=[],html=new Map()
for(const c of JSON.parse(fs.readFileSync(process.argv[2]))){
 const curso={slug:c.s,source_repository:'kagenomusuko-svg/diplomados',source_root:c.r,institutional_review:c.v}
 const sesiones=c.ms.map(([slug,source_path])=>({slug,source_path}))
 let count=0
 for(const m of [{slug:'presentacion',source_path:c.r+'/Presentacion_Diplomado'},...sesiones]){
 const pres=m.slug==='presentacion'
 const resources=await gh.discoverResources(curso.source_repository,m.source_path)
 const rs=pres?resources:p.recursosEnOrdenDeLectura(p.presentarRecursos(resources))
 assert(rs.length>0,m.source_path)
 if(c.v)assert.equal(rs.length,fs.readdirSync(root+m.source_path).filter(f=>f.endsWith('.md')).length,m.source_path)
 for(const r of rs){
 const original=await gh.readMarkdown(curso.source_repository,r.path)
 let md=pres?p.prepararRecursoDePresentacion(original):p.prepararRecursoDeSesion(original,r.kind)
 if(c.v&&!pres)md=await enlazarRemisiones(md,curso,sesiones)
 const page=dom.renderToStaticMarkup(React.createElement(MarkdownArticle,{markdown:md}))
 const ruta='/instituto-politecnico-meriadock/formacion/'+c.s+'/'+m.slug+'/recurso/'+r.slug
 assert(!html.has(ruta)&&page.replace(/<[^>]*>/g,'').trim(),ruta)
 html.set(ruta,page)
 if(c.v){
 for(const x of page.matchAll(/href="(\/instituto-politecnico-meriadock\/[^"]+)"/g))links.push(x[1])
 if(/sesión \d+, «/.test(md.replace(/\[sesión [^\]]+\]/gi,'')))console.error('texto',r.path)
 all.push(page)
 }
 count++
 }
 }
 console.log(c.s,sesiones.length,count)
}
for(const href of links){const [url,id]=href.split('#');assert(html.has(url),href);if(id)assert(html.get(url).includes('id="'+id+'"'),href)}
console.log(all.length,links.length)
fs.writeFileSync('/tmp/articulos.json',JSON.stringify(all))
})()
