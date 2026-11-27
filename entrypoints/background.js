import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { COMPARISON_MESSAGE, updateComparison } from '../src/comparison.mjs';

export default defineBackground(() => {
  let pending = Promise.resolve();
  browser.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== browser.runtime.id || message?.type !== COMPARISON_MESSAGE) return;
    if (!['add', 'remove', 'refresh'].includes(message.action)) return;
    // Serialize edits from course tabs and popups so the three-course limit is atomic.
    const update = pending.then(() => updateComparison(message.action, message.course));
    pending = update.then(() => {}, () => {});
    update.then(respond, () => respond('error'));
    return true;
  });
});
