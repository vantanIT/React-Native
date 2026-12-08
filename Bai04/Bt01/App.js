
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, Switch, Button,
  StyleSheet, ScrollView, Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const macDinh = {
  hoTen: '',
  email: '',
  ngonNgu: 'Tiếng Việt',
  coChu: 'Vừa',
  toi: false,
  thongBao: true
};

export default function App() {
  const [data, setData] = useState(macDinh);
  const [daTai, setDaTai] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('caiDat').then(value => {
      if (value) setData(JSON.parse(value));
      setDaTai(true);
    }).catch(() => setDaTai(true));
  }, []);

  useEffect(() => {
    if (daTai) {
      AsyncStorage.setItem('caiDat', JSON.stringify(data));
    }
  }, [data, daTai]);

  const doi = (key, value) => {
    setData({ ...data, [key]: value });
  };

  const datLai = async () => {
    Alert.alert('Xác nhận', 'Bạn muốn đặt lại cài đặt?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đồng ý',
        onPress: async () => {
          setData(macDinh);
          await AsyncStorage.setItem('caiDat', JSON.stringify(macDinh));
        }
      }
    ]);
  };

  const nen = data.toi ? '#222222' : '#f2f2f2';
  const chu = data.toi ? '#ffffff' : '#222222';

  return (
    <ScrollView style={{ backgroundColor: nen }}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: chu }]}>
          Cài đặt cá nhân
        </Text>

        <Text style={[styles.label, { color: chu }]}>Họ tên</Text>
        <TextInput
          style={[styles.input, { color: chu }]}
          value={data.hoTen}
          onChangeText={v => doi('hoTen', v)}
          placeholder="Nhập họ tên"
        />

        <Text style={[styles.label, { color: chu }]}>Email</Text>
        <TextInput
          style={[styles.input, { color: chu }]}
          value={data.email}
          onChangeText={v => doi('email', v)}
          placeholder="Nhập email"
          keyboardType="email-address"
        />

        <Text style={[styles.label, { color: chu }]}>Ngôn ngữ</Text>
        <View style={styles.row}>
          <Button title="Tiếng Việt" onPress={() => doi('ngonNgu', 'Tiếng Việt')} />
          <Button title="English" onPress={() => doi('ngonNgu', 'English')} />
        </View>
        <Text style={{ color: chu }}>Đang chọn: {data.ngonNgu}</Text>

        <Text style={[styles.label, { color: chu }]}>Cỡ chữ</Text>
        <View style={styles.row}>
          <Button title="Nhỏ" onPress={() => doi('coChu', 'Nhỏ')} />
          <Button title="Vừa" onPress={() => doi('coChu', 'Vừa')} />
          <Button title="Lớn" onPress={() => doi('coChu', 'Lớn')} />
        </View>

        <View style={styles.row}>
          <Text style={{ color: chu }}>Giao diện tối</Text>
          <Switch value={data.toi} onValueChange={v => doi('toi', v)} />
        </View>

        <View style={styles.row}>
          <Text style={{ color: chu }}>Thông báo</Text>
          <Switch
            value={data.thongBao}
            onValueChange={v => doi('thongBao', v)}
          />
        </View>

        <Button title="Đặt lại mặc định" onPress={datLai} />

        <Text style={[styles.result, { color: chu }]}>
          Họ tên: {data.hoTen || 'Chưa nhập'}
          {'\n'}Email: {data.email || 'Chưa nhập'}
          {'\n'}Ngôn ngữ: {data.ngonNgu}
          {'\n'}Cỡ chữ: {data.coChu}
          {'\n'}Giao diện: {data.toi ? 'Tối' : 'Sáng'}
          {'\n'}Thông báo: {data.thongBao ? 'Bật' : 'Tắt'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 45 },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 20 },
  label: { fontSize: 16, marginTop: 14, marginBottom: 5 },
  input: {
    borderWidth: 1, borderColor: '#999',
    borderRadius: 6, padding: 10
  },
  row: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginVertical: 12
  },
  result: { marginTop: 25, lineHeight: 25 }
});

