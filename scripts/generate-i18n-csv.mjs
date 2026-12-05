#!/usr/bin/env node
import fs from 'node:fs';

const en = JSON.parse(fs.readFileSync('messages/en.json', 'utf8'));
const te = JSON.parse(fs.readFileSync('messages/te.json', 'utf8'));
const rows = ['key,en,te,status'];

function esc(val) {
  return `"${String(val || '').replace(/"/g, '""')}"`;
}

function walk(objEn, objTe, prefix = '') {
  for (const k of Object.keys(objEn)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof objEn[k] === 'object' && objEn[k] !== null) {
      walk(objEn[k], objTe?.[k] || {}, key);
    } else {
      rows.push([esc(key), esc(objEn[k]), esc(objTe?.[k] || ''), 'needs_review'].join(','));
    }
  }
}

walk(en, te);
fs.mkdirSync('i18n', { recursive: true });
fs.writeFileSync('i18n/review.csv', rows.join('\n') + '\n', 'utf8');
console.log(`Generated i18n/review.csv with ${rows.length - 1} keys.`);
