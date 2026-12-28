import { afterEach, describe, expect, it, vi } from 'vitest';
import { protectGameButtons } from '../src/ui/controls';

afterEach(() => vi.unstubAllGlobals());

// Use a native EventTarget and provide the path a browser would deliver to #app.
function mountControls() {
  class Button extends EventTarget {}
  vi.stubGlobal('HTMLButtonElement', Button);
  const root = new EventTarget() as HTMLElement;
  protectGameButtons(root);
  const button = new Button();
  const label = new EventTarget();
  const dispatch = (type: string, ...path: EventTarget[]) => {
    const event = new Event(type, { cancelable: true });
    event.composedPath = () => [...path, root];
    root.dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { dispatch, label, button };
}

describe('触控按钮的长按防护', () => {
  it.each(['selectstart', 'contextmenu', 'dragstart'])('%s 只在按钮及其子元素上被拦截', type => {
    const { dispatch, button, label } = mountControls();
    expect(dispatch(type, button)).toBe(true);
    expect(dispatch(type, label, button)).toBe(true);
    expect(dispatch(type, label)).toBe(false);
  });

  it('保留点击、按住、滚动和键盘操作的默认行为', () => {
    const { dispatch, button } = mountControls();
    for (const type of ['click', 'pointerdown', 'pointerup', 'touchstart', 'touchmove', 'keydown']) {
      expect(dispatch(type, button)).toBe(false);
    }
  });
});
