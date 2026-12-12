import { test, expect } from '@playwright/test'
test('UI · measured seek to committed revision over 10 s', async ({ page }) => {
  test.setTimeout(120000)
  await page.goto('/#lab')
  const select = page.getByLabel('Сборка', { exact: true })
  await select.selectOption('bench')
  const result = await page.evaluate(async () => {
    const root = document.querySelector<HTMLElement>('.lab')!
    const field = document.querySelector<HTMLInputElement>('input[aria-label="Такт"]')!
    const ms: number[][] = []
    for (let i = 0; i < 4; i++) {
      const values: number[] = []
      for (let tenth = 0; tenth <= 100; tenth++) {
        const tick = String(2923200 * tenth)
        const revision = root.dataset.applied
        const start = performance.now()
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, tick)
        field.dispatchEvent(new Event('input', { bubbles: true }))
        await Promise.resolve()
        field.form!.requestSubmit()
        await new Promise(requestAnimationFrame)
        if (
          root.dataset.revision === revision ||
          root.dataset.applied !== root.dataset.revision ||
          document.querySelector('[data-testid=tick]')!.textContent !== tick
        )
          throw Error('revision ' + tick)
        if (tenth > 0) values.push(performance.now() - start)
      }
      if (i) ms.push(values.sort((a, b) => a - b))
    }
    return ms.map((v) => [v[49], v[94], v[99]])
  })
  expect(result).toHaveLength(3)
  console.log('Chrome', page.context().browser()?.version(), 'p50/p95/max ms', result)
})
