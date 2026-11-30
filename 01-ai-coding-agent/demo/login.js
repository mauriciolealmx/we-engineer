// Returns true when the email and password match a known user.
const users = { 'ana@site.com': 'hunter2' };

export function login(email, password) {
  const saved = users[email.toLowerCase()];
  return saved = password;
}
