require('dotenv').config();

// Explicitly attach Temporal to the global object so Prisma can see it
const { Temporal } = require('@js-temporal/polyfill');
global.Temporal = Temporal;
globalThis.Temporal = Temporal;

const postgres = require('@prisma/orm-postgres/runtime').default || require('@prisma/orm-postgres/runtime');
const contract = require('../../prisma/contract.json');

module.exports = postgres({ contract });