'use strict';
(() => {
  // Use Portland time even when the visitor is elsewhere. Keep direct links useful after closing.
  const cutoff = Date.parse('2027-02-01T00:00:00-08:00');
  function updateStatus() {
    const closed = Date.now() >= cutoff;
    for (const el of document.querySelectorAll('[data-feedback-open]')) el.hidden = closed;
    for (const el of document.querySelectorAll('[data-feedback-closed]')) el.hidden = !closed;
    const art = document.querySelector('[data-art-alert]');
    if (art) art.hidden = Date.now() >= Date.parse('2027-01-15T00:00:00-08:00');
  }
  updateStatus();
  window.addEventListener('pageshow', updateStatus);
  document.addEventListener('visibilitychange', updateStatus);
  setInterval(updateStatus, 30000);

  const video = document.getElementById('feedbackFilm');
  if (video) {
    // Keep the full poster visible at rest, including the prize at the bottom.
    const playButton = document.querySelector('[data-play="feedbackFilm"]');
    const poster = document.getElementById('playPoster');
    video.controls = false;
    poster.hidden = false;
    poster.addEventListener('click', () => {
      poster.hidden = true;
      video.controls = true;
      playButton.click();
    });
    video.addEventListener('play', () => {poster.hidden = true; video.controls = true;});
    video.addEventListener('ended', () => {video.controls = false; poster.hidden = false;});
    const draft = document.getElementById('draft');
    const showDraft = () => {draft.open = true;};
    document.querySelector('a[href="#draft"]').addEventListener('click', showDraft);
    if(location.hash === '#draft') showDraft();
    const copy = document.getElementById('copyIdea');
    const status = document.getElementById('draftStatus');
    const idea = document.getElementById('idea');
    const initial = status.textContent;
    idea.addEventListener('input', () => {status.textContent = initial;});
    copy.addEventListener('click', async () => {
      if (!idea.value.trim()) {
        idea.focus();
        status.textContent = 'Write your idea first.';
        return;
      }
      try {
        await navigator.clipboard.writeText(idea.value.trim());
        status.textContent = 'Copied! Paste your idea in a contest comment and publish it to enter.';
      } catch {
        idea.focus();
        idea.select();
        status.textContent = 'Your idea is selected. Copy it, then paste it in a contest comment.';
      }
    });
  }
})();
