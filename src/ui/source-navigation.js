// Rendered offsets already account for merged duration slots and ellipses.
export function slotAtOffset(canvas, offset) {
  let target;
  for (const slot of canvas.querySelectorAll("[data-playback-slot]")) {
    const start = Number(slot.dataset.playbackSlot.replace(/^ellipsis-/, ""));
    if (target && start > offset) break;
    target = slot;
  }
  return target?.querySelector(".harmony-stack") ?? target;
}

export function createSourceNavigation({ canvas, input, getScore, render, reveal }) {
  let recovery, frame, highlighted, timer;
  function clearHighlight() {
    clearTimeout(timer);
    highlighted?.classList.remove("is-source-target");
    highlighted = null;
  }
  function reset() {
    cancelAnimationFrame(frame);
    recovery = null;
    clearHighlight();
  }

  function beforeRender(result, preserveScroll) {
    cancelAnimationFrame(frame);
    clearHighlight();
    if (result.ok && !preserveScroll && !recovery) return;
    const position = recovery ?? { left: canvas.scrollLeft, top: canvas.scrollTop };
    if (!result.ok) {
      // The error panel can shrink the scroll range to zero. Keep the first
      // good viewport across any number of failed renders.
      if (!recovery && getScore()) {
        recovery = position;
        const top = canvas.getBoundingClientRect().top;
        for (const slot of canvas.querySelectorAll("[data-playback-slot]")) {
          const rect = slot.getBoundingClientRect();
          if (rect.bottom <= top) continue;
          recovery.slot = slot.dataset.playbackSlot;
          recovery.offset = rect.top - top;
          break;
        }
      }
      return;
    }
    frame = requestAnimationFrame(() => {
      canvas.scrollLeft = position.left;
      const anchor = position.slot && canvas.querySelector(`[data-playback-slot="${position.slot}"]`);
      canvas.scrollTop = anchor
        ? canvas.scrollTop + anchor.getBoundingClientRect().top - canvas.getBoundingClientRect().top - position.offset
        : position.top;
      recovery = null;
    });
  }

  input.addEventListener("click", event => {
    if (event.button !== 0 || !(event.ctrlKey || event.metaKey)) return;
    const offset = input.selectionDirection === "backward" ? input.selectionStart : input.selectionEnd;
    if (getScore()?.source !== input.value && !render().ok) return;
    const target = slotAtOffset(canvas, offset);
    if (!target) return;
    reset();
    highlighted = target;
    target.classList.add("is-source-target");
    reveal(target);
    timer = setTimeout(clearHighlight, 2200);
  });
  return { beforeRender, reset };
}
