import React, { useState } from 'react';
import { View, Text, TextInput, Button } from 'react-native';

export default function App() {
  const [noidung, setNoidung] = useState('');
  const [ketqua, setKetqua] = useState('Chưa lưu nội dung');

  return (
    <View style={{ padding: 20, marginTop: 40 }}>
      <Text style={{ fontSize: 24, marginBottom: 15 }}>
        Ghi nhớ nhanh
      </Text>

      <TextInput
        placeholder="Nhập nội dung"
        value={noidung}
        onChangeText={setNoidung}
        style={{ borderWidth: 1, padding: 10, marginBottom: 10 }}
      />

      <Button
        title="Lưu"
        onPress={() => {
          if (noidung.trim() !== '') {
            setKetqua('Nội dung đã lưu: ' + noidung.trim());
          }
        }}
      />

      <View style={{ height: 10 }} />

      <Button
        title="Xóa"
        onPress={() => {
          setNoidung('');
          setKetqua('Chưa lưu nội dung');
        }}
      />

      <Text style={{ marginTop: 15 }}>{ketqua}</Text>
    </View>
  );
}
