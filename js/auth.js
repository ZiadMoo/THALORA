import { accounts } from './data.js';

export async function authenticate(code, password) {
  await new Promise(resolve => setTimeout(resolve, 650));
  return Object.hasOwn(accounts, code) && accounts[code] === password;
}
