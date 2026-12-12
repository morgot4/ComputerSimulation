# Реестр источников

Срез исследования 12 декабря 2026 г. ID обозначает основание утверждения. Несколько ID могут ссылаться на один источник в разных контекстах, например S39 и V6. Ссылки на разделы и страницы стоят и в тематических документах. Для следующих ревизий сначала идентифицировать поставщика, модель, исполнение, документ и дату, затем оценить область применимости. Для документа по ветке master или latest при переносе чисел и API в код закрепить доступную редакцию, идентификатор коммита или контрольную сумму. Проверять расхождения с предыдущей редакцией.

**Проектные основания.** [AGENTS.md](../AGENTS.md), [концепция](PROJECT_VISION.md) и уточнение автора для Phase 0 ограничивали ту сессию проектированием. В [карте знаний](KNOWLEDGE_MAP.md) приведены прямые пути L1–L4 и T1, T2, T3, T4, T7a, T7b, T8, страницы и различия. Локальные задания и слайды подтверждают состав курса. Заявления об опыте берутся отдельно из §2 концепции. [Семь вычислительных проверок](research/check_phase0.py) фиксируют воспроизводимые следствия принятых моделей.

## Основания реализации Phase 1

- Сборка bench использует H01/H02/H06 и ограничения H04. H05 — технический референс. Версия H03 не задаёт частоты учебного опыта. Для desk используем N01 и N03, отдельные интервалы из N05. Ключи и привязки в [каталоге](../app/src/catalog/index.ts).
- Относительный свет и кодирование опираются на P05 и ограниченную аппроксимацию P12. Пояснение TFT и RC использует P01 и P11. Дополнительные τ, формы градиента и треугольника, очертания моделей, цвет материалов и размещение на столе выбраны для обучения. Для параметров реального экземпляра эти допущения непригодны.
- Собственные данные проверок — [условия и методика](research/PHASE_1_VALIDATION.md), [итоговые замеры](research/phase1-bench.json) и [независимое ревью](../.agent/sessions/review/PHASE_1.md). Точные версии инструментов закреплены в [lock-файле](../app/pnpm-lock.yaml). Геометрия генерируется из примитивов. Сторонние модели и текстуры не загружались. Пиктограммы интерфейса взяты из [Lucide](https://lucide.dev/license).

## H · аппаратура

Подробная привязка узлов и противоречий в [исследовании монитора](devices/monitor/RESEARCH.md). H05 дополнительно читался по [копии той же редакции](https://datasheet.ersaelectronics.com/static/datasheets/adafruit/adafruit-2110.pdf) из-за трудностей извлечения таблиц. H06 связан с [репозиторием схемы и платы](https://github.com/adafruit/Adafruit-5-HDMI-Backpack-PCB). Серийный номер и заводской EDID экземпляра отсутствуют.

| Источник и локатор | Для чего использован |
|---|---|
| [H01 · Adafruit, Description и Technical Details](https://www.adafruit.com/product/2232) | Изделие 2232, история ревизий, фото, отсутствие скалера |
| [H02 · Adafruit, Overview, Pinouts, Raspberry Pi Config, Downloads](https://learn.adafruit.com/adafruit-5-800x480-tft-hdmi-monitor-touchscreen-backpack?view=all) | Семейство, конфигурация источника, назначение контактов. [Раздел Downloads](https://learn.adafruit.com/adafruit-5-800x480-tft-hdmi-monitor-touchscreen-backpack/downloads) |
| [H03 · Adafruit, Editing the EDID, пример 800×480](https://learn.adafruit.com/adafruit-tfp401-hdmi-slash-dvi-decoder-to-40-pin-ttl-display/editing-the-edid) | Образец для TFP401 Breakout. Чужой EDID, тест декодирования |
| [H04 · TI SLDS120H, §§1, 3, 9](https://www.ti.com/lit/ds/symlink/tfp401a.pdf) | TFP401x Rev. H, также §§6–7.7. Режимы выхода, ограничения DE и фронтов |
| [H05 · On Tat, стр. 7](https://cdn-shop.adafruit.com/datasheets/KD50G21-40NT-A1.pdf#page=7) | KD50G21-40NT-A1 Rev. A, также с. 5, 9–15. Панель-референс |
| [H06 · схемы EAGLE](https://github.com/adafruit/Adafruit-5-HDMI-Backpack-PCB/blob/master/Adafruit%205in%20HDMI%20Backpack.sch) | Файл .sch сборки Micro-USB в [репозитории Adafruit](https://github.com/adafruit/Adafruit-5-HDMI-Backpack-PCB). Состав и сети, соответствие партиям не доказано |
| [H07 · DDWG, DVI 1.0, стр. 23–32, копия у Analog Devices](https://ez.analog.com/cfs-file/__key/communityserver-discussions-components-files/331/DVI_2D00_1.0_5F00_specs.pdf#page=23) | DVI 1.0, управляющие периоды и TMDS. Копия документа DDWG |
| [H08 · Linux fbdev, EDID, макросы PIXEL_CLOCK, H_ACTIVE, H_SYNC_OFFSET и V_SYNC_WIDTH](https://github.com/torvalds/linux/blob/master/drivers/video/fbdev/edid.h) | Открытая реализация разбора полей, не нормативный текст VESA |
| [H09 · onsemi FAN5333B, стр. 7–8](https://www.onsemi.com/download/data-sheet/pdf/fan5333b-d.pdf#page=8) | Повышающий преобразователь, управление подсветкой |
| [H10 · Service Manual Rev. 1.0, §§7–10](https://service.agneovo.com/pdf/servicemanual/U-17_service_manual.pdf#page=27) | AG Neovo U-17, также §§3–4, 13. Схемы и BOM |
| [H11 · AUO v1.2, копия, стр. 5](https://www.beyondinfinite.com/lcd/Library/Auo/M170EG01-VG.pdf#page=5) | M170EG01 VG, LVDS и Hi-FRC. Копия документа AUO |
| [H12 · User’s Guide, Monitor specifications](https://dl.dell.com/manuals/all-products/esuprt_electronics_accessories/esuprt_electronics_accessories_monitor/esuprt_monitor_p_series/dell-p2419h-monitor_user%27s-guide_en-us.pdf#page=14) | Dell P2419H, интерфейсы и частоты |
| [H13 · TPV, стр. 4–5](https://dl.dell.com/manuals/all-products/esuprt_electronics_accessories/esuprt_electronics_accessories_monitor/esuprt_monitor_p_series/dell-p2419h-monitor_user%27s-guide8_en-us.pdf#page=4) | Dell P2419H, сборка TPV |
| [H14 · Qisda, S4–S13](https://dl.dell.com/manuals/all-products/esuprt_electronics_accessories/esuprt_electronics_accessories_monitor/esuprt_monitor_p_series/dell-p2419h-monitor_user%27s-guide3_en-us.pdf#page=2) | Dell P2419H, фотографии варианта Qisda |
| [H15 · Himax HX8264-D02 V02, стр. 5–6](https://support.newhavendisplay.com/hc/en-us/article_attachments/4414517807639#page=5) | Столбцы, также с. 15, 21, 30. Возможный режим ЦАП, применение не установлено |
| [H16 · HX8664-B, предварительная редакция, стр. 2–5](https://support.newhavendisplay.com/hc/en-us/article_attachments/4414519330967#page=3) | Управление затворами, возможности семейства |
| [H17 · Shenzhen ChengHao, A1 от 27.03.2015, стр. 1–2, 4, 6, 10](https://cdn-shop.adafruit.com/product-files/1680/Datasheet.pdf#page=6) | Другая публикация для такой же маркировки, исключена из профиля |
| [H18 · User’s Guide, стр. 13–15](https://dl.dell.com/manuals/all-products/esuprt_electronics_accessories/esuprt_electronics_accessories_monitors/dell-e2420h-monitor_user%27s-guide_en-us.pdf#page=13) | Dell E2420H и E2420HS, различие входов |
| [H19 · Simplified Service Manual, стр. 4–6](https://dl.dell.com/manuals/all-products/esuprt_electronics_accessories/esuprt_electronics_accessories_monitor/esuprt_monitor_e_series/dell-e2420h-monitor_user%27s-guide4_en-us.pdf#page=5) | Dell E2420H, соединения и компоновка |

## P · физика, оптика и цвет

Уравнения и границы переноса между устройствами в [MODEL_ACCURACY](MODEL_ACCURACY.md). Измерения в статьях принадлежат их авторам и их приборам.

| Источник и локатор | Для чего использован |
|---|---|
| [P01 · TI SSAY003, с. 5–8, рис. 2–5](https://www.ti.com/lit/wp/ssay003/ssay003.pdf#page=5) | Адресация TFT, функциональные блоки |
| [P02 · TI LM6584, SNOSA44C, с. 14–18, VCOM Driver, Gamma Buffer](https://www.ti.com/lit/ds/symlink/lm6584.pdf#page=14) | Полярность, опоры и VCOM, пример другой схемы |
| [P03 · Chen et al., 2018, раздел Device configurations and operation principles, рис. 1–2](https://pmc.ncbi.nlm.nih.gov/articles/PMC6060049/) | Обзор LCD/OLED и режимов ячейки |
| [P04 · Elze и Tanner, 2012, Backlight, Motion Blur, рис. 4–10](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0044048) | Измерения зависимости от перехода и подсветки |
| [P05 · W3C CSS Color 4, §§10.2–10.3, Sample Code for Color Conversions](https://www.w3.org/TR/css-color-4/) | Математика sRGB и §11.3 для относительного Y. [Проект рекомендации от 07.12.2026](https://www.w3.org/TR/2026/CRD-css-color-4-20261207/) |
| [P06 · Scientific Reports 12, 3340, формула 2 и рис. 2](https://www.nature.com/articles/s41598-022-07182-8) | Фазовый элемент, условный оптический опыт |
| [P07 · Kim et al., 2016, Methods и рис. 2–3, 8](https://www.nature.com/articles/srep35254) | Детальная модель IPS и область её применимости |
| [P08 · CIE 1931, наблюдатель 2°, таблица с шагом 1 нм](https://cie.co.at/datatable/cie-1931-colour-matching-functions-2-degree-observer) | Функции сложения цветов стандартного наблюдателя |
| [P09 · открытая аннотация ISO/CIE 11664-3:2019](https://cie.co.at/publications/colorimetry-part-3-cie-tristimulus-values-2) | Границы спектральной сетки. Полный текст не использован |
| [P10 · CIE TN 002:2014, формула 2](https://files.cie.co.at/756_CIE_TN_002-2014.pdf#page=6) | Фотометрическая нормировка |
| [P11 · MIT 6.200, RC Circuits Primer, §§1–4](https://circuits.mit.edu/F25/psets/04/rc_tutorial) | Решение уравнения первого порядка |
| [P12 · Hallum и Cloherty, 2021, формулы 4–5 и рис. 8](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0248180) | Измерение и границы экспоненциального приближения |

## S · исполнение, технологии и взаимодействие

Сопоставление вариантов в [исследовании программной архитектуры](research/SOFTWARE.md). S01, S29, S30 — научные работы. Стандарты и документация продуктов обосновывают возможности и ограничения. Производительность нашего сценария пока не измерена.

| Источник и локатор | Для чего использован |
|---|---|
| [S01 · Lee и Sangiovanni-Vincentelli, IEEE TCAD, 1998, стр. 1223](https://ptolemy.berkeley.edu/publications/papers/98/framework/ieeeVersion.pdf#page=7) | Метки одновременных событий |
| [S02 · OMNeT++, cEvent, Description](https://doc.omnetpp.org/api/classomnetpp_1_1cEvent.html) | Упорядочение очереди |
| [S03 · FMI 3.0.2, §§ 2.2.8, 4, 5](https://fmi-standard.org/docs/3.0.2/) | Границы локальных решателей |
| [S04 · WHATWG HTML, Update the rendering / Rendering opportunities](https://html.spec.whatwg.org/multipage/webappapis.html#update-the-rendering) | Возможности перерисовки браузера |
| [S05 · W3C PROV-DM, §§ 2.1.1–2.1.2](https://www.w3.org/TR/prov-dm/#section-prov-overview) | Использование данных и действительный вклад, также §5.2 |
| [S06 · ECMA-262, SerializeJSONProperty](https://tc39.es/ecma262/multipage/structured-data.html#sec-serializejsonproperty) | Формат записи bigint |
| [S07 · ECMA-262, Math.exp](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-math.exp) | Ограничения численной переносимости |
| [S08 · Three.js WebGLRenderer, введение](https://threejs.org/docs/pages/WebGLRenderer.html) | Базовый WebGL 2 |
| [S09 · Babylon.js Specifications, Rendering, Tools, Importers](https://www.babylonjs.com/specifications/) | Альтернативный движок для браузера |
| [S10 · Exporting for the Web, WebGL version](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html) | Веб-экспорт Godot |
| [S11 · Technical limitations, Multithreading support](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-technical-overview.html) | Unity 6000.0, ограничения Web |
| [S12 · Epic, Overview of Pixel Streaming, How It Works](https://dev.epicgames.com/documentation/en-us/unreal-engine/overview-of-pixel-streaming-in-unreal-engine) | Вариант стриминга Unreal |
| [S13 · Khronos, Devices and Queues, vkGetDeviceQueue](https://docs.vulkan.org/spec/latest/chapters/devsandqueues.html#vkGetDeviceQueue) | Нативные очереди устройств |
| [S14 · W3C WebGPU, §10.2 GPUComputePipeline](https://www.w3.org/TR/webgpu/#gpucomputepipeline) | Будущий compute |
| [S15 · Three.js WebGPURenderer, описание и раздел о переносе материалов](https://threejs.org/manual/pages/webgpurenderer.html) | Ограничения переноса на WebGPU |
| [S16 · Installation, Warning](https://r3f.docs.pmnd.rs/getting-started/installation) | Совместимость React и Fiber |
| [S17 · TypeScript Handbook, Type Assertions](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions) | Проверка входов во время работы |
| [S18 · Vite, TypeScript](https://vite.dev/guide/features.html#typescript) | Отдельный контроль типов |
| [S19 · React, useSyncExternalStore, Parameters и Caveats](https://react.dev/reference/react/useSyncExternalStore) | Неизменяемые снимки |
| [S20 · R3F, Performance pitfalls, Avoid setState in loops](https://r3f.docs.pmnd.rs/advanced/pitfalls) | Частые изменения представления |
| [S21 · R3F, Scaling performance, Triggering manual frames](https://r3f.docs.pmnd.rs/advanced/scaling-performance) | Обновление по требованию |
| [S22 · WHATWG HTML, Transferable objects, StructuredSerializeWithTransfer](https://html.spec.whatwg.org/multipage/structured-data.html#structuredserializewithtransfer) | Владение передаваемыми буферами |
| [S23 · Three.js Raycaster, Intersection](https://threejs.org/docs/pages/Raycaster.html) | Координаты пересечения |
| [S24 · Three.js DataTexture, Constructor и Properties](https://threejs.org/docs/pages/DataTexture.html) | Настройки текстуры |
| [S25 · Three.js, Color Management, Input / Working / Output color space](https://threejs.org/manual/pages/color-management.html) | Линейное рабочее пространство |
| [S26 · R3F, Canvas, Defaults и flat](https://r3f.docs.pmnd.rs/api/canvas) | Отключение ACES |
| [S27 · Three.js InstancedMesh, Description и instanceColor](https://threejs.org/docs/pages/InstancedMesh.html) | Геометрия видимой области |
| [S28 · Three.js, How to dispose of Objects, Materials / Textures](https://threejs.org/manual/pages/how-to-dispose-of-objects.html) | Освобождение ресурсов |
| [S29 · Bederson и Hollan, Pad++, UIST 1994, обсуждение semantic zooming](https://www.cs.umd.edu/~bederson/images/pubs_pdfs/p17-bederson.pdf) | Навигация при изменении масштаба |
| [S30 · Shneiderman, The Eyes Have It, 1996, §3](https://www.cs.umd.edu/~ben/papers/Shneiderman1996eyes.pdf) | История и связи представлений |
| [S31 · WCAG 2.2, критерии 1.4.1, 2.1.1, 2.1.2, 2.4.7, 2.3.3](https://www.w3.org/TR/WCAG22/) | Клавиатура, цвет и движение |
| [S32 · Blender Manual, Command Line Arguments, Python Options](https://docs.blender.org/manual/en/dev/advanced/command_line/arguments.html#python-options) | Проверка фонового режима и ошибок |
| [S33 · Blender Manual, glTF 2.0, Custom Properties](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html#custom-properties) | Передача ID через extras |
| [S34 · Python decimal, Decimal.exp](https://docs.python.org/3/library/decimal.html#decimal.Decimal.exp) | Независимые численные проверки |
| [S35 · Vitest, Features, Vite integration и TypeScript](https://vitest.dev/guide/features.html) | Тестирование ядра |
| [S36 · Playwright, Assertions, Auto-retrying assertions](https://playwright.dev/docs/test-assertions) | Ожидание состояния UI |
| [S37 · Playwright, Visual comparisons, предупреждение о среде и maxDiffPixels](https://playwright.dev/docs/test-snapshots) | Зависимость эталонных снимков от среды |
| [S38 · LunarG GFXReconstruct, README, Project Components](https://github.com/LunarG/gfxreconstruct#project-components) | Инструменты извлечения вызовов и шейдеров |
| [S39 · Khronos, vkQueuePresentKHR, Description](https://docs.vulkan.org/refpages/latest/refpages/source/vkQueuePresentKHR.html) | Граница наблюдаемого показа, также V6 |
| [S40 · Khronos, vkGetCalibratedTimestampsKHR, pMaxDeviation](https://docs.vulkan.org/refpages/latest/refpages/source/vkGetCalibratedTimestampsKHR.html) | Сопоставление доменов часов |

## V · дополнительная сверка курса и развёртки

| Источник и локатор | Для чего использован |
|---|---|
| [V1 · vkMapMemory, 00682](https://docs.vulkan.org/refpages/latest/refpages/source/vkMapMemory.html) | Условие HOST_VISIBLE |
| [V2 · promotion](https://docs.vulkan.org/refpages/latest/refpages/source/VK_KHR_dynamic_rendering.html) | VK_KHR_dynamic_rendering, переход в ядро 1.3 |
| [V3 · 06446](https://docs.vulkan.org/refpages/latest/refpages/source/vkCmdBeginRendering.html) | vkCmdBeginRendering, включение feature |
| [V4 · примерами Khronos](https://docs.vulkan.org/guide/latest/synchronization_examples.html) | Зависимости записи цвета и глубины перед выборкой |
| [V5 · Depth Compare Operation](https://docs.vulkan.org/spec/latest/chapters/textures.html) | Фильтрация сравнений глубины |
| [V6 · запрос показа](https://docs.vulkan.org/refpages/latest/refpages/source/vkQueuePresentKHR.html) | vkQueuePresentKHR, границы запроса и координаты |
| [V7 · Khronos WSI, VkPresentModeKHR](https://docs.vulkan.org/spec/latest/chapters/VK_KHR_surface/wsi.html) | FIFO, MAILBOX и другие режимы |
| [V8 · Linux DRM, drm_mode_detailed](https://raw.githubusercontent.com/torvalds/linux/master/drivers/gpu/drm/drm_edid.c) | Восстановление таймингов из DTD. Дополнительная проверка H03 |

## N · современные мониторы QHD 120 Гц

[Сопоставление режимов и ограничения](devices/monitor/QHD_120.md). Ссылки на сайты производителей ведут к первичным материалам либо их каталогам. Прямое получение сервисного PDF U2724D и руководства пользователя G2724D с сервера Dell было ограничено. Для содержания использованы открытые копии. Подлинность зеркал по контрольным суммам производителя не установлена.

| Источник | Что проверено и границы применения |
|---|---|
| [N01 · U2724D, User’s Guide A02](https://dl.dell.com/content/manual17047281-dell-ultrasharp-27-monitor-u2724d-user-s-guide.pdf?language=en-us#page=16) | Dell, с. 16–18, Panel specifications, Resolution specifications, Preset display modes. Размеры, входы и 120 Гц |
| [N02 · U2724D, каталог](https://www.dell.com/support/product-details/en-ie/product/u2724d-monitor/resources/manuals) | Dell, раздел Manuals, включая Simplified Service Manual. Указатель документа |
| [N03 · U2724D, Simplified Service Manual](https://gzhls.at/blob/ldb/9/2/3/f/53f3859e6302724e4f6791df12263396b092.pdf#page=8) | Копия руководства Dell, с. 5–8, разборка шаг 7 и сборка шаги 1, 4. Блоки, шлейфы и конфликт обозначений |
| [N04 · U2724D, вторая копия](https://manuals.plus/m/ae4dceb76ffd2618c3abf1ced411c75d8583cb02aad91694f9579cd0595b4af9.pdf#page=14) | Копия того же руководства, сборка. Не считать независимым подтверждением протокола |
| [N05 · U2724D, журнал Xorg](https://forums.freebsd.org/threads/xorg-config-for-10-monitor-conf-20-amdgpu-conf-setting-refresh-rate.100719/) | FreeBSD Forums, EDID for output HDMI-1, DELL U2724D, Supported detailed timing с 488.4 MHz. Вторичное свидетельство по одному подключению, без проверки исходных байтов |
| [N06 · G2724D, Simplified Service Manual](https://dl.dell.com/content/manual13469799-dell-g2724d-monitor-simplified-service-manual.pdf?language=en-us#page=6) | Dell, с. 6 позиция 5, с. 8 схема соединений, с. 14 платы. Панель в описанной комплектации |
| [N07 · G2724D, каталог](https://www.dell.com/support/product-details/en-my/product/g2724d-monitor/resources/manuals) | Dell, раздел Manuals. Идентификация руководства |
| [N08 · G2724D, User’s Guide](https://media.dustin.eu/media/d2000010011085566/27-gaming-monitor-g2724d-usermanual.pdf#page=17) | Копия руководства Dell, с. 16–17, таблицы HDMI и DP |
| [N09 · AW2725DM, каталог](https://www.dell.com/support/product-details/en-us/product/aw2725dm-monitor/resources/manuals) | Dell, руководства с датировкой 2025 года |
| [N10 · AW2725DM, User’s Guide](https://device.report/m/9daaf9e40f0dbadce8d55ce307cfe192172690edeba9403492eb7929552cbb33.pdf#page=14) | Копия руководства, с. 14–15, таблицы 8 и 9, режимы HDMI и DP |
| [N11 · AW2725DM, Service Manual](https://gzhls.at/blob/ldb/4/d/2/e/1373671747987a3ce6dc6874d38faa0086ff.pdf#page=8) | Копия руководства, с. 8–10, разборка, платы и кабели |
| [N12 · LG UltraGear, руководство](https://gscs-b2c.lge.com/open/downloadFile?fileId=g8ZLRNDl9UbREESmFkjRA#page=27) | LG, шведская редакция, с. 27. Таблица для группы моделей, учитывать примечания именно для 27GP850 |

## Как добавлять сведения

Для каждого нового численного параметра указывать единицу, условия, источник, точный локатор, уровень по [MODEL_ACCURACY](MODEL_ACCURACY.md), интерпретацию и способ опровержения. Для измерения хранить протокол, погрешность, исходные данные или объяснение ограничений на доступ. При конфликте вести раздельные записи и документировать, какая используется и почему. Учебная τ, режим 60 Гц и политика выбора кадра — решения проекта, приведённые в [ADR](adr/README.md).

Репозиторий содержит ссылки и собственный анализ. Для будущих поставок учитывать права отдельно для исходного материала и результата переработки, в том числе для плат Adafruit, документов Himax с пометками о конфиденциальности, лабораторных и сторонних ассетов. Наличие ссылки или [лицензии проекта](../LICENSE) не устанавливает разрешение на распространение исходных файлов третьих лиц. Публичный доступ и точность сведений — отдельные признаки.
