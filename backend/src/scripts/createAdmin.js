
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';

dotenv.config();

const [fullName, mobile, password] = process.argv.slice(2);

if (
  !fullName ||
  !/^[6-9]\d{9}$/.test(mobile || '') ||
  !password ||
  password.length < 12
) {
  console.error(
    'Usage: npm run admin:create -- "District Admin" 9876543210 "StrongPassword12!"'
  );
  process.exit(1);
}

try {
  const hash = await bcrypt.hash(password, 12);

  const [[dep]] = await pool.execute(
    "SELECT id FROM departments WHERE name = 'जिला प्रशासन'"
  );

  if (!dep) {
    throw new Error('Department जिला प्रशासन not found. Run seed.sql first.');
  }

  // Check whether Admin already exists
  const [existing] = await pool.execute(
    'SELECT id FROM users WHERE mobile = ?',
    [mobile]
  );

  if (existing.length > 0) {
    // Update existing Admin account
    await pool.execute(
      `UPDATE users SET
        full_name = ?,
        password_hash = ?,
        department_id = ?,
        designation = 'जिला Admin',
        level = 'district',
        role = 'district_admin',
        status = 'approved'
       WHERE mobile = ?`,
      [fullName, hash, dep.id, mobile]
    );

    console.log('Admin account updated successfully!');
  } else {
    // Create new Admin account
    const [result] = await pool.execute(
      `INSERT INTO users
       (full_name, mobile, designation, department_id,
        level, role, status, password_hash)
       VALUES (?, ?, 'जिला Admin', ?, 'district',
               'district_admin', 'approved', ?)`,
      [fullName, mobile, dep.id, hash]
    );

    console.log('Admin created successfully! ID:', result.insertId);
  }

  console.log({
    fullName,
    mobile,
    role: 'district_admin',
    status: 'approved'
  });

} catch (error) {
  console.error('Admin creation/update failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
