
import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// ==========================================
// MASTER DATA
// Public API for registration dropdowns
// ==========================================

export const masters = asyncHandler(async (req, res) => {
  const [
    [departments],
    [subdivisions],
    [blocks],
  ] = await Promise.all([
    pool.execute(
      `SELECT id, name
       FROM departments
       WHERE is_active = 1
       ORDER BY name`
    ),

    pool.execute(
      `SELECT id, name
       FROM subdivisions
       WHERE is_active = 1
       ORDER BY name`
    ),

    pool.execute(
      `SELECT id, name, subdivision_id
       FROM blocks
       WHERE is_active = 1
       ORDER BY name`
    ),
  ]);

  res.json({
    departments,
    subdivisions,
    blocks,
    district: 'भोजपुर',
  });
});


// ==========================================
// PENDING USER REGISTRATIONS
// ==========================================

export const pendingUsers = asyncHandler(async (req, res) => {
  const [users] = await pool.execute(`
    SELECT
      u.id,
      u.full_name,
      u.mobile,
      u.email,
      u.designation,
      u.level,
      u.role,
      u.created_at,
      d.name AS department_name,
      s.name AS subdivision_name,
      b.name AS block_name
    FROM users u
    LEFT JOIN departments d ON d.id = u.department_id
    LEFT JOIN subdivisions s ON s.id = u.subdivision_id
    LEFT JOIN blocks b ON b.id = u.block_id
    WHERE u.status = 'pending'
    ORDER BY u.created_at
  `);

  res.json({ users });
});


// ==========================================
// APPROVE / REJECT USER
// ==========================================

export const decideUser = asyncHandler(async (req, res) => {
  const { decision, role } = req.body;

  if (!['approve', 'reject'].includes(decision)) {
    return res.status(400).json({
      message: 'Invalid decision',
    });
  }

  const allowed = [
    'district_officer',
    'sdo',
    'bdo',
    'block_officer',
  ];

  if (
    decision === 'approve' &&
    (!role || !allowed.includes(role))
  ) {
    return res.status(400).json({
      message: 'Valid role is required',
    });
  }

  const [found] = await pool.execute(
    `SELECT id, level
     FROM users
     WHERE id = ? AND status = 'pending'`,
    [req.params.id]
  );

  if (!found[0]) {
    return res.status(404).json({
      message: 'Pending registration not found',
    });
  }

  const level = found[0].level;

  const valid =
    (level === 'district' && role === 'district_officer') ||
    (level === 'subdivision' && role === 'sdo') ||
    (
      level === 'block' &&
      ['bdo', 'block_officer'].includes(role)
    );

  if (decision === 'approve' && !valid) {
    return res.status(400).json({
      message: 'चयनित Role पदाधिकारी के Registration स्तर से मेल नहीं खाता',
    });
  }

  const status =
    decision === 'approve' ? 'approved' : 'rejected';

  await pool.execute(
    `UPDATE users
     SET
       status = ?,
       role = IFNULL(?, role),
       approved_by = ?,
       approved_at = IF(? = 'approved', NOW(), NULL)
     WHERE id = ? AND status = 'pending'`,
    [
      status,
      role || null,
      req.user.id,
      status,
      req.params.id,
    ]
  );

  const [[user]] = await pool.execute(
    `SELECT id, full_name, status, role
     FROM users
     WHERE id = ?`,
    [req.params.id]
  );

  await pool.execute(
    `INSERT INTO activity_logs
     (user_id, action, entity_type, entity_id, details)
     VALUES (?, ?, ?, ?, ?)`,
    [
      req.user.id,
      decision,
      'user',
      user.id,
      JSON.stringify({ role: user.role }),
    ]
  );

  res.json({
    message:
      decision === 'approve'
        ? 'Registration approved'
        : 'Registration rejected',
    user,
  });
});


// ==========================================
// DATA ACCESS SCOPE
// ==========================================

function scope(user) {
  if (user.role === 'district_admin') {
    return {
      where: '1=1',
      params: [],
    };
  }

  if (user.role === 'sdo') {
    return {
      where: 'u.subdivision_id = ?',
      params: [user.subdivision_id],
    };
  }

  if (user.role === 'bdo') {
    return {
      where: 'u.block_id = ?',
      params: [user.block_id],
    };
  }

  if (user.role === 'district_officer') {
    return {
      where: 'u.department_id = ?',
      params: [user.department_id],
    };
  }

  return {
    where: 'u.id = ?',
    params: [user.id],
  };
}


// ==========================================
// DASHBOARD
// ==========================================

