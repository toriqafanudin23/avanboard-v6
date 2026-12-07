import { RuleTester } from 'eslint';
import { afterAll, describe, it } from 'vitest';
import plugin from './index.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
RuleTester.afterAll = afterAll;

const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 2023,
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

tester.run('style-css-vars-only', plugin.rules['style-css-vars-only'], {
  valid: [
    { code: `const a = <div style={{ '--x': px, '--y': py }} />;` },
    { code: `const a = <div />;` },
  ],
  invalid: [
    { code: `const a = <div style={{ width: 10 }} />;`, errors: [{ messageId: 'badKey' }] },
    { code: `const a = <div style={s} />;`, errors: [{ messageId: 'notObject' }] },
    { code: `const a = <div style={{ ...s }} />;`, errors: [{ messageId: 'badKey' }] },
  ],
});

tester.run('no-arbitrary-values', plugin.rules['no-arbitrary-values'], {
  valid: [
    { code: `const a = <div className="size-btn rounded-btn p-2 z-(--z-dialog)" />;` },
    { code: `const v = cva('inline-flex data-[state=open]:bg-ink');` },
    { code: `const a = <div className="w-[10px]" />;`, options: [{ allow: ['w-\\[10px\\]'] }] },
  ],
  invalid: [
    { code: `const a = <div className="w-[13px]" />;`, errors: [{ messageId: 'arbitrary' }] },
    { code: `const v = cva('p-2', { variants: { a: { b: 'bg-[#fff]' } } });`, errors: [{ messageId: 'arbitrary' }] },
    { code: 'const a = <div className={`flex [&>svg]:size-4`} />;', errors: [{ messageId: 'arbitrary' }] },
  ],
});
