// Isolated guest only. No account sign-in, production note or ranked submission.
const { chromium, expect } = require('@playwright/test')
const url = 'https://rollcallinferno.com'
const output = 'artifacts/phase-7g1'
async function smoke(){
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await browser.newPage({viewport:{width:390,height:844}})
    p.setDefaultTimeout(20000)
    const errors = []
    p.on('pageerror', e => errors.push(e.name))
    p.on('console', m => { if(m.type()==='error') errors.push(m.text().slice(0,70)) })
    const state = () => p.evaluate(async () => {
      const db = await new Promise((resolve,reject)=>{
        const r = indexedDB.open('roll-call-runs-guest')
        r.onsuccess = () => resolve(r.result)
        r.onerror = () => reject(r.error)
      })
      try {
        return await new Promise((resolve,reject)=>{
          const r = db.transaction('sessions').objectStore('sessions').get('normal')
          r.onsuccess = () => {
            const s = r.result.state
            resolve([s.rulesRevision,s.nextActionId,s.round,String(s.score)])
          }
          r.onerror = () => reject(r.error)
        })
      } finally { db.close() }
    })
    const guest = p.getByRole('link',{name:'Play as Guest on this device'})
    for(const path of ['/camp-review?pilot&reset','/pixel-lab','/battle-lab','/']){
      await p.goto(url+path)
      await expect(guest).toBeVisible()
    }
    const build = await p.locator('html').getAttribute('data-build')
    console.log('Release',build,await p.locator('script[type=module]').first().getAttribute('src'))
    expect([process.argv[2]?.slice(0,12),'7g1']).toContain(build)
    const session=await p.request.get(url+'/api/account/session')
    expect(session.ok()).toBe(true)
    expect((await session.json()).configured).toBe(true)
    await guest.click()
    await p.getByRole('button',{name:'FREE PLAY',exact:true}).click()
    await expect(p.locator('body')).toHaveAttribute('data-campaign-art','hybrid')
    await expect(p.locator('.fire-title .landing-inferno svg')).toHaveCount(7)
    await p.getByTestId('run-map-track').waitFor()
    await p.screenshot({path:output+'/departure.png'})
    await expect(p.locator('[data-rive-surface-ready=true]')).toHaveCount(5,{timeout:20000})
    await expect(p.locator('.die-selection-target').first()).toBeEnabled()
    const before=await state()
    expect(before[0]).toBe(34)
    await p.getByTestId('scorecard-row-chance').click()
    await p.getByTestId('play-action').click()
    await expect.poll(async()=> (await state())[1]).toBeGreaterThan(before[1])
    const played=await state()
    await p.reload()
    await p.getByRole('button',{name:/^Continue Free Play/}).click()
    await p.getByTestId('play-action').waitFor()
    expect(await state()).toEqual(played)
    console.log({before,played,errors})
    expect(errors).toEqual([])
  } finally { await browser.close() }
}
smoke().catch(e=>{ console.error(e.message.slice(0,450)); process.exitCode=1 })