export const dashboard = asyncHandler(async (req, res) => {
  const s = scope(req.user);

  const [
    [totals],
    [today],
    [byDepartment],
    [byLevel],
    [recentPosts],
  ] = await Promise.all([
    pool.execute(
      `SELECT COUNT(*) AS total
       FROM facebook_posts p
       JOIN users u ON u.id = p.user_id
       WHERE ${s.where}`,
      s.params
    ),

    pool.execute(
      `SELECT COUNT(*) AS total
       FROM facebook_posts p
       JOIN users u ON u.id = p.user_id
       WHERE ${s.where}
       AND p.post_date = CURDATE()`,
      s.params
    ),

    pool.execute(
      `SELECT d.name, COUNT(p.id) AS total
       FROM facebook_posts p
       JOIN users u ON u.id = p.user_id
       JOIN departments d ON d.id = u.department_id
       WHERE ${s.where}
       GROUP BY d.name
       ORDER BY total DESC`,
      s.params
    ),

    pool.execute(
      `SELECT u.level, COUNT(p.id) AS total
       FROM facebook_posts p
       JOIN users u ON u.id = p.user_id
       WHERE ${s.where}
       GROUP BY u.level`,
      s.params
    ),

    pool.execute(
      `SELECT
         p.id,
         p.category,
         p.facebook_url,
         p.post_date,
         p.submitted_at,
         u.full_name,
         d.name AS department_name,
         s.name AS subdivision_name,
         b.name AS block_name
       FROM facebook_posts p
       JOIN users u ON u.id = p.user_id
       JOIN departments d ON d.id = u.department_id
       LEFT JOIN subdivisions s ON s.id = u.subdivision_id
       LEFT JOIN blocks b ON b.id = u.block_id
       WHERE ${s.where}
       ORDER BY p.submitted_at DESC
       LIMIT 10`,
      s.params
    ),
  ]);

  res.json({
    totalPosts: Number(totals.total),
    todayPosts: Number(today.total),
    byDepartment,
    byLevel,
    recentPosts,
  });
});


// ==========================================
// LIST USERS
// ==========================================

export const listUsers = asyncHandler(async (req, res) => {
  let where = '1=1';
  let params = [];

  if (req.user.role === 'sdo') {
    where = 'u.subdivision_id = ?';
    params = [req.user.subdivision_id];
  } else if (req.user.role === 'bdo') {
    where = 'u.block_id = ?';
    params = [req.user.block_id];
  } else if (req.user.role === 'district_officer') {
    where = 'u.department_id = ?';
    params = [req.user.department_id];
  }

  const [users] = await pool.execute(
    `SELECT
       u.id,
       u.full_name,
       u.mobile,
       u.designation,
       u.role,
       u.status,
       u.level,
       d.name AS department_name,
       s.name AS subdivision_name,
       b.name AS block_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     LEFT JOIN subdivisions s ON s.id = u.subdivision_id
     LEFT JOIN blocks b ON b.id = u.block_id
     WHERE ${where}
     ORDER BY u.full_name`,
    params
  );

  res.json({ users });
});


// ==========================================
// CSV EXPORT
// ==========================================

const esc = (v) =>
  '"' + String(v ?? '').replaceAll('"', '""') + '"';

export const exportPosts = asyncHandler(async (req, res) => {
  const {
    from,
    to,
    departmentId,
    subdivisionId,
    blockId,
  } = req.query;

  const u = req.user;

  let clauses = ['1=1'];
  let params = [];

  const add = (sql, val) => {
    clauses.push(sql);
    params.push(val);
  };

  if (u.role === 'sdo') {
    add('u.subdivision_id = ?', u.subdivision_id);
  } else if (u.role === 'bdo') {
    add('u.block_id = ?', u.block_id);
  } else if (u.role === 'district_officer') {
    add('u.department_id = ?', u.department_id);
  } else if (u.role !== 'district_admin') {
    add('u.id = ?', u.id);
  }

  if (from) add('p.post_date >= ?', from);
  if (to) add('p.post_date <= ?', to);

  if (departmentId && u.role === 'district_admin') {
    add('u.department_id = ?', Number(departmentId));
  }

  if (
    subdivisionId &&
    ['district_admin', 'district_officer'].includes(u.role)
  ) {
    add('u.subdivision_id = ?', Number(subdivisionId));
  }

  if (
    blockId &&
    ['district_admin', 'district_officer', 'sdo'].includes(u.role)
  ) {
    add('u.block_id = ?', Number(blockId));
  }

  const [rows] = await pool.execute(
    `SELECT
       p.id,
       p.post_date,
       p.category,
       p.post_description,
       p.facebook_url,
       u.full_name,
       u.designation,
       d.name AS department,
       s.name AS subdivision,
       b.name AS block
     FROM facebook_posts p
     JOIN users u ON u.id = p.user_id
     JOIN departments d ON d.id = u.department_id
     LEFT JOIN subdivisions s ON s.id = u.subdivision_id
     LEFT JOIN blocks b ON b.id = u.block_id
     WHERE ${clauses.join(' AND ')}
     ORDER BY p.post_date DESC, p.id DESC`,
    params
  );

  const headers = [
    'Submission ID',
    'Post Date',
    'Category',
    'Description',
    'Facebook URL',
    'Officer',
    'Designation',
    'Department',
    'Subdivision',
    'Block',
  ];

  const lines = [
    headers,
    ...rows.map((r) => [
      r.id,
      r.post_date,
      r.category,
      r.post_description,
      r.facebook_url,
      r.full_name,
      r.designation,
      r.department,
      r.subdivision,
      r.block,
    ]),
  ].map((row) => row.map(esc).join(','));

  res.setHeader(
    'Content-Type',
    'text/csv; charset=utf-8'
  );

  res.setHeader(
    'Content-Disposition',
    'attachment; filename="bhojpur-social-media-posts.csv"'
  );

  res.send('\uFEFF' + lines.join('\r\n'));
});
