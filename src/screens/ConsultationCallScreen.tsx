import React from 'react';
import { View, Text, StyleSheet, Pressable, SafeAreaView, Image, ImageBackground, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { BlurView } from 'expo-blur';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { BlurOrbs } from '../components/BackgroundOrbs'; // Reuse orbs for background depth

type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationCall'>;

const ConsultationCallScreen = ({ route, navigation }: Props) => {
  const { doctor, hour } = route.params;

  const [permission, requestPermission] = useCameraPermissions();
  const [micOn, setMicOn] = React.useState(true);
  const [camOn, setCamOn] = React.useState(true);
  const [speakerOn, setSpeakerOn] = React.useState(true);
  const [timer, setTimer] = React.useState(0);
  const [connected, setConnected] = React.useState(false);

  const opacity = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    requestPermission();

    // Simulate connection after 2 seconds
    const connTimeout = setTimeout(() => {
      setConnected(true);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }).start();
    }, 2500);

    const interval = setInterval(() => {
      setTimer(prev => prev + 1);
    }, 1000);

    return () => {
      clearTimeout(connTimeout);
      clearInterval(interval);
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!permission) {
    return <View />;
  }

  return (
    <View style={styles.container}>
      {/* Background: Either Doctor Image or a Blurred Placeholder */}
      <ImageBackground
        source={doctor.image as any}
        style={styles.bg}
        imageStyle={[styles.bgImage, !connected && { opacity: 0.3 }]}
      >
        {!connected && <BlurOrbs />}

        <SafeAreaView style={{ flex: 1 }}>
          {/* Header */}
          <BlurView intensity={20} tint="dark" style={styles.headerBlur}>
            <View style={styles.header}>
              <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
                <Ionicons name="chevron-back" size={24} color="#FFF" />
              </Pressable>
              <View style={styles.headerInfo}>
                <Text style={styles.doctorName}>{doctor.name}</Text>
                <View style={styles.statusRow}>
                  <View style={[styles.statusDot, { backgroundColor: connected ? '#10B981' : '#F59E0B' }]} />
                  <Text style={styles.statusText}>{connected ? 'En direct' : 'Connexion...'}</Text>
                </View>
              </View>
              <View style={styles.timerContainer}>
                <Text style={styles.timerText}>{formatTime(timer)}</Text>
              </View>
            </View>
          </BlurView>

          {/* Main View: Doctor Feed (Simulated) */}
          <View style={styles.mainFeed}>
            {!connected && (
              <View style={styles.connectingCenter}>
                <Animated.View style={[styles.pulseCircle, { transform: [{ scale: 1.2 }] }]} />
                <Text style={styles.connectingText}>Sécurisation du tunnel...</Text>
              </View>
            )}
          </View>

          {/* Local Preview: User Camera */}
          <View style={styles.localPreviewContainer}>
            <View style={styles.localPreviewBorder}>
              {permission.granted && camOn ? (
                <CameraView style={styles.camera} facing="front" />
              ) : (
                <View style={styles.cameraPlaceholder}>
                  <Ionicons name="videocam-off" size={32} color="#64748B" />
                </View>
              )}
            </View>
          </View>

          {/* Controls Bar */}
          <View style={styles.controlsWrapper}>
            <BlurView intensity={40} tint="dark" style={styles.controlsBlur}>
              <View style={styles.controlsRow}>
                <Pressable onPress={() => setMicOn(!micOn)} style={[styles.controlBtn, !micOn && styles.controlOff]}>
                  <Ionicons name={micOn ? 'mic' : 'mic-off'} size={24} color="#FFF" />
                </Pressable>

                <Pressable onPress={() => setCamOn(!camOn)} style={[styles.controlBtn, !camOn && styles.controlOff]}>
                  <Ionicons name={camOn ? 'videocam' : 'videocam-off'} size={24} color="#FFF" />
                </Pressable>

                <Pressable onPress={() => setSpeakerOn(!speakerOn)} style={[styles.controlBtn, !speakerOn && styles.controlOff]}>
                  <Ionicons name={speakerOn ? 'volume-high' : 'volume-mute'} size={24} color="#FFF" />
                </Pressable>

                <Pressable
                  onPress={() => navigation.goBack()}
                  style={[styles.controlBtn, styles.hangupBtn]}
                >
                  <Ionicons name="call" size={24} color="#FFF" style={{ transform: [{ rotate: '135deg' }] }} />
                </Pressable>
              </View>
            </BlurView>
          </View>
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
};

export default ConsultationCallScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  bg: { flex: 1 },
  bgImage: { width: '100%', height: '100%' },

  headerBlur: {
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  doctorName: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '600',
  },
  timerContainer: {
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  timerText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  mainFeed: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectingCenter: {
    alignItems: 'center',
  },
  pulseCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#039790',
    opacity: 0.5,
  },
  connectingText: {
    color: '#FFF',
    marginTop: 20,
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },

  localPreviewContainer: {
    position: 'absolute',
    bottom: 120,
    right: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  localPreviewBorder: {
    width: 120,
    height: 170,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: '#1E293B',
  },
  camera: {
    flex: 1,
  },
  cameraPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  controlsWrapper: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
  },
  controlsBlur: {
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    paddingHorizontal: 20,
  },
  controlBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlOff: {
    backgroundColor: '#EF4444',
  },
  hangupBtn: {
    backgroundColor: '#EF4444',
    transform: [{ scale: 1.1 }],
  },
});
