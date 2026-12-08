import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  initDatabase,
  getClasses,
  getStudents,
  saveClass,
  deleteClass,
  saveStudent,
  deleteStudent,
  getClassStats,
} from './database';

function notify(title, message) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

function confirmAction(title, message, onConfirm) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Hủy', style: 'cancel' },
    {
      text: 'Xác nhận',
      style: 'destructive',
      onPress: onConfirm,
    },
  ]);
}

function ActionButton({
  title,
  onPress,
  type = 'primary',
  disabled = false,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${type}`],
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          type === 'light' && styles.buttonTextDark,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.multilineInput,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94a3b8"
        keyboardType={keyboardType}
        autoCapitalize="none"
        multiline={multiline}
      />
    </View>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState([]);

  const [keyword, setKeyword] = useState('');
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [sortBy, setSortBy] = useState('fullname');

  const [className, setClassName] = useState('');
  const [editingClassId, setEditingClassId] = useState(null);

  const [studentCode, setStudentCode] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentScore, setStudentScore] = useState('');
  const [studentClassId, setStudentClassId] = useState(null);
  const [editingStudentId, setEditingStudentId] = useState(null);

  useEffect(() => {
    startApp();
  }, []);

  async function startApp() {
    setLoading(true);
    setError('');

    try {
      await initDatabase();

      const [classRows, studentRows, statRows] = await Promise.all([
        getClasses(),
        getStudents('', null, 'fullname'),
        getClassStats(),
      ]);

      setClasses(classRows);
      setStudents(studentRows);
      setStats(statRows);

      if (classRows.length > 0) {
        setStudentClassId(classRows[0].id);
      }

      setReady(true);
    } catch (e) {
      console.error('Database initialization error:', e);
      setError(
        e?.message ||
        'Không thể khởi tạo SQLite. Hãy kiểm tra cấu hình expo-sqlite và thử tải lại ứng dụng.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function refreshData(
    search = keyword,
    classFilter = selectedClassId,
    sort = sortBy
  ) {
    const [classRows, studentRows, statRows] = await Promise.all([
      getClasses(),
      getStudents(search, classFilter, sort),
      getClassStats(),
    ]);

    setClasses(classRows);
    setStudents(studentRows);
    setStats(statRows);

    if (
      studentClassId === null &&
      classRows.length > 0
    ) {
      setStudentClassId(classRows[0].id);
    }

    return { classRows, studentRows, statRows };
  }

  async function handleSearch() {
    setLoading(true);
    try {
      await refreshData(keyword, selectedClassId, sortBy);
    } catch (e) {
      notify('Lỗi tìm kiếm', e?.message || 'Không thể tìm sinh viên.');
    } finally {
      setLoading(false);
    }
  }

  async function handleFilter(classId) {
    setSelectedClassId(classId);
    setLoading(true);

    try {
      await refreshData(keyword, classId, sortBy);
    } catch (e) {
      notify('Lỗi lọc dữ liệu', e?.message || 'Không thể lọc sinh viên.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSort(nextSort) {
    setSortBy(nextSort);
    setLoading(true);

    try {
      await refreshData(keyword, selectedClassId, nextSort);
    } catch (e) {
      notify('Lỗi sắp xếp', e?.message || 'Không thể sắp xếp sinh viên.');
    } finally {
      setLoading(false);
    }
  }

  function resetClassForm() {
    setClassName('');
    setEditingClassId(null);
  }

  async function handleSaveClass() {
    if (!className.trim()) {
      notify('Thiếu thông tin', 'Vui lòng nhập tên lớp.');
      return;
    }

    setLoading(true);

    try {
      await saveClass(className, editingClassId);
      resetClassForm();
      await refreshData();
      notify(
        'Thành công',
        editingClassId ? 'Đã cập nhật lớp học.' : 'Đã thêm lớp học.'
      );
    } catch (e) {
      notify(
        'Không thể lưu lớp',
        e?.message || 'Tên lớp có thể đã tồn tại.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleEditClass(item) {
    setEditingClassId(item.id);
    setClassName(item.name);
  }

  async function performDeleteClass(id) {
    setLoading(true);

    try {
      await deleteClass(id);

      const remainingClasses = await getClasses();

      const nextSelectedClass =
        selectedClassId === id ? null : selectedClassId;

      const nextStudentClass =
        studentClassId === id
          ? (remainingClasses[0]?.id ?? null)
          : studentClassId;

      setSelectedClassId(nextSelectedClass);
      setStudentClassId(nextStudentClass);

      if (editingClassId === id) {
        resetClassForm();
      }

      await refreshData(keyword, nextSelectedClass, sortBy);
      notify(
        'Đã xóa lớp',
        'Lớp và các sinh viên thuộc lớp đã được xóa.'
      );
    } catch (e) {
      notify('Không thể xóa lớp', e?.message || 'Đã xảy ra lỗi.');
    } finally {
      setLoading(false);
    }
  }

  function handleDeleteClass(item) {
    confirmAction(
      'Xóa lớp học',
      `Bạn có chắc muốn xóa "${item.name}" không? Sinh viên thuộc lớp này cũng sẽ bị xóa.`,
      () => performDeleteClass(item.id)
    );
  }

  function resetStudentForm() {
    setStudentCode('');
    setStudentName('');
    setStudentEmail('');
    setStudentPhone('');
    setStudentScore('');
    setEditingStudentId(null);

    if (classes.length > 0) {
      setStudentClassId(classes[0].id);
    } else {
      setStudentClassId(null);
    }
  }

  async function handleSaveStudent() {
    if (
      !studentCode.trim() ||
      !studentName.trim() ||
      studentClassId === null
    ) {
      notify(
        'Thiếu thông tin',
        'Vui lòng nhập mã, họ tên và chọn lớp.'
      );
      return;
    }

    const parsedScore =
      studentScore.trim() === '' ? 0 : Number(studentScore);

    if (
      !Number.isFinite(parsedScore) ||
      parsedScore < 0 ||
      parsedScore > 10
    ) {
      notify('Điểm không hợp lệ', 'Điểm phải từ 0 đến 10.');
      return;
    }

    const student = {
      class_id: studentClassId,
      code: studentCode,
      fullname: studentName,
      email: studentEmail,
      phone: studentPhone,
      score: parsedScore,
    };

    setLoading(true);

    try {
      await saveStudent(student, editingStudentId);
      resetStudentForm();
      await refreshData();
      notify(
        'Thành công',
        editingStudentId
          ? 'Đã cập nhật thông tin sinh viên.'
          : 'Đã thêm sinh viên.'
      );
    } catch (e) {
      const message = String(e?.message || '');

      if (message.includes('UNIQUE')) {
        notify(
          'Trùng mã sinh viên',
          'Mã sinh viên này đã tồn tại. Hãy nhập mã khác.'
        );
      } else {
        notify('Không thể lưu sinh viên', message || 'Đã xảy ra lỗi.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleEditStudent(item) {
    setEditingStudentId(item.id);
    setStudentCode(item.code);
    setStudentName(item.fullname);
    setStudentEmail(item.email || '');
    setStudentPhone(item.phone || '');
    setStudentScore(String(item.score ?? 0));
    setStudentClassId(item.class_id);
  }

  async function performDeleteStudent(id) {
    setLoading(true);

    try {
      await deleteStudent(id);
      await refreshData();
      notify('Thành công', 'Đã xóa sinh viên.');
    } catch (e) {
      notify('Không thể xóa sinh viên', e?.message || 'Đã xảy ra lỗi.');
    } finally {
      setLoading(false);
    }
  }

  function handleDeleteStudent(item) {
    confirmAction(
      'Xóa sinh viên',
      `Bạn có chắc muốn xóa ${item.fullname} (${item.code}) không?`,
      () => performDeleteStudent(item.id)
    );
  }

  if (!ready) {
    return (
      <View style={styles.loadingScreen}>
        <StatusBar barStyle="dark-content" />
        {loading && <ActivityIndicator size="large" color="#2563eb" />}
        <Text style={styles.loadingTitle}>
          {error ? 'Chưa khởi tạo được cơ sở dữ liệu' : 'StudentApp'}
        </Text>
        <Text style={styles.loadingText}>
          {error || 'Đang khởi tạo cơ sở dữ liệu...'}
        </Text>

        {error ? (
          <ActionButton
            title="Thử khởi tạo lại"
            onPress={startApp}
          />
        ) : null}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.app}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" backgroundColor="#102a43" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>STUDENT MANAGEMENT SYSTEM</Text>
          <Text style={styles.heroTitle}>StudentApp</Text>
          <Text style={styles.heroSubtitle}>
            Quản lý lớp học và kết quả học tập
          </Text>

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNumber}>{classes.length}</Text>
              <Text style={styles.heroStatLabel}>Lớp học</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNumber}>{students.length}</Text>
              <Text style={styles.heroStatLabel}>Sinh viên đang hiển thị</Text>
            </View>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingBar}>
            <ActivityIndicator color="#2563eb" />
            <Text style={styles.loadingBarText}>Đang cập nhật dữ liệu...</Text>
          </View>
        ) : null}

        <View style={styles.panel}>
          <Text style={styles.sectionNumber}>01 / CLASSROOM</Text>
          <Text style={styles.sectionTitle}>Quản lý lớp học</Text>
          <Text style={styles.description}>
            Thêm lớp mới, chỉnh sửa tên hoặc xóa lớp không còn sử dụng.
          </Text>

          <Field
            label="Tên lớp"
            value={className}
            onChangeText={setClassName}
            placeholder="Ví dụ: CNTT 4"
          />

          <View style={styles.inlineButtons}>
            <ActionButton
              title={editingClassId ? 'Lưu thay đổi' : '＋ Thêm lớp'}
              onPress={handleSaveClass}
              disabled={loading}
            />
            {editingClassId !== null ? (
              <ActionButton
                title="Hủy sửa"
                type="light"
                onPress={resetClassForm}
              />
            ) : null}
          </View>

          <Text style={styles.subheading}>Danh sách lớp</Text>

          {classes.length === 0 ? (
            <Text style={styles.emptyText}>Chưa có lớp học. Hãy thêm lớp.</Text>
          ) : (
            classes.map((item) => {
              const stat = stats.find((row) => row.id === item.id);

              return (
                <View key={item.id} style={styles.classCard}>
                  <View style={styles.flexOne}>
                    <Text style={styles.className}>{item.name}</Text>
                    <Text style={styles.muted}>
                      {stat?.studentCount ?? 0} sinh viên · Điểm TB:{' '}
                      {stat?.averageScore == null
                        ? 'Chưa có'
                        : Number(stat.averageScore).toFixed(2)}
                    </Text>
                  </View>

                  <View style={styles.classActions}>
                    <ActionButton
                      title="Sửa"
                      type="light"
                      onPress={() => handleEditClass(item)}
                      disabled={loading}
                    />
                    <ActionButton
                      title="Xóa"
                      type="danger"
                      onPress={() => handleDeleteClass(item)}
                      disabled={loading}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.panel}>
          <Text style={styles.sectionNumber}>02 / STUDENT PROFILE</Text>
          <Text style={styles.sectionTitle}>
            {editingStudentId !== null
              ? 'Cập nhật sinh viên'
              : 'Thêm sinh viên'}
          </Text>
          <Text style={styles.description}>
            Mã sinh viên không được trùng. Điểm hợp lệ từ 0 đến 10.
          </Text>

          <Field
            label="Mã sinh viên *"
            value={studentCode}
            onChangeText={setStudentCode}
            placeholder="Ví dụ: SV021"
          />
          <Field
            label="Họ và tên *"
            value={studentName}
            onChangeText={setStudentName}
            placeholder="Nhập họ và tên"
          />
          <Field
            label="Email"
            value={studentEmail}
            onChangeText={setStudentEmail}
            placeholder="sinhvien@example.com"
            keyboardType="email-address"
          />
          <Field
            label="Số điện thoại"
            value={studentPhone}
            onChangeText={setStudentPhone}
            placeholder="Nhập số điện thoại"
            keyboardType="phone-pad"
          />
          <Field
            label="Điểm"
            value={studentScore}
            onChangeText={setStudentScore}
            placeholder="0 - 10"
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>Chọn lớp *</Text>
          <View style={styles.choiceList}>
            {classes.map((item) => {
              const selected = studentClassId === item.id;

              return (
                <Pressable
                  key={item.id}
                  onPress={() => setStudentClassId(item.id)}
                  style={[
                    styles.choice,
                    selected && styles.choiceSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      selected && styles.choiceTextSelected,
                    ]}
                  >
                    {selected ? '✓  ' : ''}{item.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.inlineButtons}>
            <ActionButton
              title={
                editingStudentId !== null
                  ? 'Lưu sinh viên'
                  : '＋ Thêm sinh viên'
              }
              onPress={handleSaveStudent}
              disabled={loading || classes.length === 0}
            />
            {editingStudentId !== null ? (
              <ActionButton
                title="Hủy sửa"
                type="light"
                onPress={resetStudentForm}
              />
            ) : null}
          </View>

          {classes.length === 0 ? (
            <Text style={styles.warningText}>
              Cần tạo ít nhất một lớp trước khi thêm sinh viên.
            </Text>
          ) : null}
        </View>

        <View style={styles.panel}>
          <Text style={styles.sectionNumber}>03 / STUDENT DIRECTORY</Text>
          <Text style={styles.sectionTitle}>Danh sách sinh viên</Text>

          <Field
            label="Tìm theo mã hoặc họ tên"
            value={keyword}
            onChangeText={setKeyword}
            placeholder="Nhập từ khóa tìm kiếm"
          />

          <ActionButton
            title="Tìm kiếm"
            onPress={handleSearch}
            disabled={loading}
          />

          <Text style={styles.label}>Lọc theo lớp</Text>
          <View style={styles.choiceList}>
            <Pressable
              onPress={() => handleFilter(null)}
              style={[
                styles.choice,
                selectedClassId === null && styles.choiceSelected,
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  selectedClassId === null && styles.choiceTextSelected,
                ]}
              >
                {selectedClassId === null ? '✓  ' : ''}Tất cả lớp
              </Text>
            </Pressable>

            {classes.map((item) => {
              const selected = selectedClassId === item.id;

              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleFilter(item.id)}
                  style={[
                    styles.choice,
                    selected && styles.choiceSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceText,
                      selected && styles.choiceTextSelected,
                    ]}
                  >
                    {selected ? '✓  ' : ''}{item.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Sắp xếp danh sách</Text>
          <View style={styles.inlineButtons}>
            <ActionButton
              title={sortBy === 'fullname' ? '✓ Theo tên' : 'Theo tên'}
              type={sortBy === 'fullname' ? 'primary' : 'light'}
              onPress={() => handleSort('fullname')}
              disabled={loading}
            />
            <ActionButton
              title={sortBy === 'score' ? '✓ Theo điểm' : 'Theo điểm'}
              type={sortBy === 'score' ? 'primary' : 'light'}
              onPress={() => handleSort('score')}
              disabled={loading}
            />
          </View>

          <View style={styles.resultHeader}>
            <Text style={styles.subheading}>Kết quả</Text>
            <Text style={styles.resultCount}>
              {students.length} sinh viên
            </Text>
          </View>

          {students.length === 0 ? (
            <Text style={styles.emptyText}>
              Không tìm thấy sinh viên phù hợp.
            </Text>
          ) : (
            students.map((item) => (
              <View key={item.id} style={styles.studentCard}>
                <View style={styles.studentCardTop}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {(item.fullname || '?').trim().charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.flexOne}>
                    <Text style={styles.studentName}>{item.fullname}</Text>
                    <Text style={styles.studentCode}>{item.code}</Text>
                  </View>

                  <View style={styles.scoreBadge}>
                    <Text style={styles.scoreValue}>
                      {Number(item.score).toFixed(1)}
                    </Text>
                    <Text style={styles.scoreCaption}>ĐIỂM</Text>
                  </View>
                </View>

                <View style={styles.studentInfo}>
                  <Text style={styles.infoText}>
                    Lớp: {item.className}
                  </Text>
                  <Text style={styles.infoText}>
                    Email: {item.email || 'Chưa có'}
                  </Text>
                  <Text style={styles.infoText}>
                    Điện thoại: {item.phone || 'Chưa có'}
                  </Text>
                </View>

                <View style={styles.inlineButtons}>
                  <ActionButton
                    title="Sửa thông tin"
                    type="light"
                    onPress={() => handleEditStudent(item)}
                    disabled={loading}
                  />
                  <ActionButton
                    title="Xóa"
                    type="danger"
                    onPress={() => handleDeleteStudent(item)}
                    disabled={loading}
                  />
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.panel}>
          <Text style={styles.sectionNumber}>04 / CLASS ANALYTICS</Text>
          <Text style={styles.sectionTitle}>Thống kê theo lớp</Text>

          {stats.map((item) => (
            <View key={item.id} style={styles.statRow}>
              <View style={styles.flexOne}>
                <Text style={styles.statClassName}>{item.name}</Text>
                <Text style={styles.muted}>
                  {item.studentCount} sinh viên
                </Text>
              </View>

              <View style={styles.statRight}>
                <Text style={styles.statAverage}>
                  {item.averageScore == null
                    ? '—'
                    : Number(item.averageScore).toFixed(2)}
                </Text>
                <Text style={styles.muted}>Điểm trung bình</Text>
              </View>
            </View>
          ))}

          <ActionButton
            title="Làm mới dữ liệu"
            type="light"
            onPress={async () => {
              setLoading(true);
              try {
                await refreshData();
                notify('Hoàn tất', 'Dữ liệu đã được tải lại.');
              } catch (e) {
                notify('Lỗi', e?.message || 'Không thể tải lại dữ liệu.');
              } finally {
                setLoading(false);
              }
            }}
            disabled={loading}
          />
        </View>

        <Text style={styles.footer}>
          StudentApp · React Native + Expo SQLite
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 920,
    alignSelf: 'center',
    padding: 16,
    paddingBottom: 40,
  },
  hero: {
    backgroundColor: '#102a43',
    padding: 24,
    borderRadius: 20,
    marginBottom: 16,
  },
  eyebrow: {
    color: '#93c5fd',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 10,
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '900',
  },
  heroSubtitle: {
    color: '#dbeafe',
    fontSize: 14,
    marginTop: 6,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
  },
  heroStat: {
    flex: 1,
  },
  heroStatNumber: {
    color: '#ffffff',
    fontSize: 27,
    fontWeight: '800',
  },
  heroStatLabel: {
    color: '#cbd5e1',
    fontSize: 12,
    marginTop: 3,
  },
  heroStatDivider: {
    width: 1,
    height: 42,
    backgroundColor: '#486581',
    marginHorizontal: 18,
  },
  panel: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  sectionNumber: {
    color: '#2563eb',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 7,
  },
  sectionTitle: {
    color: '#102a43',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 7,
  },
  description: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 14,
  },
  subheading: {
    color: '#1e293b',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 18,
    marginBottom: 10,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    minHeight: 44,
  },
  multilineInput: {
    minHeight: 85,
    textAlignVertical: 'top',
  },
  inlineButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  button: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button_primary: {
    backgroundColor: '#2563eb',
  },
  button_light: {
    backgroundColor: '#eaf1fb',
    borderWidth: 1,
    borderColor: '#d5e2f3',
  },
  button_danger: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  buttonTextDark: {
    color: '#1e40af',
  },
  classCard: {
    padding: 13,
    backgroundColor: '#f8fafc',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 9,
    gap: 10,
  },
  flexOne: {
    flex: 1,
  },
  className: {
    color: '#102a43',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 5,
  },
  muted: {
    color: '#64748b',
    fontSize: 12,
    lineHeight: 18,
  },
  classActions: {
    flexDirection: 'row',
    gap: 8,
    alignSelf: 'flex-start',
  },
  choiceList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  choice: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
    borderRadius: 9,
    paddingVertical: 10,
    paddingHorizontal: 13,
  },
  choiceSelected: {
    backgroundColor: '#dbeafe',
    borderColor: '#2563eb',
  },
  choiceText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '700',
  },
  choiceTextSelected: {
    color: '#1d4ed8',
  },
  warningText: {
    color: '#b45309',
    marginTop: 10,
    fontSize: 12,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  resultCount: {
    color: '#2563eb',
    fontSize: 12,
    fontWeight: '800',
  },
  studentCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 13,
    padding: 14,
    marginBottom: 10,
  },
  studentCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#1d4ed8',
    fontSize: 19,
    fontWeight: '900',
  },
  studentName: {
    color: '#102a43',
    fontSize: 15,
    fontWeight: '800',
  },
  studentCode: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 4,
  },
  scoreBadge: {
    minWidth: 52,
    alignItems: 'center',
    backgroundColor: '#dcfce7',
    borderRadius: 10,
    padding: 8,
  },
  scoreValue: {
    color: '#166534',
    fontSize: 18,
    fontWeight: '900',
  },
  scoreCaption: {
    color: '#166534',
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  studentInfo: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    marginTop: 12,
    paddingTop: 10,
    gap: 5,
  },
  infoText: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 18,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  statClassName: {
    color: '#102a43',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  statRight: {
    alignItems: 'flex-end',
  },
  statAverage: {
    color: '#2563eb',
    fontSize: 21,
    fontWeight: '900',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
    paddingVertical: 16,
    textAlign: 'center',
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  loadingTitle: {
    color: '#102a43',
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  loadingText: {
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 10,
  },
  loadingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 10,
  },
  loadingBarText: {
    color: '#64748b',
    fontSize: 12,
  },
  footer: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 11,
    paddingVertical: 10,
  },
});
