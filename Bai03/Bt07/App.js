
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';

const HISTORY_KEY = '@GPSApp/history';

const COLORS = {
  primary: '#2563EB',
  dark: '#14213D',
  background: '#F3F6FC',
  white: '#FFFFFF',
  text: '#17233C',
  muted: '#718096',
  border: '#E1E7F0',
  green: '#16845B',
  red: '#D94343',
  paleBlue: '#EAF0FF',
};

function distanceBetween(a, b) {
  const toRad = degree => (degree * Math.PI) / 180;
  const earthRadius = 6371000;

  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const deltaLat = toRad(b.latitude - a.latitude);
  const deltaLon = toRad(b.longitude - a.longitude);

  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(deltaLon / 2) ** 2;

  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, h)));
}

function formatDistance(meters) {
  if (meters < 1000) return `${meters.toFixed(1)} m`;
  return `${(meters / 1000).toFixed(3)} km`;
}

function formatTime(value) {
  if (!value) return '--';
  return new Date(value).toLocaleString('vi-VN');
}

function notify(title, message) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

function askConfirmation(title, message) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }

  return new Promise(resolve => {
    Alert.alert(title, message, [
      { text: 'Hủy', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Đồng ý', onPress: () => resolve(true) },
    ]);
  });
}

export default function App() {
  const [permission, setPermission] = useState('unknown');
  const [currentLocation, setCurrentLocation] = useState(null);
  const [history, setHistory] = useState([]);
  const [tracking, setTracking] = useState(false);
  const [distance, setDistance] = useState(0);
  const [startedAt, setStartedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const watcherRef = useRef(null);
  const routeRef = useRef([]);
  const distanceRef = useRef(0);
  const trackingRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const historyRef = useRef([]);

  const updateHistory = useCallback(async nextHistory => {
    historyRef.current = nextHistory;
    setHistory(nextHistory);
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadHistory() {
      try {
        const saved = await AsyncStorage.getItem(HISTORY_KEY);
        if (saved && mounted) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            historyRef.current = parsed;
            setHistory(parsed);
          }
        }
      } catch (e) {
        if (mounted) setError('Không đọc được lịch sử đã lưu.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadHistory();

    return () => {
      mounted = false;
      if (watcherRef.current) {
        watcherRef.current.remove();
        watcherRef.current = null;
      }
    };
  }, []);

  const requestPermission = useCallback(async () => {
    try {
      setError('');

      const result = await Location.requestForegroundPermissionsAsync();
      setPermission(result.status);

      if (result.status !== 'granted') {
        setCurrentLocation(null);
        setError(
          'Bạn chưa cấp quyền vị trí. Hãy cho phép truy cập vị trí trong cài đặt thiết bị rồi thử lại.'
        );
        return false;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setCurrentLocation(position);
      return true;
    } catch (e) {
      setError(
        e?.message ||
        'Không lấy được vị trí. Hãy kiểm tra GPS và thử trên thiết bị thật.'
      );
      return false;
    }
  }, []);

  const stopWatcher = useCallback(() => {
    if (watcherRef.current) {
      watcherRef.current.remove();
      watcherRef.current = null;
    }
  }, []);

  const startWatcher = useCallback(async () => {
    if (!trackingRef.current || watcherRef.current) return;

    try {
      watcherRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 3000,
          distanceInterval: 3,
        },
        position => {
          setCurrentLocation(position);

          const point = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp || Date.now(),
          };

          const route = routeRef.current;
          const previous = route.length ? route[route.length - 1] : null;

          if (previous) {
            const segment = distanceBetween(previous, point);

            // Bỏ qua bước nhảy GPS bất thường để hạn chế sai số.
            if (segment > 0 && segment < 500) {
              distanceRef.current += segment;
              setDistance(distanceRef.current);
            }
          }

          routeRef.current = [...route, point];
        }
      );
    } catch (e) {
      setError(e?.message || 'Không thể bắt đầu theo dõi vị trí.');
      trackingRef.current = false;
      setTracking(false);
    }
  }, []);

  const startTrip = useCallback(async () => {
    if (trackingRef.current) return;

    const granted = await requestPermission();
    if (!granted) return;

    routeRef.current = [];
    distanceRef.current = 0;
    setDistance(0);

    const start = new Date().toISOString();
    setStartedAt(start);
    trackingRef.current = true;
    setTracking(true);
    setError('');

    await startWatcher();
  }, [requestPermission, startWatcher]);

  const finishTrip = useCallback(async () => {
    if (!trackingRef.current) return;

    trackingRef.current = false;
    setTracking(false);
    stopWatcher();

    const finishedAt = new Date().toISOString();
    const route = routeRef.current;

    if (route.length === 0) {
      notify('Chưa có dữ liệu', 'Chưa ghi nhận được tọa độ nào cho hành trình.');
      return;
    }

    const trip = {
      id: `${Date.now()}`,
      startedAt: startedAt || route[0].timestamp,
      finishedAt,
      distance: distanceRef.current,
      points: route,
      pointCount: route.length,
    };

    try {
      await updateHistory([trip, ...historyRef.current]);
      notify(
        'Đã kết thúc hành trình',
        `Quãng đường: ${formatDistance(trip.distance)}\nSố tọa độ: ${trip.pointCount}`
      );
    } catch (e) {
      notify('Lỗi lưu dữ liệu', 'Không lưu được lịch sử hành trình.');
    }
  }, [startedAt, stopWatcher, updateHistory]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      const wasActive = appStateRef.current === 'active';
      appStateRef.current = nextState;

      if (wasActive && nextState !== 'active' && trackingRef.current) {
        // Bài tập theo dõi khi ứng dụng hoạt động:
        // tạm dừng watcher khi app xuống nền.
        stopWatcher();
      }

      if (nextState === 'active' && trackingRef.current) {
        startWatcher();
      }
    });

    return () => subscription.remove();
  }, [startWatcher, stopWatcher]);

  const shareTrip = useCallback(async trip => {
    const firstPoint = trip.points?.[0];
    const lastPoint = trip.points?.[trip.points.length - 1];

    const textToCopy = [
      'GPSApp - Lịch sử hành trình',
      `Bắt đầu: ${formatTime(trip.startedAt)}`,
      `Kết thúc: ${formatTime(trip.finishedAt)}`,
      `Quãng đường: ${formatDistance(trip.distance)}`,
      `Số tọa độ: ${trip.pointCount}`,
      firstPoint
        ? `Điểm đầu: ${firstPoint.latitude}, ${firstPoint.longitude}`
        : '',
      lastPoint
        ? `Điểm cuối: ${lastPoint.latitude}, ${lastPoint.longitude}`
        : '',
    ].filter(Boolean).join('\n');

    try {
      await Clipboard.setStringAsync(textToCopy);
      notify('Đã sao chép', 'Thông tin hành trình đã được sao chép để chia sẻ.');
    } catch (e) {
      notify('Lỗi', 'Không sao chép được thông tin hành trình.');
    }
  }, []);

  const deleteTrip = useCallback(async trip => {
    const ok = await askConfirmation(
      'Xóa lịch sử',
      'Bạn có chắc muốn xóa hành trình này không?'
    );

    if (!ok) return;

    try {
      await updateHistory(historyRef.current.filter(item => item.id !== trip.id));
    } catch (e) {
      notify('Lỗi', 'Không xóa được lịch sử.');
    }
  }, [updateHistory]);

  const clearHistory = useCallback(async () => {
    if (historyRef.current.length === 0) return;

    const ok = await askConfirmation(
      'Xóa toàn bộ lịch sử',
      'Bạn có chắc muốn xóa tất cả hành trình đã lưu không?'
    );

    if (!ok) return;

    try {
      await updateHistory([]);
    } catch (e) {
      notify('Lỗi', 'Không xóa được lịch sử.');
    }
  }, [updateHistory]);

  const totalDistance = history.reduce(
    (sum, trip) => sum + (Number(trip.distance) || 0),
    0
  );

  const location = currentLocation?.coords;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.muted}>Đang tải lịch sử hành trình...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>THEO DÕI VỊ TRÍ</Text>
        <Text style={styles.heroTitle}>GPSApp</Text>
        <Text style={styles.heroSubtitle}>
          Ghi nhận tọa độ và theo dõi quãng đường di chuyển.
        </Text>
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{history.length}</Text>
            <Text style={styles.heroStatLabel}>Hành trình</Text>
          </View>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatValue}>{formatDistance(totalDistance)}</Text>
            <Text style={styles.heroStatLabel}>Tổng quãng đường đã lưu</Text>
          </View>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Thông báo</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.outlineButton} onPress={requestPermission}>
            <Text style={styles.outlineButtonText}>Thử lấy vị trí lại</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Vị trí hiện tại</Text>

        {location ? (
          <>
            <View style={styles.coordinateRow}>
              <View style={styles.coordinateBox}>
                <Text style={styles.coordinateLabel}>VĨ ĐỘ</Text>
                <Text style={styles.coordinateValue}>
                  {location.latitude.toFixed(6)}
                </Text>
              </View>
              <View style={styles.coordinateBox}>
                <Text style={styles.coordinateLabel}>KINH ĐỘ</Text>
                <Text style={styles.coordinateValue}>
                  {location.longitude.toFixed(6)}
                </Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Độ chính xác</Text>
              <Text style={styles.infoValue}>
                {location.accuracy != null
                  ? `± ${location.accuracy.toFixed(1)} m`
                  : 'Chưa có dữ liệu'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Thời gian ghi nhận</Text>
              <Text style={styles.infoValue}>
                {formatTime(currentLocation.timestamp)}
              </Text>
            </View>

            <Pressable
              style={styles.outlineButton}
              onPress={async () => {
                const textToCopy =
                  `Vĩ độ: ${location.latitude}\n` +
                  `Kinh độ: ${location.longitude}\n` +
                  `Độ chính xác: ${location.accuracy ?? 'Không rõ'} m\n` +
                  `Thời gian: ${formatTime(currentLocation.timestamp)}`;

                try {
                  await Clipboard.setStringAsync(textToCopy);
                  notify('Đã sao chép', 'Đã sao chép tọa độ hiện tại.');
                } catch {
                  notify('Lỗi', 'Không sao chép được tọa độ.');
                }
              }}
            >
              <Text style={styles.outlineButtonText}>Sao chép tọa độ</Text>
            </Pressable>
          </>
        ) : (
          <Text style={styles.muted}>
            Chưa có vị trí. Hãy cấp quyền và lấy vị trí hiện tại.
          </Text>
        )}

        <Pressable style={styles.primaryButton} onPress={requestPermission}>
          <Text style={styles.primaryButtonText}>Lấy vị trí hiện tại</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Theo dõi hành trình</Text>

        <View style={styles.distancePanel}>
          <Text style={styles.distanceLabel}>QUÃNG ĐƯỜNG ĐANG ĐI</Text>
          <Text style={styles.distanceValue}>{formatDistance(distance)}</Text>
          <Text style={styles.muted}>
            {tracking ? 'Đang ghi nhận vị trí...' : 'Chưa theo dõi hành trình'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Trạng thái</Text>
          <Text style={[styles.infoValue, tracking && styles.greenText]}>
            {tracking ? 'ĐANG DI CHUYỂN' : 'ĐÃ DỪNG'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Bắt đầu lúc</Text>
          <Text style={styles.infoValue}>{formatTime(startedAt)}</Text>
        </View>

        <View style={styles.buttonRow}>
          <Pressable
            style={[styles.primaryButton, tracking && styles.disabledButton]}
            disabled={tracking}
            onPress={startTrip}
          >
            <Text style={styles.primaryButtonText}>Bắt đầu</Text>
          </Pressable>
          <Pressable
            style={[styles.stopButton, !tracking && styles.disabledButton]}
            disabled={!tracking}
            onPress={finishTrip}
          >
            <Text style={styles.primaryButtonText}>Kết thúc</Text>
          </Pressable>
        </View>

        <Text style={styles.smallNote}>
          Bài tập này theo dõi khi ứng dụng đang hoạt động. Khi app xuống nền,
          việc lấy tọa độ tạm dừng và tiếp tục khi app được mở lại.
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.historyHeader}>
          <View style={styles.historyHeading}>
            <Text style={styles.sectionTitle}>Lịch sử hành trình</Text>
            <Text style={styles.muted}>Đã lưu trên thiết bị</Text>
          </View>
          <Pressable onPress={clearHistory}>
            <Text style={styles.clearText}>Xóa tất cả</Text>
          </Pressable>
        </View>

        {history.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Chưa có hành trình</Text>
            <Text style={styles.muted}>
              Bấm Bắt đầu, di chuyển một đoạn rồi bấm Kết thúc.
            </Text>
          </View>
        ) : (
          history.map((trip, index) => (
            <View key={trip.id} style={styles.tripCard}>
              <View style={styles.tripTop}>
                <Text style={styles.tripTitle}>Hành trình #{history.length - index}</Text>
                <Text style={styles.tripDistance}>
                  {formatDistance(trip.distance)}
                </Text>
              </View>

              <Text style={styles.tripDate}>
                Bắt đầu: {formatTime(trip.startedAt)}
              </Text>
              <Text style={styles.tripDate}>
                Kết thúc: {formatTime(trip.finishedAt)}
              </Text>
              <Text style={styles.tripDate}>
                Số tọa độ ghi nhận: {trip.pointCount}
              </Text>

              <View style={styles.buttonRow}>
                <Pressable style={styles.outlineButton} onPress={() => shareTrip(trip)}>
                  <Text style={styles.outlineButtonText}>Sao chép / chia sẻ</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => deleteTrip(trip)}
                >
                  <Text style={styles.deleteButtonText}>Xóa</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>

      <Text style={styles.footer}>
        GPSApp · Expo Location · AsyncStorage · Clipboard
      </Text>
    </ScrollView>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    padding: 24,
  },
  hero: {
    backgroundColor: COLORS.dark,
    borderRadius: 20,
    padding: 22,
    marginBottom: 16,
  },
  eyebrow: {
    color: '#B8CCFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 31,
    fontWeight: '900',
    marginTop: 7,
  },
  heroSubtitle: {
    color: '#D6E0F5',
    lineHeight: 21,
    marginTop: 6,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  heroStat: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: 12,
    borderRadius: 12,
  },
  heroStatValue: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 20,
  },
  heroStatLabel: {
    color: '#D6E0F5',
    fontSize: 11,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 19,
    color: COLORS.text,
    fontWeight: '800',
    marginBottom: 12,
  },
  coordinateRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  coordinateBox: {
    flex: 1,
    backgroundColor: COLORS.paleBlue,
    borderRadius: 12,
    padding: 12,
  },
  coordinateLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
  },
  coordinateValue: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0F6',
  },
  infoLabel: {
    color: COLORS.muted,
    fontSize: 12,
    flex: 1,
  },
  infoValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1.3,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '800',
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  outlineButtonText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  distancePanel: {
    backgroundColor: '#F0FDF7',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginBottom: 8,
  },
  distanceLabel: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  distanceValue: {
    color: COLORS.green,
    fontSize: 32,
    fontWeight: '900',
    marginVertical: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  stopButton: {
    flex: 1,
    backgroundColor: COLORS.red,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  disabledButton: {
    opacity: 0.45,
  },
  greenText: {
    color: COLORS.green,
  },
  smallNote: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 12,
  },
  errorBox: {
    backgroundColor: '#FFF0F0',
    borderColor: '#F4CACA',
    borderWidth: 1,
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
  },
  errorTitle: {
    color: COLORS.red,
    fontWeight: '900',
    marginBottom: 5,
  },
  errorText: {
    color: '#923333',
    fontSize: 12,
    lineHeight: 18,
  },
  muted: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  historyHeading: {
    flex: 1,
  },
  clearText: {
    color: COLORS.red,
    fontWeight: '800',
    fontSize: 12,
    paddingVertical: 4,
  },
  emptyBox: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F8FAFF',
    borderRadius: 12,
  },
  emptyTitle: {
    color: COLORS.text,
    fontWeight: '800',
    marginBottom: 6,
  },
  tripCard: {
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    borderRadius: 12,
    marginTop: 10,
  },
  tripTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  tripTitle: {
    color: COLORS.text,
    fontWeight: '800',
    flex: 1,
  },
  tripDistance: {
    color: COLORS.green,
    fontWeight: '900',
  },
  tripDate: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
  },
  deleteButton: {
    backgroundColor: '#FDECEC',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 10,
  },
  deleteButtonText: {
    color: COLORS.red,
    fontWeight: '800',
    fontSize: 12,
  },
  footer: {
    textAlign: 'center',
    color: '#98A2B3',
    fontSize: 11,
    paddingVertical: 12,
  },
});

