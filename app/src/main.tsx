import { createRoot } from 'react-dom/client'
import { Lab, example, modes } from './session'
import { App } from './views/App'

createRoot(document.getElementById('root')!).render(
  <App lab={new Lab(example(modes.desk, 'one-pixel-qhd-v1'))} />,
)
