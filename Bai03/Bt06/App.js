

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Keyboard,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';

const NOTES_KEY = '@OfflineNoteApp/notes';
const DRAFT_KEY = '@OfflineNoteApp/draft';

const CATEGORIES = ['Tất cả', 'Cá nhân', 'Học tập', 'Công việc', 'Khác'];
const NOTE_CATEGORIES = CATEGORIES.filter(item => item !== 'Tất cả');

const COLORS = {
  background: '#F3F6FC',
  card: '#FFFFFF',
  primary: '#3157D5',
  primaryLight: '#E9EEFF',
  text: '#17233C',
  secondary: '#718096',
  border: '#E1E7F0',
  danger: '#D94343',
  green: '#18865A',
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function showMessage(title, message) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

function confirmMessage(title, message) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }

  return new Promise(resolve => {
    Alert.alert(title, message, [
      { text: 'Hủy', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Đồng ý', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Cá nhân');
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [importantOnly, setImportantOnly] = useState(false);
  const [draftNotice, setDraftNotice] = useState(false);

  const notesRef = useRef([]);
  const draftRef = useRef({
    title: '',
    content: '',
    category: 'Cá nhân',
    editingId: null,
  });
  const loadedRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const saveTimerRef = useRef(null);

  const persistNotes = useCallback(async nextNotes => {
    notesRef.current = nextNotes;
    setNotes(nextNotes);
    await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(nextNotes));
  }, []);

  const persistDraft = useCallback(async draft => {
    draftRef.current = draft;
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      try {
        const [savedNotes, savedDraft] = await Promise.all([
          AsyncStorage.getItem(NOTES_KEY),
          AsyncStorage.getItem(DRAFT_KEY),
        ]);

        if (!mounted) return;

        let parsedNotes = [];

        if (savedNotes) {
          try {
            const value = JSON.parse(savedNotes);
            if (Array.isArray(value)) parsedNotes = value;
          } catch {
            parsedNotes = [];
          }
        }

        notesRef.current = parsedNotes;
        setNotes(parsedNotes);

        if (savedDraft) {
          try {
            const draft = JSON.parse(savedDraft);

            if (
              draft &&
              typeof draft === 'object' &&
              (draft.title || draft.content || draft.editingId)
            ) {
              draftRef.current = draft;
              setTitle(draft.title || '');
              setContent(draft.content || '');
              setCategory(draft.category || 'Cá nhân');
              setEditingId(draft.editingId || null);
              setDraftNotice(true);
            }
          } catch {
            await AsyncStorage.removeItem(DRAFT_KEY);
          }
        }

        loadedRef.current = true;
        setLoading(false);
      } catch (error) {
        if (!mounted) return;
        setLoadError(error?.message || 'Không đọc được dữ liệu đã lưu.');
        setLoading(false);
      }
    }

    loadData();

    return () => {
      mounted = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const currentDraft = useCallback(() => ({
    title,
    content,
    category,
    editingId,
    savedAt: new Date().toISOString(),
  }), [title, content, category, editingId]);

  useEffect(() => {
    if (!loadedRef.current) return;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(() => {
      persistDraft(currentDraft()).catch(error => {
        console.warn('Không thể lưu bản nháp:', error);
      });
    }, 250);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [title, content, category, editingId, currentDraft, persistDraft]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      const wasActive = appStateRef.current === 'active';
      const isLeaving = nextState === 'background' || nextState === 'inactive';

      if (wasActive && isLeaving && loadedRef.current) {
        persistDraft(currentDraft()).catch(error => {
          console.warn('Không thể lưu bản nháp khi app xuống nền:', error);
        });
      }

      appStateRef.current = nextState;
    });

    return () => subscription.remove();
  }, [currentDraft, persistDraft]);

  const resetForm = useCallback(async () => {
    setTitle('');
    setContent('');
    setCategory('Cá nhân');
    setEditingId(null);
    setDraftNotice(false);

    const emptyDraft = {
      title: '',
      content: '',
      category: 'Cá nhân',
      editingId: null,
    };

    draftRef.current = emptyDraft;

    try {
      await AsyncStorage.removeItem(DRAFT_KEY);
    } catch (error) {
      console.warn('Không thể xóa bản nháp:', error);
    }
  }, []);

  const saveNote = useCallback(async () => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    if (!cleanTitle && !cleanContent) {
      showMessage('Chưa có nội dung', 'Nhập tiêu đề hoặc nội dung ghi chú trước.');
      return;
    }

    const now = new Date().toISOString();
    const oldNote = notesRef.current.find(note => note.id === editingId);

    let nextNotes;

    if (editingId) {
      nextNotes = notesRef.current.map(note =>
        note.id === editingId
          ? {
              ...note,
              title: cleanTitle || 'Ghi chú không có tiêu đề',
              content: cleanContent,
              category,
              updatedAt: now,
            }
          : note
      );
    } else {
      nextNotes = [
        {
          id: makeId(),
          title: cleanTitle || 'Ghi chú không có tiêu đề',
          content: cleanContent,
          category,
          important: false,
          createdAt: now,
          updatedAt: now,
        },
        ...notesRef.current,
      ];
    }

    try {
      await persistNotes(nextNotes);
      await resetForm();
      Keyboard.dismiss();
      showMessage(
        'Thành công',
        editingId
          ? 'Đã cập nhật ghi chú.'
          : 'Đã lưu ghi chú.'
      );
    } catch (error) {
      showMessage('Lỗi lưu dữ liệu', error?.message || 'Không thể lưu ghi chú.');
    }
  }, [
    title,
    content,
    category,
    editingId,
    persistNotes,
    resetForm,
  ]);

  const editNote = useCallback(note => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setCategory(NOTE_CATEGORIES.includes(note.category) ? note.category : 'Khác');
    setDraftNotice(false);
    Keyboard.dismiss();
  }, []);

  const deleteNote = useCallback(async note => {
    const ok = await confirmMessage(
      'Xác nhận xóa',
      `Bạn có chắc muốn xóa ghi chú "${note.title}" không?`
    );

    if (!ok) return;

    try {
      await persistNotes(notesRef.current.filter(item => item.id !== note.id));

      if (editingId === note.id) {
        await resetForm();
      }
    } catch (error) {
      showMessage('Lỗi', error?.message || 'Không thể xóa ghi chú.');
    }
  }, [editingId, persistNotes, resetForm]);

  const toggleImportant = useCallback(async note => {
    const nextNotes = notesRef.current.map(item =>
      item.id === note.id
        ? { ...item, important: !item.important, updatedAt: new Date().toISOString() }
        : item
    );

    try {
      await persistNotes(nextNotes);
    } catch (error) {
      showMessage('Lỗi', error?.message || 'Không thể cập nhật ghi chú.');
    }
  }, [persistNotes]);

  const copyNote = useCallback(async note => {
    const textToCopy = `${note.title}\n\n${note.content}`;

    try {
      await Clipboard.setStringAsync(textToCopy);
      showMessage('Clipboard', 'Đã sao chép ghi chú.');
    } catch (error) {
      showMessage('Lỗi', error?.message || 'Không thể sao chép nội dung.');
    }
  }, []);

  const pasteClipboard = useCallback(async () => {
    try {
      const clipboardText = await Clipboard.getStringAsync();

      if (!clipboardText) {
        showMessage('Clipboard trống', 'Chưa có nội dung để dán.');
        return;
      }

      setContent(previous => previous
        ? `${previous}\n${clipboardText}`
        : clipboardText
      );
    } catch (error) {
      showMessage('Lỗi', error?.message || 'Không thể đọc Clipboard.');
    }
  }, []);

  const restoreDraft = useCallback(async () => {
    try {
      const savedDraft = await AsyncStorage.getItem(DRAFT_KEY);

      if (!savedDraft) {
        showMessage('Không có bản nháp', 'Hiện chưa có bản nháp nào được lưu.');
        return;
      }

      const draft = JSON.parse(savedDraft);
      setTitle(draft.title || '');
      setContent(draft.content || '');
      setCategory(draft.category || 'Cá nhân');
      setEditingId(draft.editingId || null);
      setDraftNotice(true);

      showMessage('Đã khôi phục', 'Bản nháp đã được khôi phục.');
    } catch (error) {
      showMessage('Lỗi', error?.message || 'Không thể khôi phục bản nháp.');
    }
  }, []);

  const filteredNotes = notes
    .filter(note => {
      const term = search.trim().toLocaleLowerCase('vi');
      const matchesSearch =
        !term ||
        note.title.toLocaleLowerCase('vi').includes(term) ||
        note.content.toLocaleLowerCase('vi').includes(term);

      const matchesCategory =
        selectedCategory === 'Tất cả' ||
        note.category === selectedCategory;

      const matchesImportant = !importantOnly || note.important;

      return matchesSearch && matchesCategory && matchesImportant;
    })
    .sort((a, b) => {
      if (a.important !== b.important) return a.important ? -1 : 1;
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

  const NoteCard = ({ note }) => {
    const panResponder = useRef(
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 12 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.3,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -75) {
            deleteNote(note);
          } else if (gesture.dx > 75) {
            toggleImportant(note);
          }
        },
      })
    ).current;

    return (
      <View style={styles.swipeWrapper} {...panResponder.panHandlers}>
        <View style={[styles.noteCard, note.important && styles.importantCard]}>
          <View style={styles.noteHeader}>
            <View style={styles.noteTitleArea}>
              <Text style={styles.noteTitle}>
                {note.important ? '★ ' : ''}{note.title}
              </Text>
              <Text style={styles.noteMeta}>
                {note.category} · {formatDate(note.updatedAt)}
              </Text>
            </View>

            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>
                {note.important ? 'Quan trọng' : note.category}
              </Text>
            </View>
          </View>

          <Text style={styles.noteContent} numberOfLines={5}>
            {note.content || '(Không có nội dung)'}
          </Text>

          <View style={styles.noteActions}>
            <Pressable style={styles.smallButton} onPress={() => editNote(note)}>
              <Text style={styles.smallButtonText}>Sửa</Text>
            </Pressable>
            <Pressable style={styles.smallButton} onPress={() => copyNote(note)}>
              <Text style={styles.smallButtonText}>Sao chép</Text>
            </Pressable>
            <Pressable
              style={styles.smallButton}
              onPress={() => toggleImportant(note)}
            >
              <Text style={styles.smallButtonText}>
                {note.important ? 'Bỏ sao' : 'Đánh dấu'}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.smallButton, styles.deleteButton]}
              onPress={() => deleteNote(note)}
            >
              <Text style={styles.deleteButtonText}>Xóa</Text>
            </Pressable>
          </View>

          <Text style={styles.swipeHint}>
            Vuốt trái để xóa · Vuốt phải để đánh dấu quan trọng
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Đang tải ghi chú...</Text>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.pageTitle}>OfflineNoteApp</Text>
        <Text style={styles.errorText}>{loadError}</Text>
        <Text style={styles.mutedText}>
          Kiểm tra AsyncStorage đã được thêm trong Expo Snack chưa.
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />

      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Text style={styles.heroEyebrow}>GHI CHÚ CỦA TÔI</Text>
          <Text style={styles.heroTitle}>OfflineNoteApp</Text>
          <Text style={styles.heroSubtitle}>
            Ghi lại điều cần nhớ, ngay cả khi ngoại tuyến.
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{notes.length}</Text>
              <Text style={styles.statLabel}>Ghi chú</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>
                {notes.filter(note => note.important).length}
              </Text>
              <Text style={styles.statLabel}>Quan trọng</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {editingId ? 'Chỉnh sửa ghi chú' : 'Viết ghi chú mới'}
          </Text>

          {draftNotice && (
            <View style={styles.draftBanner}>
              <Text style={styles.draftBannerText}>
                Bản nháp đã được khôi phục.
              </Text>
              <Pressable onPress={() => setDraftNotice(false)}>
                <Text style={styles.dismissText}>Đóng</Text>
              </Pressable>
            </View>
          )}

          <Text style={styles.fieldLabel}>Tiêu đề</Text>
          <TextInput
            style={styles.input}
            placeholder="Ví dụ: Bài tập cần hoàn thành..."
            value={title}
            onChangeText={setTitle}
            returnKeyType="next"
            maxLength={120}
          />

          <Text style={styles.fieldLabel}>Nội dung</Text>
          <TextInput
            style={[styles.input, styles.contentInput]}
            placeholder="Viết nội dung ghi chú tại đây..."
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
          />

          <Text style={styles.fieldLabel}>Phân loại</Text>
          <View style={styles.chipRow}>
            {NOTE_CATEGORIES.map(item => (
              <Pressable
                key={item}
                style={[
                  styles.chip,
                  category === item && styles.chipActive,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.chipText,
                    category === item && styles.chipTextActive,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.actionRow}>
            <Pressable style={styles.primaryButton} onPress={saveNote}>
              <Text style={styles.primaryButtonText}>
                {editingId ? 'Lưu thay đổi' : 'Lưu ghi chú'}
              </Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={pasteClipboard}>
              <Text style={styles.secondaryButtonText}>Dán</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={restoreDraft}>
              <Text style={styles.secondaryButtonText}>Khôi phục</Text>
            </Pressable>
          </View>

          {editingId && (
            <Pressable style={styles.cancelEditButton} onPress={resetForm}>
              <Text style={styles.cancelEditText}>Hủy chỉnh sửa</Text>
            </Pressable>
          )}

          <Text style={styles.autosaveText}>
            Bản nháp được tự động lưu khi soạn và khi ứng dụng xuống nền.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Danh sách ghi chú</Text>

          <TextInput
            style={styles.input}
            placeholder="Tìm theo tiêu đề hoặc nội dung..."
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />

          <View style={styles.chipRow}>
            {CATEGORIES.map(item => (
              <Pressable
                key={item}
                style={[
                  styles.chip,
                  selectedCategory === item && styles.chipActive,
                ]}
                onPress={() => setSelectedCategory(item)}
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedCategory === item && styles.chipTextActive,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={[
              styles.importantFilter,
              importantOnly && styles.importantFilterActive,
            ]}
            onPress={() => setImportantOnly(value => !value)}
          >
            <Text
              style={[
                styles.importantFilterText,
                importantOnly && styles.importantFilterTextActive,
              ]}
            >
              ★ {importantOnly ? 'Đang xem ghi chú quan trọng' : 'Chỉ xem ghi chú quan trọng'}
            </Text>
          </Pressable>

          <Text style={styles.resultText}>
            Hiển thị {filteredNotes.length} / {notes.length} ghi chú
          </Text>

          {filteredNotes.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>📝</Text>
              <Text style={styles.emptyTitle}>Chưa có ghi chú phù hợp</Text>
              <Text style={styles.mutedText}>
                Hãy thêm ghi chú mới hoặc thay đổi bộ lọc.
              </Text>
            </View>
          ) : (
            filteredNotes.map(note => <NoteCard key={note.id} note={note} />)
          )}
        </View>

        <Text style={styles.footer}>
          OfflineNoteApp · Dữ liệu lưu trên thiết bị
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    width: '100%',
    maxWidth: 850,
    alignSelf: 'center',
    padding: 16,
    paddingBottom: 36,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.secondary,
  },
  hero: {
    backgroundColor: COLORS.primary,
    padding: 22,
    borderRadius: 20,
    marginBottom: 16,
  },
  heroEyebrow: {
    color: '#DDE5FF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '900',
    marginTop: 8,
  },
  heroSubtitle: {
    color: '#E5EAFF',
    fontSize: 14,
    marginTop: 6,
    lineHeight: 21,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    padding: 12,
    borderRadius: 12,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#E5EAFF',
    marginTop: 3,
  },
  section: {
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: '#FBFCFF',
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 8,
  },
  contentInput: {
    minHeight: 120,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 30,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  chipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  chipText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  secondaryButton: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 10,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  cancelEditButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
  },
  cancelEditText: {
    color: COLORS.danger,
    fontWeight: '700',
  },
  autosaveText: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.secondary,
    marginTop: 12,
  },
  draftBanner: {
    backgroundColor: '#FFF5D9',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  draftBannerText: {
    color: '#825A00',
    flex: 1,
    fontSize: 12,
  },
  dismissText: {
    color: '#825A00',
    fontWeight: '800',
  },
  importantFilter: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignSelf: 'flex-start',
    marginVertical: 6,
  },
  importantFilterActive: {
    backgroundColor: '#FFF4D5',
    borderColor: '#F0C45B',
  },
  importantFilterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  importantFilterTextActive: {
    color: '#825A00',
  },
  resultText: {
    fontSize: 12,
    color: COLORS.secondary,
    marginVertical: 10,
  },
  swipeWrapper: {
    marginBottom: 10,
  },
  noteCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  importantCard: {
    borderColor: '#F0C45B',
    backgroundColor: '#FFFCF3',
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  noteTitleArea: {
    flex: 1,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  noteMeta: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 5,
  },
  categoryBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
  },
  categoryBadgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  noteContent: {
    fontSize: 13,
    lineHeight: 20,
    color: '#4A5568',
    marginTop: 12,
  },
  noteActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 14,
  },
  smallButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  smallButtonText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 11,
  },
  deleteButton: {
    backgroundColor: '#FDECEC',
  },
  deleteButtonText: {
    color: COLORS.danger,
    fontWeight: '800',
    fontSize: 11,
  },
  swipeHint: {
    fontSize: 10,
    color: '#98A2B3',
    marginTop: 12,
  },
  emptyBox: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#F8FAFF',
    borderRadius: 12,
  },
  emptyIcon: {
    fontSize: 30,
    marginBottom: 8,
  },
  emptyTitle: {
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  mutedText: {
    color: COLORS.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorText: {
    color: COLORS.danger,
    textAlign: 'center',
    marginVertical: 12,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
  },
  footer: {
    textAlign: 'center',
    color: '#98A2B3',
    fontSize: 11,
    paddingVertical: 12,
  },
});
