const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!email?.includes('@') || !password || password.length < 12 || password.length > 128) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12–128 characters) before running this command.');
  process.exit(1);
}
const filename = path.join(process.cwd(), 'server-db.json');
const db = fs.existsSync(filename) ? JSON.parse(fs.readFileSync(filename, 'utf8')) : {users:[],jobs:[],candidates:[],logs:[]};
if (db.users.some(user => user.email.toLowerCase() === email)) {
  console.error('This account already exists. Refusing to overwrite its credentials or permissions.');
  process.exit(1);
}
const salt = crypto.randomBytes(16).toString('hex');
db.users.push({id:`user-${crypto.randomUUID()}`,email,name:process.env.ADMIN_NAME?.trim()||'Administrator',
  passwordHash:crypto.scryptSync(password,salt,64).toString('hex'),salt,passwordAlgorithm:'scrypt',
  role:'Admin',department:'Administration',createdAt:new Date().toISOString()});
fs.writeFileSync(filename,JSON.stringify(db,null,2),'utf8');
console.log('Administrator created. Keep this database file private.');
