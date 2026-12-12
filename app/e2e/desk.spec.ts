import { test, expect, type Page } from '@playwright/test'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const field = (p: Page, name: string) => p.getByLabel(name, { exact: true })
test('M01–M03 · real WebGL, camera, address, assembly and restore', async ({ page: p }) => {
  const errors: string[] = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.on('console', (msg) => {
    if (msg.type() === 'error') console.log(msg.text())
  })
  await p.goto('/#lab')
  const canvas = p.locator('.scene canvas')
  await expect(canvas).toHaveAttribute('data-assembly', 'closed', { timeout: 15000 })
  const matrix = await canvas.getAttribute('data-positions')
  expect(matrix).toBeTruthy()
  expect(await canvas.evaluate((c) => !!(c as HTMLCanvasElement).getContext('webgl2'))).toBe(true)
  await p.screenshot({ path: '.local/desk.png' })
  await p.getByTestId('send').click()
  await expect(p.getByTestId('tick')).toHaveText('5517')
  await p.getByTestId('latch').click()
  await expect(p.getByTestId('tick')).toHaveText('8060')
  await p.getByTestId('response').click()
  await expect(p.getByTestId('tick')).toHaveText('2450060')
  await expect(p.getByTestId('preview')).toHaveText('208, 103, 0')
  for (let i = 0; i < 2; i++) {
    await button(p, 'Разобрать').click()
    await expect(canvas).toHaveAttribute('data-assembly', 'open', { timeout: 12000 })
    expect(await canvas.getAttribute('data-positions')).not.toBe(matrix)
    if (!i) {
      await p.screenshot({ path: '.local/open.png' })
      await p.getByTestId('view-grid').click()
      await button(p, 'Назад').click()
      await expect(canvas).toHaveAttribute('data-assembly', 'open')
    }
    await button(p, 'Собрать').click()
    await expect(canvas).toHaveAttribute('data-assembly', 'closed', { timeout: 12000 })
    await expect(canvas).toHaveAttribute('data-positions', matrix!)
  }
  await expect(p.getByTestId('level')).toHaveText('0,136450')
  const box = (await canvas.boundingBox())!
  const old = await canvas.getAttribute('data-center')
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width / 2 - 36, box.y + box.height / 2 + 8, { steps: 5 })
  await p.mouse.up()
  await expect(canvas).not.toHaveAttribute('data-center', old!)
  const [x, y] = (await canvas.getAttribute('data-center'))!.split(',').map(Number)
  await p.mouse.click(box.x + x! * box.width, box.y + y! * box.height)
  await expect(field(p, 'X')).toHaveValue('1280')
  await expect(field(p, 'Y')).toHaveValue('720')
  await canvas.evaluate((el) => {
    const ext = (el as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!
    ;(window as any).ext = ext
    ext.loseContext()
  })
  await expect(p.locator('.lost')).toBeVisible()
  expect(await p.locator('.lab').getAttribute('data-applied')).toBeNull()
  await p.evaluate(() => (window as any).ext.restoreContext())
  await expect(p.locator('.lost')).toHaveCount(0)
  await expect
    .poll(() => canvas.evaluate((el) => !(el as HTMLCanvasElement).getContext('webgl2')!.isContextLost()))
    .toBe(true)
  await expect(p.getByTestId('tick')).toHaveText('2450060')
  await expect(p.locator('.lab')).toHaveAttribute(
    'data-applied',
    (await p.locator('.lab').getAttribute('data-revision'))!,
  )
  await p.getByTestId('view-circuit').click()
  await p.getByTestId('path-power').click()
  await p.getByTestId('path-data').click()
  await p.getByTestId('view-optics').click()
  await button(p, 'TFT и RC').click()
  await expect(p.getByTestId('rc-fraction')).toBeVisible()
  await expect(field(p, 'X')).toHaveValue('1280')
  expect(errors).toEqual([])
})
test('M01 · fallback when GPU unavailable', async ({ page: p }) => {
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      return type.startsWith('webgl') ? null : Reflect.apply(get, this, [type, ...args])
    } as typeof get
  })
  await p.goto('/#lab')
  await button(p, 'Открыть карту 2D').click()
  await expect(p.getByTestId('map')).toBeVisible()
  await p.getByTestId('response').click()
  await expect(p.getByTestId('preview')).toHaveText('208, 103, 0')
})
