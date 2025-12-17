import React from 'react';
import { View, Text, StyleSheet, Pressable, SafeAreaView, Image, ImageBackground } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

 type Props = NativeStackScreenProps<RootStackParamList, 'ConsultationCall'>;

const ConsultationCallScreen = ({ route, navigation }: Props) => {
  const { doctor, hour } = route.params;

  const [micOn, setMicOn] = React.useState(true);
  const [camOn, setCamOn] = React.useState(true);
  const [speakerOn, setSpeakerOn] = React.useState(true);

  return (
    <ImageBackground
      source={doctor.image as any}
      style={styles.bg}
      imageStyle={styles.bgImage}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: 'transparent' }]}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.iconButton}>
            <Ionicons name="arrow-back" size={22} color="#0B2221" />
          </Pressable>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={styles.doctorName}>{doctor.name}</Text>
            <Text style={styles.doctorSpec}>{doctor.specialty} • {hour}</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>

        {/* Content layer to hold local preview */}
        <View style={styles.contentLayer}>
          {/* Local preview */}
          <View style={styles.localPreviewWrap}>
            <LinearGradient colors={["#111827", "#1f2937"]} style={styles.localPreview}>
              <Ionicons name={camOn ? 'person' : 'videocam-off'} size={22} color="#ffffffdd" />
            </LinearGradient>
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <Pressable onPress={() => setMicOn(!micOn)} style={[styles.controlBtn, micOn ? styles.controlActive : styles.controlIdle]}>
            <Ionicons name={micOn ? 'mic' : 'mic-off'} size={22} color={micOn ? '#fff' : '#111827'} />
          </Pressable>
          <Pressable onPress={() => setCamOn(!camOn)} style={[styles.controlBtn, camOn ? styles.controlActive : styles.controlIdle]}>
            <Ionicons name={camOn ? 'videocam' : 'videocam-off'} size={22} color={camOn ? '#fff' : '#111827'} />
          </Pressable>
          <Pressable onPress={() => setSpeakerOn(!speakerOn)} style={[styles.controlBtn, speakerOn ? styles.controlActive : styles.controlIdle]}>
            <Ionicons name={speakerOn ? 'volume-high' : 'volume-mute'} size={22} color={speakerOn ? '#fff' : '#111827'} />
          </Pressable>
          <Pressable onPress={() => navigation.goBack()} style={[styles.controlBtn, styles.hangupBtn]}>
            <Ionicons name="call" size={22} color="#fff" />
          </Pressable>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default ConsultationCallScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  bg: { flex: 1 },
  bgImage: { width: '100%', height: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 6 },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  doctorName: { color: '#fff', fontSize: 16, fontWeight: '800' },
  doctorSpec: { color: '#cbd5e1', fontSize: 12, marginTop: 2 },
  contentLayer: { flex: 1, position: 'relative' },
  localPreviewWrap: { position: 'absolute', bottom: 16, right: 16, borderRadius: 14, overflow: 'hidden', width: 110, height: 150, borderWidth: 1, borderColor: '#374151' },
  localPreview: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 24, paddingBottom: 24 },
  controlBtn: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  controlIdle: { backgroundColor: '#e5e7eb' },
  controlActive: { backgroundColor: '#034b42ff' },
  hangupBtn: { backgroundColor: '#ef4444' },
});
