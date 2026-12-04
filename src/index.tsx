import { Application, renderRoot, ViewController, Window } from 'nitro-ui-renderer'
import { App } from './App'

Application.registerRoot((scene) => {
  const controller = new ViewController()
  const window = new Window(scene, controller)
  controller.view.setBackgroundColor(0x000000ff)
  renderRoot(<App displayScale={window.screen.displayScale} />, controller)
  return window
})
