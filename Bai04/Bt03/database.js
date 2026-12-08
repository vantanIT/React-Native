
import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';

const isWeb = Platform.OS === 'web';
const DB_NAME = 'StudentApp.db';
const STORAGE_KEY = 'StudentApp_data_v1';

let dbPromise = null;

const initialClasses = [
  { id: 1, name: 'Lớp CNTT 1' },
  { id: 2, name: 'Lớp CNTT 2' },
  { id: 3, name: 'Lớp CNTT 3' },
];

const initialStudents = [
  ['SV001', 'Nguyễn Văn An', 'an@example.com', '0900000001', 8.5, 1],
  ['SV002', 'Trần Văn Bình', 'binh@example.com', '0900000002', 7.5, 2],
  ['SV003', 'Lê Thị Chi', 'chi@example.com', '0900000003', 9.0, 3],
  ['SV004', 'Phạm Văn Dũng', 'dung@example.com', '0900000004', 6.5, 1],
  ['SV005', 'Hoàng Thị Hà', 'ha@example.com', '0900000005', 8.0, 2],
  ['SV006', 'Võ Minh Khang', 'khang@example.com', '0900000006', 7.0, 3],
  ['SV007', 'Đặng Ngọc Lan', 'lan@example.com', '0900000007', 9.2, 1],
  ['SV008', 'Bùi Quốc Minh', 'minh@example.com', '0900000008', 6.8, 2],
  ['SV009', 'Đỗ Thanh Nam', 'nam@example.com', '0900000009', 8.3, 3],
  ['SV010', 'Phan Thị Oanh', 'oanh@example.com', '0900000010', 7.7, 1],
  ['SV011', 'Nguyễn Đức Phúc', 'phuc@example.com', '0900000011', 8.1, 2],
  ['SV012', 'Trần Thị Quỳnh', 'quynh@example.com', '0900000012', 9.1, 3],
  ['SV013', 'Lê Hoàng Sơn', 'son@example.com', '0900000013', 6.9, 1],
  ['SV014', 'Phạm Thị Trang', 'trang@example.com', '0900000014', 7.9, 2],
  ['SV015', 'Hoàng Văn Tuấn', 'tuan@example.com', '0900000015', 8.7, 3],
  ['SV016', 'Võ Thị Uyên', 'uyen@example.com', '0900000016', 7.2, 1],
  ['SV017', 'Đặng Văn Việt', 'viet@example.com', '0900000017', 8.4, 2],
  ['SV018', 'Bùi Thị Xuân', 'xuan@example.com', '0900000018', 9.3, 3],
  ['SV019', 'Đỗ Minh Yến', 'yen@example.com', '0900000019', 6.7, 1],
  ['SV020', 'Phan Quốc Bảo', 'bao@example.com', '0900000020', 8.6, 2],
];

let webData = null;

function createInitialData() {
  return {
    classes: initialClasses.map(item => ({ ...item })),
    students: initialStudents.map((s, i) => ({
      id: i + 1,
      code: s[0],
      fullname: s[1],
      email: s[2],
      phone: s[3],
      score: s[4],
      class_id: s[5],
    })),
    nextClassId: 4,
    nextStudentId: 21,
  };
}

function saveWebData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(webData));
}

async function initWebDatabase() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved) {
    try {
      webData = JSON.parse(saved);

      if (
        !Array.isArray(webData.classes) ||
        !Array.isArray(webData.students)
      ) {
        webData = createInitialData();
        saveWebData();
      }
    } catch {
      webData = createInitialData();
      saveWebData();
    }
  } else {
    webData = createInitialData();
    saveWebData();
  }
}

async function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }

  return dbPromise;
}

