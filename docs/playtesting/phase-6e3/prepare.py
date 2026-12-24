"""Build review-only Playwright probes without modifying the regression suite."""
from pathlib import Path
import re
root=Path("artifacts/phase-6e3/probes")
root.mkdir(exist_ok=True,parents=True)
for name in ["phase6c","phase6d","phase6e2","phase6b","newPlayerExperience"]:
    s=Path("tests/"+name+".spec.ts").read_text("utf8").replace("'../src/","'../../../src/").replace("'./","'../../../tests/")
    if name == 'newPlayerExperience':
        (root/(name+'.spec.ts')).write_text(s, encoding='utf8')
        continue
    s=re.sub(r'await page.setViewportSize\(.+?\);','',s)
    s=s.replace("await page.reload(); await enterRun(page);","")
    s=s.replace("await expect(page.locator('.duel-names')).toContainText(/WANDERER/i,{timeout:15000});","""await expect(page.locator('.duel-names')).toContainText(/WANDERER/i,{timeout:15000});
  await page.waitForTimeout(8100);
  await capture(page,'allied');""")
    s=s.replace("await button(page,'NOT YET').click();","await shot(page,'deal');await button(page,'NOT YET').click();")
    s=s.replace("await page.locator('.outcome-continue').click();","""await capture(page,'exhaustion');
  await page.locator('.outcome-continue').waitFor({timeout:10000});
  await capture(page,'victory');
  await page.locator('.outcome-continue').click();
  await capture(page,'chapter');""")
    s=s.replace("await page.screenshot({path:info.outputPath((trial?", "await page.waitForTimeout(280);await page.screenshot({path:info.outputPath((trial?")
    s=s.replace("await page.screenshot({path:info.outputPath('offer-", "await page.waitForTimeout(450);await page.screenshot({path:info.outputPath('offer-")
    if name=="phase6b":
        s=s.replace("test.use({ video: 'on' });","")
    if name=="phase6d":
        s=s.replace("button(page,'SELECT FLAME').first().click()","button(page,'SELECT FLAME').first().click({timeout:12000})")
        s=s.replace("test.use({video:'on'});","test.use({video:process.env.FILM?'on':'off'});")
    (root/(name+".spec.ts")).write_text(s,encoding="utf8")
(root/'capture.spec.ts').write_text(Path(__file__).with_name('capture.ts').read_text("utf8"),encoding="utf8")
s=Path('tests/playerProfileLayout.spec.ts').read_text('utf8').replace("'../server/","'../../../server/").replace('[1024, 320]','[390]').replace('width === 320','width === 390').replace('mobile ? 568','mobile ? 844')
s=s[:s.index('      const footer')] + """      await achievements.click();
      await page.waitForTimeout(400);
      await page.screenshot({path:test.info().outputPath('achievements.png')});
    } finally {await page.close()}
  });
}
"""
(root/'profile.spec.ts').write_text(s,encoding='utf8')
