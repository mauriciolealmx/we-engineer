import { test } from 'node:test';
import assert from 'node:assert';
import { login } from './login.js';

test('correct password logs in', () => assert.equal(login('ana@site.com', 'hunter2'), true));
test('wrong password is rejected', () => assert.equal(login('ana@site.com', 'nope'), false));
test('email is case-insensitive', () => assert.equal(login('Ana@Site.com', 'hunter2'), true));
test('unknown user is rejected', () => assert.equal(login('bob@site.com', 'x'), false));