export async function initDatabase() {
  if (isWeb) {
    if (typeof localStorage === 'undefined') {
      throw new Error('Trình duyệt không hỗ trợ localStorage.');
    }

    await initWebDatabase();
    return;
  }

  const db = await getDb();

  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER NOT NULL,
      code TEXT NOT NULL UNIQUE,
      fullname TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      score REAL DEFAULT 0,
      FOREIGN KEY (class_id) REFERENCES classes(id)
        ON DELETE CASCADE
    );
  `);

  const result = await db.getFirstAsync(
    'SELECT COUNT(*) AS total FROM classes'
  );

  if (result.total === 0) {
    await db.withTransactionAsync(async () => {
      for (const item of initialClasses) {
        await db.runAsync(
          'INSERT INTO classes (name) VALUES (?)',
          item.name
        );
      }

      for (const s of initialStudents) {
        await db.runAsync(
          `INSERT INTO students
           (code, fullname, email, phone, score, class_id)
           VALUES (?, ?, ?, ?, ?, ?)`,
          ...s
        );
      }
    });
  }
}

export async function getClasses() {
  if (isWeb) {
    return [...webData.classes].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  const db = await getDb();
  return db.getAllAsync('SELECT * FROM classes ORDER BY name');
}

export async function getStudents(
  keyword = '',
  classId = null,
  sortBy = 'fullname'
) {
  const search = keyword.trim().toLocaleLowerCase('vi');

  if (isWeb) {
    let result = webData.students
      .filter(s => {
        const match =
          s.code.toLocaleLowerCase('vi').includes(search) ||
          s.fullname.toLocaleLowerCase('vi').includes(search);

        return match && (classId == null || s.class_id === classId);
      })
      .map(s => ({
        ...s,
        className:
          webData.classes.find(c => c.id === s.class_id)?.name || 'Không có lớp',
      }));

    result.sort((a, b) =>
      sortBy === 'score'
        ? b.score - a.score
        : a.fullname.localeCompare(b.fullname, 'vi')
    );

    return result;
  }

  const db = await getDb();
  const order =
    sortBy === 'score'
      ? 'students.score DESC'
      : 'students.fullname COLLATE NOCASE';

  if (classId != null) {
    return db.getAllAsync(
      `SELECT students.*, classes.name AS className
       FROM students
       JOIN classes ON students.class_id = classes.id
       WHERE (students.code LIKE ? OR students.fullname LIKE ?)
         AND students.class_id = ?
       ORDER BY ${order}`,
      `%${keyword.trim()}%`,
      `%${keyword.trim()}%`,
      classId
    );
  }

  return db.getAllAsync(
    `SELECT students.*, classes.name AS className
     FROM students
     JOIN classes ON students.class_id = classes.id
     WHERE students.code LIKE ? OR students.fullname LIKE ?
     ORDER BY ${order}`,
    `%${keyword.trim()}%`,
    `%${keyword.trim()}%`
  );
}

export async function saveClass(name, id = null) {
  const cleanName = name.trim();

  if (!cleanName) throw new Error('Tên lớp không được để trống.');

  if (isWeb) {
    const duplicate = webData.classes.some(
      c => c.name.toLocaleLowerCase('vi') === cleanName.toLocaleLowerCase('vi')
        && c.id !== id
    );

    if (duplicate) throw new Error('Tên lớp đã tồn tại.');

    if (id == null) {
      webData.classes.push({
        id: webData.nextClassId++,
        name: cleanName,
      });
    } else {
      const item = webData.classes.find(c => c.id === id);
      if (item) item.name = cleanName;
    }

    saveWebData();
    return;
  }

  const db = await getDb();

  if (id == null) {
    return db.runAsync('INSERT INTO classes (name) VALUES (?)', cleanName);
  }

  return db.runAsync(
    'UPDATE classes SET name = ? WHERE id = ?',
    cleanName,
    id
  );
}

export async function deleteClass(id) {
  if (isWeb) {
    webData.classes = webData.classes.filter(c => c.id !== id);
    webData.students = webData.students.filter(s => s.class_id !== id);
    saveWebData();
    return;
  }

  const db = await getDb();
  await db.runAsync('DELETE FROM classes WHERE id = ?', id);
}

export async function saveStudent(student, id = null) {
  const clean = {
    class_id: Number(student.class_id),
    code: student.code.trim(),
    fullname: student.fullname.trim(),
    email: (student.email || '').trim(),
    phone: (student.phone || '').trim(),
    score: Number(student.score),
  };

  if (!clean.code || !clean.fullname || !clean.class_id) {
    throw new Error('Vui lòng nhập mã, họ tên và chọn lớp.');
  }

  if (
    !Number.isFinite(clean.score) ||
    clean.score < 0 ||
    clean.score > 10
  ) {
    throw new Error('Điểm phải nằm trong khoảng từ 0 đến 10.');
  }

  if (isWeb) {
    const duplicate = webData.students.some(
      s => s.code.toLowerCase() === clean.code.toLowerCase() && s.id !== id
    );

    if (duplicate) throw new Error('Mã sinh viên đã tồn tại.');

    if (!webData.classes.some(c => c.id === clean.class_id)) {
      throw new Error('Lớp đã chọn không tồn tại.');
    }

    if (id == null) {
      webData.students.push({
        ...clean,
        id: webData.nextStudentId++,
      });
    } else {
      const index = webData.students.findIndex(s => s.id === id);
      if (index !== -1) {
        webData.students[index] = { ...clean, id };
      }
    }

    saveWebData();
    return;
  }

  const db = await getDb();

  if (id == null) {
    return db.runAsync(
      `INSERT INTO students
       (class_id, code, fullname, email, phone, score)
       VALUES (?, ?, ?, ?, ?, ?)`,
      clean.class_id,
      clean.code,
      clean.fullname,
      clean.email,
      clean.phone,
      clean.score
    );
  }

  return db.runAsync(
    `UPDATE students
     SET class_id = ?, code = ?, fullname = ?, email = ?, phone = ?, score = ?
     WHERE id = ?`,
    clean.class_id,
    clean.code,
    clean.fullname,
    clean.email,
    clean.phone,
    clean.score,
    id
  );
}

export async function deleteStudent(id) {
  if (isWeb) {
    webData.students = webData.students.filter(s => s.id !== id);
    saveWebData();
    return;
  }

  const db = await getDb();
  await db.runAsync('DELETE FROM students WHERE id = ?', id);
}

export async function getClassStats() {
  if (isWeb) {
    return webData.classes.map(c => {
      const students = webData.students.filter(s => s.class_id === c.id);
      const average = students.length
        ? students.reduce((sum, s) => sum + s.score, 0) / students.length
        : null;

      return {
        id: c.id,
        name: c.name,
        studentCount: students.length,
        averageScore: average == null ? null : Number(average.toFixed(2)),
      };
    });
  }

  const db = await getDb();

  return db.getAllAsync(`
    SELECT classes.id, classes.name,
           COUNT(students.id) AS studentCount,
           ROUND(AVG(students.score), 2) AS averageScore
    FROM classes
    LEFT JOIN students ON classes.id = students.class_id
    GROUP BY classes.id, classes.name
    ORDER BY classes.name
  `);
}

