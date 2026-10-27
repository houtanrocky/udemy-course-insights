import { defineContentScript } from 'wxt/utils/define-content-script';
import { extension } from '../config/extension.mjs';
import { startCourseInsights } from '../src/content.js';

export default defineContentScript({
  matches: extension.matches,
  runAt: 'document_end',
  main(ctx) { startCourseInsights(ctx); },
});
