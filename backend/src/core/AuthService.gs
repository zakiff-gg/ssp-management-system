/**
 * Authentication & Role-Based Access Control (RBAC) Service
 */

function resolveUserContext(authData) {
  const email = String(authData.email || '').trim().toLowerCase();
  const uid = String(authData.uid || '').trim();

  if (!email || !uid) {
    throw new Error('Identitas pengguna tidak valid. Silakan login kembali.');
  }

  const userRepo = new SheetRepository('SSP_SYS_DB', 'SYS_USERS');
  const allUsers = userRepo.getAll({ includeDeleted: true, limit: 1000 }).items;

  let user = allUsers.find(u => String(u.EMAIL).toLowerCase() === email);

  // Bootstrap: Jika tabel SYS_USERS masih kosong, pengguna pertama otomatis menjadi SUPER_ADMIN
  if (!user && allUsers.length === 0) {
    user = userRepo.insert({
      FIREBASE_UID: uid,
      EMAIL: email,
      FULL_NAME: authData.displayName || email.split('@')[0],
      ROLE_CODE: 'SUPER_ADMIN',
      STATUS: 'ACTIVE'
    }, 'BOOTSTRAP', 'USER');
  }

  if (!user) {
    throw new Error('Akun Anda belum terdaftar di SSP Management System. Hubungi Super Admin.');
  }

  if (user.STATUS !== 'ACTIVE' || user.DELETED_AT) {
    throw new Error('Akun Anda dinonaktifkan. Hubungi Super Admin.');
  }

  // Ambil detail role
  const roleRepo = new SheetRepository('SSP_SYS_DB', 'SYS_ROLES');
  const roles = roleRepo.getAll({ limit: 200 }).items;
  const role = roles.find(r => r.ROLE_CODE === user.ROLE_CODE) || { ROLE_CODE: user.ROLE_CODE, IS_READ_ONLY: false };

  // Ambil daftar permission
  let permissions = [];
  if (user.ROLE_CODE === 'SUPER_ADMIN') {
    permissions = ['*'];
  } else {
    const rpRepo = new SheetRepository('SSP_SYS_DB', 'SYS_ROLE_PERMISSIONS');
    permissions = rpRepo.getAll({ limit: 2000 }).items
      .filter(rp => rp.ROLE_CODE === user.ROLE_CODE)
      .map(rp => rp.PERM_CODE);
  }

  return {
    user: user,
    role: role,
    permissions: permissions
  };
}

function assertPermission(ctx, requiredPerm) {
  if (ctx.role && ctx.role.ROLE_CODE === 'SUPER_ADMIN') return true;

  // Direktur bersifat read-only: blokir aksi tulis
  const isWriteAction = !requiredPerm.endsWith('.VIEW') && !requiredPerm.endsWith('.EXPORT');
  if (ctx.role && Boolean(ctx.role.IS_READ_ONLY) && isWriteAction) {
    throw new Error('Akses ditolak: Role Anda bersifat Read-Only.');
  }

  if (!ctx.permissions.includes(requiredPerm) && !ctx.permissions.includes('*')) {
    throw new Error('Akses ditolak: Anda tidak memiliki izin ' + requiredPerm);
  }
  return true;
}
