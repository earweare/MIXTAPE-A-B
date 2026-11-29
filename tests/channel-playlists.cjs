// Run with Node and Playwright installed. Uses mocked YouTube responses.
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),assert=require('assert');
(async()=>{
 const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const p='dist'+(pathname==='/'?'/index.html':pathname);try{res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(p))}catch{res.statusCode=404;res.end()}}).listen(8765,'127.0.0.1');
 let browser;try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://**/*',async route=>{const url=new URL(route.request().url());if(url.hostname==='www.googleapis.com'){
 let data;if(url.pathname.endsWith('/channels'))data={items:[{id:url.searchParams.get('forHandle')}]};else data={items:[{id:url.searchParams.get('pageToken')?'PLsecond':'PLfirst',snippet:{title:url.searchParams.get('pageToken')?'Deuxième':'Première'},contentDetails:{itemCount:12}}],...(url.searchParams.has('pageToken')?{}:{nextPageToken:'next'})};return route.fulfill({json:data});}return route.abort();});
 await page.goto('http://127.0.0.1:8765');await page.locator('.channel-picker').nth(1).waitFor({state:'attached'});
 await page.locator('#deckA .channel-picker summary').click();await page.locator('#deckB .channel-picker summary').click();
 assert.equal(await page.locator('.channel-picker').count(),2);
 await page.locator('#deckA [data-settings]').click();await page.locator('.youtube-settings input').fill('test-key');await page.locator('.youtube-settings button[type=submit]').click();
 await page.locator('#deckA .channel-results option:not([value=""])').nth(1).waitFor({state:'attached'});await page.locator('#deckB .channel-results option:not([value=""])').nth(1).waitFor({state:'attached'});
 await page.locator('#deckA .channel-picker input').fill('Deuxième');assert.equal(await page.locator('#deckA .channel-results option:not([value=""])').count(),1);assert.equal(await page.locator('#deckB .channel-results option:not([value=""])').count(),2);
 await page.locator('#deckA .channel-results').selectOption('PLsecond');assert((await page.locator('#deckA .urlform input').inputValue()).includes('PLsecond'));assert(!(await page.locator('#deckB .urlform input').inputValue()).includes('PLsecond'));assert(await page.locator('#deckA .channel-picker-top select').isEnabled());
 await page.locator('#deckB .channel-picker-top select').selectOption('@multiplelayer');await page.locator('#deckB .channel-results option:not([value=""])').nth(1).waitFor({state:'attached'});
 assert.deepEqual(errors,[]);console.log('PASS: A/B independence, settings, pagination, search, load, channel change.');
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
