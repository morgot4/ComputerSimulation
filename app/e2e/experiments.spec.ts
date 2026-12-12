import { test, expect } from '@playwright/test'
test('M04 · diagnostic texture, gradient, template and RC', async ({ page: p }) => {
  await p.goto('/#lab')
  const field = (name: string) => p.getByLabel(name, { exact: true })
  const canvas = p.locator('.scene canvas')
  await expect(canvas).toHaveAttribute('data-assembly', 'closed')
  await field('Изображение').selectOption('gradient')
  await expect(field('X')).toHaveValue('1280')
  await expect(field('Y')).toHaveValue('720')
  await expect(p.getByTestId('input-code')).toHaveText('127 / 255')
  await expect(canvas).toHaveAttribute(
    'data-revision',
    (await p.locator('.lab').getAttribute('data-revision'))!,
  )
  const picture = await p.screenshot({ path: '.local/gradient.png' })
  const colors = await p.evaluate(async (png) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + png
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    const el = document.querySelector<HTMLCanvasElement>('.scene canvas')!
    const rect = el.getBoundingClientRect()
    const [x, y] = el.dataset.center!.split(',').map(Number)
    const read = (dx: number, dy: number) =>
      Array.from(
        ctx.getImageData(rect.x + x! * rect.width + dx, rect.y + y! * rect.height + dy, 1, 1).data,
      )
    return [read(-52, -38), read(52, 38)]
  }, picture.toString('base64'))
  expect(colors[0]![0]!).toBeLessThan(colors[1]![0]!)
  expect(colors[0]![1]!).toBeGreaterThan(colors[1]![1]!)
  expect(colors[1]![2]!).toBeGreaterThan(80)
  await field('Изображение').selectOption('triangle')
  await expect(p.getByTestId('input-code')).toHaveText('128 / 255')
  await p.getByTestId('view-grid').click()
  await expect(p.locator('.pixelgrid button')).toHaveCount(81)
  await p.getByTestId('view-cell').click()
  await p.getByRole('button', { name: 'Исследовать TFT и оптику' }).click()
  await p.getByRole('button', { name: 'TFT и RC' }).click()
  await expect(p.getByTestId('rc-fraction')).toContainText('63,21')
})
test('M05 · lesson and identical manual commands on Dell', async ({ page: p }) => {
  await p.goto('/#lab')
  const button = (name: string) => p.getByRole('button', { name, exact: true })
  await button('Урок').click()
  const next = p.getByTestId('next')
  const state = () =>
    p
      .locator('[data-testid=tick], [data-testid=preview], [data-testid=level], [data-testid=target]')
      .allTextContents()
  const values = []
  for (let i = 0; i < 6; i++) {
    await next.click()
    values.push(await state())
  }
  await expect(p.getByTestId('tick')).toHaveText('8148060')
  await next.click()
  await expect(p.locator('.trace')).toContainText('s2/y2/latch')
  await next.click()
  await p.getByLabel('Отклик', { exact: true }).selectOption('2')
  await p.getByLabel('Отклик', { exact: true }).selectOption('5')
  await p.getByTestId('view-map').click()
  for (const [i, key] of ['send', 'latch', 'response', 'input', 'latch', 'latch'].entries()) {
    if (key === 'input') {
      for (const c of 'RGB') await p.getByLabel('Код ' + c, { exact: true }).fill('0')
      await button('Записать пиксель').click()
    } else await p.getByTestId(key).click()
    expect(await state()).toEqual(values[i])
  }
})
test('M05 · visibility change does not add hidden time', async ({ page: p }) => {
  await p.clock.install()
  await p.goto('/#lab')
  await p.getByLabel('Сборка', { exact: true }).selectOption('bench')
  await p.getByRole('button', { name: 'Пуск' }).click()
  await p.clock.runFor(90)
  const hide = (value: boolean) =>
    p.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, value)
  await hide(true)
  const tick = () => p.getByTestId('tick').textContent()
  const before = await tick()
  await p.clock.fastForward(5000)
  expect(await tick()).toEqual(before)
  await hide(false)
  await p.clock.runFor(32)
  expect(Number(await tick()) - Number(before)).toBeLessThan(110000)
})
