import { useEffect } from 'react';
export function useKeys(handle: (event: KeyboardEvent) => void, enterFromInput = false) {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey)
        return;
      if (event.target instanceof HTMLElement) {
        const target = event.target;
        if (target.closest('textarea,select,[contenteditable=true]')) return;
        if (
          target.closest('input') &&
          !(enterFromInput && event.key === 'Enter' && target.matches('input:not([type=checkbox])'))
        )
          return;
        if (target.closest('button,a,summary') && (event.key === 'Enter' || event.key === ' ')) return;
      }
      handle(event);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [handle, enterFromInput]);
}
