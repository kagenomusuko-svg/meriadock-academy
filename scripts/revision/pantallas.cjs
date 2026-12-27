const fs=require('fs'),assert=require('node:assert')
;(async()=>{
 const b=await require('playwright').chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
 const page=await b.newPage()
 const css=fs.readdirSync('.next/static/css').map(f=>fs.readFileSync('.next/static/css/'+f,'utf8')).join('')
 const articles=JSON.parse(fs.readFileSync('/tmp/articulos.json'))
 for(const width of [360,768,1366]){
 await page.setViewportSize({width,height:900})
 let tabs=0
 for(let i=0;i<articles.length;i+=40){
 await page.setContent('<style>'+css+'</style><main style="padding:16px"><button>Inicio</button>'+articles.slice(i,i+40).join('')+'</main>')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('table')].every(t=>t.parentElement.tabIndex===0)),String(i))
 await page.locator('button').focus()
 await page.keyboard.press('Tab')
 tabs+=await page.evaluate(()=>Number(document.activeElement.matches('a,[tabindex="0"]')))
 }
 console.log(width,articles.length,tabs)
 }
 }finally{await b.close()}
})()
