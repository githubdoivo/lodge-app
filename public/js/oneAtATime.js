// Wraps a save so a second quick tap, while the first is still on its way,
// does nothing: it used to send the same chat message or Plaza post twice.
// The ignored tap is still prevented, or the browser would submit the form
// itself and reload the page.
export function oneAtATime(save) {
  let busy = false;
  return async (e) => {
    if (e?.type === 'submit') e.preventDefault();
    if (busy) return;
    busy = true;
    try {
      await save(e);
    } finally {
      busy = false;
    }
  };
}
