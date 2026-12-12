# Inside the Computer

Из чистой копии перейти в app/. Нужны Node 24 и pnpm 11.25.0.

```powershell
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm dev
```

Открыть локальный адрес Vite. Для тестов ядра браузер не нужен.
