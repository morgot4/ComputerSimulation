import { createRoot } from 'react-dom/client'
import { Lab, example, modes } from './session'
import { App } from './views/App'
import { Guide } from './views/Guide'
import { beginGuide, type LessonStep } from './session/guide'

const root = createRoot(document.getElementById('root')!)
const lab = new Lab(example(modes.desk, 'one-pixel-qhd-v1'))
let lesson: LessonStep | undefined

function showLesson(next: LessonStep) {
  lesson = next
  root.render(<Guide lab={lab} lesson={lesson} update={showLesson} />)
}

function route() {
  if (location.hash === '#lab') root.render(<App lab={lab} />)
  else {
    if (lab.snapshot().playing) lab.play(false)
    showLesson(lesson?.revision === lab.snapshot().revision ? lesson : beginGuide(lab))
  }
}
window.addEventListener('hashchange', route)
route()
