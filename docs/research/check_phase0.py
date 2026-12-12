"""Численные контрпримеры Phase 0. Стандартная библиотека, без приложения и файлов.

Запуск из корня: python docs/research/check_phase0.py
H03 — цифровые поля первого DTD для родственной платы (см. SOURCES.md).
Синтетический режим, выбор кадра и аналитическая модель — SIMULATION_ENGINE.md.
"""

from decimal import Decimal as D, getcontext
from fractions import Fraction
from math import exp, floor, isclose
from random import Random
import unittest

CLOCK, LINE, HEIGHT = 29_232_000, 928, 525
PERIOD = LINE * HEIGHT
TAU = CLOCK // 200


def target(code):
    u = code / 255
    return u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4


def preview(v):
    u = 12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055
    return floor(255 * u + 0.5)


class PhaseZero(unittest.TestCase):
    def test_related_board_is_not_60_hz(self):
        # H03, DTD bytes 0..11. V8, drm_mode_detailed.
        d = bytes.fromhex("80 0C 20 80 30 E0 2D 10 28 30 D3 00")
        hz = int.from_bytes(d[:2], "little") * 10_000
        width, hblank = d[2] + (d[4] >> 4) * 256, d[3] + (d[4] & 15) * 256
        height, vblank = d[5] + (d[7] >> 4) * 256, d[6] + (d[7] & 15) * 256
        self.assertEqual(d[11], 0)  # high bits of sync fields in this example
        hp, hs, vp, vs = d[8], d[9], d[10] >> 4, d[10] & 15
        self.assertEqual((width, hp, hs, hblank - hp - hs), (800, 40, 48, 40))
        self.assertEqual((height, vp, vs, vblank - vp - vs), (480, 13, 3, 29))
        self.assertEqual((width + hblank, height + vblank), (LINE, HEIGHT))
        self.assertEqual(hz, 32_000_000)
        self.assertAlmostEqual(hz / PERIOD, 65.68144499, places=7)
        self.assertEqual(Fraction(CLOCK, PERIOD), 60)
        self.assertNotEqual(CLOCK % 10_000, 0)  # not exactly encodable as this EDID DTD

    def test_raster(self):
        self.assertEqual((PERIOD, TAU), (487_200, 146_160))
        self.assertEqual(3 * (2 * 800 + 17), 4851)
        self.assertEqual((2 * LINE + 17, 2 * LINE + 800), (1873, 2656))
        self.assertEqual(479 * LINE + 800, 445_312)
        self.assertEqual(480 * LINE, 445_440)
        self.assertEqual(2656 + TAU, 148_816)
        self.assertEqual((PERIOD + 2656, 2 * PERIOD + 2656), (489_856, 977_056))
        self.assertEqual(divmod(CLOCK // 120, LINE), (262, 464))
        self.assertEqual(sum(t % LINE < 800 and t // LINE < 480 for t in range(PERIOD)), 384_000)

    def test_qhd_raster(self):
        # N01, N05. Согласование вторичного тайминга с паспортной строкой.
        clock, line, rows = 488_400_000, sum((2560, 48, 32, 110)), sum((1440, 26, 8, 6))
        period, latch = line * rows, 2 * line + 2560
        self.assertEqual((Fraction(clock, line), Fraction(clock, period)), (177_600, 120))
        self.assertEqual((period, period - 2560 * 1440), (4_070_000, 383_600))
        self.assertEqual(3 * (2 * 2560 + 17), 15411)
        self.assertEqual((2 * line + 17, latch, latch + clock // 200), (5517, 8060, 2_450_060))
        self.assertEqual((1439 * line + 2560, 1440 * line), (3_959_810, 3_960_000))
        self.assertEqual((period + latch, 2 * period + latch), (4_078_060, 8_148_060))
        self.assertEqual([i * period * 60 // clock for i in range(4)], [0, 0, 1, 1])
        self.assertAlmostEqual(1 - exp(-period * 200 / clock), 0.811124397162438, places=14)
        self.assertAlmostEqual(1 - exp(-period * 400 / clock), 0.9643260066527476, places=14)
        self.assertGreater(10 * clock, 2**32 - 1)
        self.assertEqual(2560 * 1440 * 3 * 8 / 2**20, 84.375)

    def test_neighbor_and_repeated_row(self):
        # Две точки одной строки. До запроса у второй точки нет наблюдателя.
        codes, anchors, last = (128, 255), (0.0, 0.0), 0
        for t, new in [(PERIOD, (129, 255)), (2 * PERIOD, (129, 255))]:
            if new != codes:
                k = exp(-(t - last) / TAU)
                anchors = tuple(target(c) + (a - target(c)) * k
                                for c, a in zip(codes, anchors))
                last, codes = t, new
        self.assertEqual(last, PERIOD)
        t = 2 * PERIOD + TAU
        late = [target(c) + (a - target(c)) * exp(-(t - last) / TAU)
                for c, a in zip(codes, anchors)]
        # Независимая сумма вкладов двух интервалов и непрерывный переход соседа.
        tail = exp(-(t - PERIOD) / TAU)
        expected = target(128) * (tail - exp(-t / TAU)) + target(129) * (1 - tail)
        self.assertLess(abs(late[0] - expected), 1e-12)
        self.assertLess(abs(late[1] - (1 - exp(-t / TAU))), 1e-12)

    def test_latest_ready(self):
        for fps, wanted in [(30, [0, 0, 1, 1]), (60, [0, 1, 2, 3]), (120, [0, 2, 4, 6])]:
            ready = [Fraction(k * CLOCK, fps) for k in range(10)]
            selected = [max(i for i, t in enumerate(ready) if t <= scan * PERIOD) for scan in range(4)]
            self.assertEqual(selected, wanted)

    def test_color(self):
        lut = [target(i) for i in range(256)]
        self.assertTrue(all(a < b for a, b in zip(lut, lut[1:])))
        self.assertEqual([preview(v) for v in lut], list(range(256)))
        values = [target(i) * (1 - exp(-1)) for i in (255, 128, 0)]
        self.assertAlmostEqual(values[0], 0.6321205588285577, places=14)
        self.assertAlmostEqual(values[1], 0.1364498599610099, places=14)
        self.assertEqual([preview(v) for v in values], [208, 103, 0])
        # Контрпример Q0. При близости к порогу проверяем уровень до округления.
        b = 0.5371118178270282
        whole = 1 - exp(-(PERIOD + 4) / TAU)
        split = 1 + ((1 - exp(-PERIOD / TAU)) - 1) * exp(-4 / TAU)
        cutoff = target(190.5)
        self.assertLess(abs(whole - split), 1e-12)
        for level in (whole, split):
            self.assertLess(abs(b * level - cutoff), 1e-12)
            self.assertIn(preview(b * level), (190, 191))
        self.assertEqual((preview(cutoff - 1e-12), preview(cutoff + 1e-12)), (190, 191))

    def test_skipping_repeated_targets(self):
        # Один канал. Рекурсия на каждой строке в Decimal и опора только
        # при изменении цели в double. Проверяем также промежутки между записями.
        getcontext().prec = 38
        rng = Random(2232)
        exact, anchor, code, last = D(0), 0.0, 0, 0
        decay = (-D(PERIOD) / TAU).exp()
        for n in range(1000):
            t = n * PERIOD
            next_code = rng.randrange(256) if n % 7 == 0 else code
            if next_code != code:
                anchor = target(code) + (anchor - target(code)) * exp(-(t - last) / TAU)
                last, code = t, next_code
            a = D(str(target(code)))
            for dt in (0, 1, TAU, PERIOD - 1):
                expected = a + (exact - a) * (-D(dt) / TAU).exp()
                observed = target(code) + (anchor - target(code)) * exp(-(t + dt - last) / TAU)
                self.assertTrue(isclose(float(expected), observed, rel_tol=0, abs_tol=1e-12))
            exact = a + (exact - a) * decay


if __name__ == "__main__":
    unittest.main(verbosity=2)
