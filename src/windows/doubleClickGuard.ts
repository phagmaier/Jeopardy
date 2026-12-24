const DOUBLE_CLICK_MS = 500

export function createDoubleClickGuard() {
  let changedAt = -Infinity
  return {
    noteChange: () => {
      changedAt = performance.now()
    },
    isSecondClick: () => performance.now() - changedAt < DOUBLE_CLICK_MS,
  }
}
