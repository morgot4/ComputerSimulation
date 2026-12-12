import { test, expect, type Page } from '@playwright/test'
import { example, modes } from '../src/session'
const id = (p: Page, k: string) => p.getByTestId(k)
const field = (p: Page, name: string) => p.getByLabel(name, { exact: true })
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function revision(p: Page, action: () => Promise<unknown>) {
  const before = Number(await p.locator('.lab').getAttribute('data-applied'))
  await action()
  await expect
    .poll(() =>
      p
        .locator('.lab')
        .evaluate(
          (el, before) =>
            Number(el.getAttribute('data-applied')) > before &&
            el.getAttribute('data-revision') === el.getAttribute('data-applied'),
          before,
        ),
    )
    .toBe(true)
}
async function seek(p: Page, t: number) {
  await field(p, 'Такт').fill(String(t))
  await revision(p, () => field(p, 'Такт').press('Enter'))
  await expect(id(p, 'tick')).toHaveText(String(t))
}
const errors: string[] = []
test.beforeEach(async ({ page: p }) => {
  errors.length = 0
  p.on('pageerror', (err) => errors.push(err.message))
  await p.goto('/#lab')
  await expect(id(p, 'tick')).toHaveText('0')
  if ((await field(p, 'Сборка').inputValue()) !== 'bench') await field(p, 'Сборка').selectOption('bench')
})
test.afterEach(() => expect(errors).toEqual([]))
async function change(p: Page) {
  for (const name of ['R', 'G', 'B']) await field(p, 'Код ' + name).fill('0')
  await revision(p, () => button(p, 'Записать пиксель').press('Enter'))
}
test('V12 · keyboard, provenance, repeat and fork', async ({ page: p }) => {
  const sample = example(modes.bench, 'one-pixel-v1', 30, true)
  await id(p, 'channel-G').press('Enter')
  await expect(id(p, 'preview')).toHaveText('0, 0, 0')
  for (const [k, t] of [
    ['send', '1873'],
    ['latch', '2656'],
    ['response', '148816'],
  ] as const) {
    await revision(p, () => id(p, k).press('Enter'))
    await expect(id(p, 'tick')).toHaveText(t)
    if (t === '1873') await expect(id(p, 'target')).toHaveText('0,000000')
    if (t === '2656') await expect(id(p, 'level')).toHaveText('0,000000')
  }
  await expect(id(p, 'level')).toHaveText('0,136450')
  await expect(id(p, 'preview')).toHaveText('208, 103, 0')
  await p.screenshot({ path: '.local/bench.png', fullPage: true })
  await id(p, 'view-trace').press('Enter')
  await expect(p.locator('.trace')).toContainText('1873')
  await expect(p.locator('.trace')).toContainText('Начальный чёрный')
  await button(p, 'К источнику').press('Enter')
  await expect(p.locator('.part b')).toHaveText('Источник')
  await button(p, 'Назад').press('Enter')
  await button(p, 'Ко времени записи').press('Enter')
  await expect(id(p, 'tick')).toHaveText('2656')
  await button(p, 'Назад').press('Enter')
  await button(p, 'Назад').press('Enter')
  await expect(id(p, 'tick')).toHaveText('148816')
  await field(p, 'X').fill('18')
  await field(p, 'X').press('Enter')
  await expect(id(p, 'preview')).toHaveText('0, 0, 0')
  await button(p, 'Назад').press('Enter')
  await change(p)
  await expect(id(p, 'forecast')).toContainText(String(sample.commands[0]!.tick))
  await expect(id(p, 'forecast')).toContainText('977056')
  await id(p, 'channel-R').click()
  await seek(p, 489856)
  await expect(id(p, 'level')).toHaveText('0,964326')
  await seek(p, 974400)
  await expect(p.locator('.wire')).toContainText('f1 / s2')
  await expect(p.locator('.wire')).toContainText('f0 / s1')
  await seek(p, 977056)
  await expect(id(p, 'target')).toHaveText('0,000000')
  await expect(id(p, 'level')).toHaveText('0,998727')
  await seek(p, 148816)
  await seek(p, 977056)
  await expect(id(p, 'level')).toHaveText('0,998727')
  await seek(p, 148816)
  await change(p)
  await expect(p.getByRole('alert')).toContainText('ветвь')
  const parent = await field(p, 'Прогон').inputValue()
  await button(p, 'Создать ветвь').press('Enter')
  await field(p, 'Подсветка').fill('0')
  await button(p, 'Применить B').press('Enter')
  await button(p, '+ такт').press('Enter')
  await expect(id(p, 'preview')).toHaveText('0, 0, 0')
  await expect(id(p, 'input-code')).toHaveText('255 / 255')
  await field(p, 'Прогон').selectOption(parent)
  await expect(id(p, 'level')).toHaveText('0,136450')
})
test('V12 · superseded frames, replacement and invalid input', async ({ page: p }) => {
  await field(p, 'Источник FPS').selectOption('120')
  await seek(p, 148816)
  await change(p)
  await expect(id(p, 'forecast')).toContainText('243600')
  await expect(id(p, 'forecast')).toContainText('489856')
  await seek(p, 243600)
  await expect(p.locator('.wire')).toContainText('464, 262')
  await seek(p, 489856)
  await id(p, 'view-trace').click()
  await expect(p.locator('.frame').filter({ hasText: 'f1' })).toContainText('Вытеснен')
  await expect(p.locator('.wire')).toContainText('f2 / s1')
  await field(p, 'Код G').fill('256')
  await button(p, 'Записать пиксель').click()
  await expect(p.getByRole('alert')).toContainText('255')
  await expect(id(p, 'tick')).toHaveText('489856')
  await field(p, 'Скорость').selectOption('0.01')
  await button(p, 'Пуск').click()
  await expect(id(p, 'tick')).not.toHaveText('489856')
  await button(p, 'Пауза').click()
})
test('rounding threshold and exact B', async ({ page: p }) => {
  await field(p, 'Подсветка').fill('0.5371118178270282')
  await button(p, 'Применить B').click()
  await seek(p, 489860)
  await expect(id(p, 'preview')).toHaveText(/^19[01],/)
})
test.describe('narrow DPR2', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  test('map edges, keyboard and address', async ({ page: p }) => {
    const canvas = id(p, 'map')
    await canvas.scrollIntoViewIfNeeded()
    const b = (await canvas.boundingBox())!
    for (const x of [0, 799])
      for (const y of [0, 479]) {
        await p.mouse.click(b.x + ((x + 0.5) * b.width) / 800, b.y + ((y + 0.5) * b.height) / 480)
        await expect(field(p, 'X')).toHaveValue(String(x))
        await expect(field(p, 'Y')).toHaveValue(String(y))
      }
    await canvas.press('ArrowLeft')
    await expect(field(p, 'X')).toHaveValue('798')
    await expect
      .poll(() => p.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(390)
    await p.screenshot({ path: '.local/narrow.png', fullPage: true })
  })
})

test('V12 · corners, centre and recorded RGB bytes on desktop', async ({ page: p }) => {
  await seek(p, 148816)
  const map = id(p, 'map')
  const box = (await map.boundingBox())!
  for (const [x, y] of [
    [0, 0],
    [799, 0],
    [0, 479],
    [799, 479],
    [17, 2],
  ] as const) {
    await p.mouse.click(box.x + ((x + 0.5) * box.width) / 800, box.y + ((y + 0.5) * box.height) / 480)
    await expect(field(p, 'X')).toHaveValue(String(x))
    await expect(field(p, 'Y')).toHaveValue(String(y))
  }
  expect(
    await map.evaluate((el) =>
      Array.from((el as HTMLCanvasElement).getContext('2d')!.getImageData(17, 2, 1, 1).data),
    ),
  ).toEqual([255, 128, 0, 255])
})
