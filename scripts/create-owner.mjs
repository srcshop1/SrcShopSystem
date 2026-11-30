import { createClient } from '@supabase/supabase-js';

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
};

const supabaseUrl = required('SUPABASE_URL');
const serviceRoleKey = required('SUPABASE_SERVICE_ROLE_KEY');
const email = required('OWNER_EMAIL');
const password = required('OWNER_PASSWORD');
const username = process.env.OWNER_USERNAME || 'Luzy';
const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: users, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (listError) throw listError;

let user = users.users.find((candidate) => candidate.email?.toLowerCase() === email.toLowerCase());
if (!user) {
  const result = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (result.error) throw result.error;
  user = result.data.user;
} else {
  const result = await admin.auth.admin.updateUserById(user.id, {
    password,
    email_confirm: true,
    user_metadata: { ...(user.user_metadata || {}), username },
  });
  if (result.error) throw result.error;
}

const { error: profileError } = await admin.from('profiles').upsert({
  id: user.id,
  username,
  global_role: 'owner',
  country_code: 'TR',
  language: 'tr',
}, { onConflict: 'id' });
if (profileError) throw profileError;

console.log(`Owner hazır: ${username} (${email})`);
console.log('Bu script secret değerleri dosyaya yazmaz.');
