
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, StyleSheet, Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CATEGORIES = ['Tất cả', 'Học tập', 'Cá nhân', 'Công việc'];

export default function App() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Học tập');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('Tất cả');
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      const data = await AsyncStorage.getItem('notes');
      if (data) setNotes(JSON.parse(data));
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể đọc ghi chú.');
    }
  };

  const saveNotes = async (data) => {
    setNotes(data);
    try {
      await AsyncStorage.setItem('notes', JSON.stringify(data));
    } catch (error) {
      Alert.alert('Lỗi', 'Không thể lưu ghi chú.');
    }
  };

  const saveNote = () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Thông báo', 'Nhập tiêu đề và nội dung ghi chú.');
      return;
    }

    const note = {
      id: editId || Date.now().toString(),
      title: title.trim(),
      content: content.trim(),
      category,
      updatedAt: new Date().toLocaleString('vi-VN'),
    };

    let updated;
    if (editId) {
      updated = notes.map(item => item.id === editId ? note : item);
    } else {
      updated = [note, ...notes];
    }

    saveNotes(updated);
    clearForm();
  };

  const editNote = (note) => {
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category);
    setEditId(note.id);
  };

  const deleteNote = (id) => {
    Alert.alert('Xóa ghi chú', 'Bạn có chắc muốn xóa ghi chú này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => saveNotes(notes.filter(item => item.id !== id)),
      },
    ]);
  };

  const clearForm = () => {
    setTitle('');
    setContent('');
    setCategory('Học tập');
    setEditId(null);
  };

  const filteredNotes = notes.filter(note => {
    const matchesSearch =
      note.title.toLowerCase().includes(search.toLowerCase()) ||
      note.content.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      selected === 'Tất cả' || note.category === selected;

    return matchesSearch && matchesCategory;
  });

  const counts = notes.reduce((result, note) => {
    result[note.category] = (result[note.category] || 0) + 1;
    return result;
  }, {});

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>My Notebook</Text>
      <Text style={styles.subtitle}>
        Ghi lại những điều quan trọng của bạn.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Tiêu đề ghi chú"
        value={title}
        onChangeText={setTitle}
      />

      <TextInput
        style={[styles.input, styles.contentInput]}
        placeholder="Nội dung ghi chú..."
        value={content}
        onChangeText={setContent}
        multiline
      />

      <View style={styles.categories}>
        {CATEGORIES.slice(1).map(item => (
          <TouchableOpacity
            key={item}
            style={[
              styles.categoryButton,
              category === item && styles.activeCategory,
            ]}
            onPress={() => setCategory(item)}
          >
            <Text style={category === item ? styles.activeText : styles.categoryText}>
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={saveNote}>
        <Text style={styles.saveText}>
          {editId ? 'Cập nhật ghi chú' : '＋ Thêm ghi chú'}
        </Text>
      </TouchableOpacity>

      {editId && (
        <TouchableOpacity onPress={clearForm} style={styles.cancelButton}>
          <Text>Hủy chỉnh sửa</Text>
        </TouchableOpacity>
      )}

      <TextInput
        style={styles.input}
        placeholder="Tìm kiếm ghi chú..."
        value={search}
        onChangeText={setSearch}
      />

      <View style={styles.categories}>
        {CATEGORIES.map(item => (
          <TouchableOpacity
            key={item}
            style={[
              styles.filterButton,
              selected === item && styles.activeFilter,
            ]}
            onPress={() => setSelected(item)}
          >
            <Text style={selected === item ? styles.activeText : styles.categoryText}>
              {item}{item !== 'Tất cả' ? ` (${counts[item] || 0})` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredNotes}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <Text style={styles.empty}>Chưa có ghi chú nào.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.noteCard}>
            <Text style={styles.noteTitle}>{item.title}</Text>
            <Text style={styles.noteContent}>{item.content}</Text>
            <Text style={styles.noteInfo}>
              {item.category} · {item.updatedAt}
            </Text>

            <View style={styles.noteActions}>
              <TouchableOpacity onPress={() => editNote(item)}>
                <Text style={styles.editText}>Sửa</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteNote(item.id)}>
                <Text style={styles.deleteText}>Xóa</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F5F7',
    padding: 18,
    paddingTop: 48,
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#202B46',
  },
  subtitle: {
    color: '#777',
    marginTop: 5,
    marginBottom: 18,
  },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  contentInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 12,
  },
  categoryButton: {
    padding: 9,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  activeCategory: {
    backgroundColor: '#263B70',
  },
  categoryText: {
    color: '#333',
    fontSize: 12,
  },
  activeText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  saveButton: {
    backgroundColor: '#263B70',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  cancelButton: {
    alignItems: 'center',
    marginBottom: 10,
  },
  filterButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  activeFilter: {
    backgroundColor: '#263B70',
  },
  noteCard: {
    backgroundColor: '#FFF',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#D7A84B',
  },
  noteTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#202B46',
  },
  noteContent: {
    marginTop: 7,
    color: '#444',
  },
  noteInfo: {
    marginTop: 8,
    color: '#888',
    fontSize: 11,
  },
  noteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 20,
    marginTop: 12,
  },
  editText: {
    color: '#2457A7',
    fontWeight: 'bold',
  },
  deleteText: {
    color: '#D33',
    fontWeight: 'bold',
  },
  empty: {
    textAlign: 'center',
    color: '#888',
    marginTop: 20,
  },
});

