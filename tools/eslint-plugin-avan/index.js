// Aturan ESLint kustom Avanboard (rencana 7.6).
//   avan/style-css-vars-only  : style={{}} hanya boleh berisi variabel CSS (--nama)
//   avan/no-arbitrary-values  : tidak ada nilai sembarang [..] di kelas Tailwind

const keyName = (prop) => {
  if (prop.type !== 'Property' || prop.computed) return null;
  if (prop.key.type === 'Identifier') return prop.key.name;
  if (prop.key.type === 'Literal') return String(prop.key.value);
  return null;
};

const styleCssVarsOnly = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      notObject: 'style harus objek literal berisi variabel CSS (--nama) saja.',
      badKey: 'style hanya boleh berisi variabel CSS (--nama); "{{name}}" tidak boleh. Pakai kelas utilitas.',
    },
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'style') return;
        const expr = node.value && node.value.type === 'JSXExpressionContainer' ? node.value.expression : null;
        if (!expr || expr.type !== 'ObjectExpression') {
          context.report({ node, messageId: 'notObject' });
          return;
        }
        for (const prop of expr.properties) {
          const name = keyName(prop);
          if (name === null || !name.startsWith('--')) {
            context.report({ node: prop, messageId: 'badKey', data: { name: name ?? 'spread/dihitung' } });
          }
        }
      },
    };
  },
};

// Pola nilai [..] yang diizinkan (varian atribut data/aria dari Radix).
const DEFAULT_ALLOW = [/(?:data|aria)-\[[\w-]+=[\w-]+\]/g];

const noArbitraryValues = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
    messages: {
      arbitrary: 'Nilai sembarang [..] dilarang ("{{text}}"). Tambah token ke @theme atau pakai variabel CSS: size-(--nama).',
    },
  },
  create(context) {
    const extra = (context.options[0]?.allow ?? []).map((p) => new RegExp(p, 'g'));
    const allow = [...DEFAULT_ALLOW, ...extra];
    const check = (node, text) => {
      if (typeof text !== 'string' || !text.includes('[')) return;
      let rest = text;
      for (const re of allow) rest = rest.replace(re, '');
      const m = rest.match(/\S*\[[^\]]*\]\S*/);
      if (m) context.report({ node, messageId: 'arbitrary', data: { text: m[0] } });
    };
    const inClass = 'JSXAttribute[name.name="className"]';
    const inCall = 'CallExpression[callee.name=/^(cva|cn|clsx|twMerge)$/]';
    return {
      [`${inClass} Literal`]: (n) => check(n, n.value),
      [`${inClass} TemplateElement`]: (n) => check(n, n.value.cooked),
      [`${inCall} Literal`]: (n) => check(n, n.value),
      [`${inCall} TemplateElement`]: (n) => check(n, n.value.cooked),
    };
  },
};

export default {
  meta: { name: 'eslint-plugin-avan', version: '1.0.0' },
  rules: {
    'style-css-vars-only': styleCssVarsOnly,
    'no-arbitrary-values': noArbitraryValues,
  },
};
