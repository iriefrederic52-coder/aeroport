'use strict';

const fs = require('fs');
const path = require('path');

// Sur Vercel (serverless), le systeme de fichiers du projet est en lecture seule :
// on utilise /tmp, qui reste ephémere entre les invocations.
const DATA_DIR = process.env.VERCEL
  ? '/tmp/aerobillet'
  : path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'records.json');

function readAll() {
  try {
    const content = fs.readFileSync(FILE, 'utf8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(records) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const temp = `${FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(records, null, 2), 'utf8');
  fs.renameSync(temp, FILE);
}

function addRecord(record) {
  const records = readAll();
  records.unshift(record);
  writeAll(records.slice(0, 200));
  return record;
}

function listRecords(limit = 50) {
  return readAll().slice(0, limit);
}

function makeReference(prefix) {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${datePart}-${randPart}`;
}

module.exports = { addRecord, listRecords, makeReference };
