// src/screens/ConversationScreen.tsx

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Alert,
  Image,
  Modal,
  Pressable,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import useOllamaChat from '../hooks/useOllamaChat';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAI } from '../context/AIContext';

// Imports conditionnels pour natives libs
let Audio: any = null;
let DocumentPicker: any = null;
let ImagePicker: any = null;

try { Audio = require('expo-av').Audio; } catch (e) { }
try { DocumentPicker = require('expo-document-picker'); } catch (e) { }
try { ImagePicker = require('expo-image-picker'); } catch (e) { }

type Props = NativeStackScreenProps<RootStackParamList, 'Conversation'>;

interface Attachment {
  type: 'image' | 'document' | 'audio';
  uri: string;
  name?: string;
}

interface Message {
  id: string;
  text: string;
  isAI: boolean;
  timestamp: Date;
  attachment?: Attachment;
}

interface ArchivedDiscussion {
  id: string;
  title: string;
  messages: Message[];
  timestamp: string;
}

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.78, 300);

const ConversationScreen = ({ navigation, route }: Props) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<any>(null);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recentConversations, setRecentConversations] = useState<ArchivedDiscussion[]>([]);
  const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const typingAnimation = useRef(new Animated.Value(1)).current;
  const recordingAnim = useRef(new Animated.Value(1)).current;

  const { messages: serviceMessages, isLoading: serviceLoading, sendMessage, resetConversation } = useOllamaChat();
  const { setHasUnreadAIResponse } = useAI();
  const scrollViewRef = useRef<ScrollView>(null);

  // Clear unread pulse on mount
  useEffect(() => {
    setHasUnreadAIResponse(false);
    loadRecentConversations();

    // Check for initial context from home screen
    const { initialQuestion, initialResponse } = route.params || {};
    if (initialQuestion && initialResponse) {
      handleInitialContext(initialQuestion, initialResponse);
    }
  }, []);

  const handleInitialContext = async (question: string, response: string) => {
    // 1. Archive current discussion if exists
    if (messages.length > 0) {
      const firstUserMsg = messages.find(m => !m.isAI)?.text || 'Discussion';
      const newArchive: ArchivedDiscussion = {
        id: Date.now().toString(),
        title: firstUserMsg.substring(0, 40) + (firstUserMsg.length > 40 ? '...' : ''),
        messages: [...messages],
        timestamp: new Date().toISOString(),
      };
      const raw = await AsyncStorage.getItem('vitala_recent_discussions');
      const recent = raw ? JSON.parse(raw) : [];
      const updated = [newArchive, ...recent].slice(0, 10);
      await saveRecentConversations(updated);
    }

    // 2. Reset and Pre-fill
    resetConversation(true);
    
    const msg1: Message = {
      id: 'init-ai-' + Date.now(),
      text: question,
      isAI: true,
      timestamp: new Date(),
    };
    const msg2: Message = {
      id: 'init-user-' + Date.now(),
      text: response,
      isAI: false,
      timestamp: new Date(),
    };

    setMessages([msg1, msg2]);

    // Send the response to the service to trigger the flow
    setIsTyping(true);
    try {
      const reply = await sendMessage(response);
      setIsTyping(false);
      addMessage(reply, true);
    } catch {
      setIsTyping(false);
      addMessage('⚠️ Erreur de connexion.', true);
    }
  };

  const loadRecentConversations = async () => {
    try {
      const raw = await AsyncStorage.getItem('vitala_recent_discussions');
      if (raw) {
        setRecentConversations(JSON.parse(raw));
      }
    } catch (e) {
      console.warn('Error loading recent discussions:', e);
    }
  };

  const saveRecentConversations = async (updated: ArchivedDiscussion[]) => {
    try {
      await AsyncStorage.setItem('vitala_recent_discussions', JSON.stringify(updated));
      setRecentConversations(updated);
    } catch (e) {
      console.warn('Error saving recent discussions:', e);
    }
  };

  const handleNewDiscussion = async () => {
    if (messages.length > 0) {
      // Archive current
      const firstUserMsg = messages.find(m => !m.isAI)?.text || 'Discussion';
      const newArchive: ArchivedDiscussion = {
        id: Date.now().toString(),
        title: firstUserMsg.substring(0, 40) + (firstUserMsg.length > 40 ? '...' : ''),
        messages: [...messages],
        timestamp: new Date().toISOString(),
      };

      const updated = [newArchive, ...recentConversations].slice(0, 10);
      await saveRecentConversations(updated);
    }

    // Reset service and local state
    setMessages([]);
    setInputValue('');
    resetConversation(true); // clear history in OllamaService
    closeDrawer();
  };

  const loadArchivedDiscussion = (discussion: ArchivedDiscussion) => {
    setMessages(discussion.messages);
    // Note: We might want to sync this back to the service history too if we want AI to have context
    closeDrawer();
  };

  // ── Ouverture / Fermeture du Drawer ──
  const openDrawer = () => {
    setDrawerOpen(true);
    Animated.parallel([
      Animated.spring(drawerAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }),
      Animated.timing(overlayAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.spring(drawerAnim, { toValue: -DRAWER_WIDTH, useNativeDriver: true, tension: 65, friction: 11 }),
      Animated.timing(overlayAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(() => setDrawerOpen(false));
  };

  // ── Pulsation de l'indicateur de frappe ──
  useEffect(() => {
    let mounted = true;
    if (isTyping) {
      const loop = () => {
        if (!mounted) return;
        Animated.sequence([
          Animated.timing(typingAnimation, { toValue: 1.25, duration: 600, useNativeDriver: Platform.OS !== 'web' }),
          Animated.timing(typingAnimation, { toValue: 1, duration: 600, useNativeDriver: Platform.OS !== 'web' }),
        ]).start(() => loop());
      };
      loop();
    } else {
      Animated.timing(typingAnimation, { toValue: 1, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start();
    }
    return () => { mounted = false; };
  }, [isTyping, typingAnimation]);

  // ── Animation pulsante pour enregistrement ──
  useEffect(() => {
    let mounted = true;
    if (isRecording) {
      const pulse = () => {
        if (!mounted) return;
        Animated.sequence([
          Animated.timing(recordingAnim, { toValue: 1.3, duration: 500, useNativeDriver: Platform.OS !== 'web' }),
          Animated.timing(recordingAnim, { toValue: 1, duration: 500, useNativeDriver: Platform.OS !== 'web' }),
        ]).start(() => pulse());
      };
      pulse();
    } else {
      recordingAnim.setValue(1);
    }
    return () => { mounted = false; };
  }, [isRecording, recordingAnim]);

  const addMessage = useCallback((text: string, isAI: boolean, attachment?: Attachment) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString() + Math.random(),
      text,
      isAI,
      timestamp: new Date(),
      attachment,
    }]);
  }, []);

  // ── Sync messages du service ──
  useEffect(() => {
    if (!serviceMessages || serviceMessages.length === 0) return;
    const uiMessages = serviceMessages.filter(m => m.role !== 'system').map((m, i) => ({
      id: `svc-${i}-${m.timestamp}`,
      text: m.content,
      isAI: m.role === 'assistant',
      timestamp: new Date(m.timestamp || Date.now()),
    }));
    setMessages(uiMessages);
  }, [serviceMessages]);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  // ── Envoi de texte ──
  const handleSend = async (textToSend?: string) => {
    const msg = (textToSend || inputValue).trim();
    if (!msg) return;
    setInputValue('');
    addMessage(msg, false);
    setIsTyping(true);
    try {
      const reply = await sendMessage(msg);
      setIsTyping(false);
      addMessage(reply, true);
    } catch {
      setIsTyping(false);
      addMessage('⚠️ Erreur de connexion au service.', true);
    }
  };

  // ── Enregistrement vocal ──
  const startRecording = async () => {
    if (!Audio) {
      Alert.alert('Non supporté', "L'enregistrement audio est disponible uniquement sur mobile.");
      return;
    }
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(rec);
      setIsRecording(true);
    } catch (e) {
      console.error('Erreur démarrage enregistrement:', e);
      Alert.alert('Erreur', "Impossible de démarrer l'enregistrement.");
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      setIsRecording(false);
      if (uri) {
        // On affiche le message vocal dans le chat
        addMessage('[Message vocal 🎤]', false, { type: 'audio', uri, name: 'Message vocal' });
        setIsTyping(true);
        // Envoyer le texte au service (la transcription réelle nécessite une API Whisper)
        try {
          const reply = await sendMessage('[L\'utilisateur a envoyé un message vocal. Réponds avec bienveillance et demande de clarifier par texte si nécessaire.]');
          setIsTyping(false);
          addMessage(reply, true);
        } catch {
          setIsTyping(false);
          addMessage('J\'ai bien reçu votre message vocal. Pourriez-vous taper votre question ? 🎙️', true);
        }
      }
    } catch (e) {
      console.error('Erreur arrêt enregistrement:', e);
      setIsRecording(false);
      setRecording(null);
    }
  };

  const handleMicPress = () => {
    if (isRecording) stopRecording();
    else startRecording();
  };

  // ── Sélection de fichier ──
  const handlePickDocument = async () => {
    setShowAttachMenu(false);
    if (!DocumentPicker) {
      Alert.alert('Non supporté', "La sélection de fichiers est disponible uniquement sur mobile.");
      return;
    }
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (!result.canceled && result.assets?.[0]) {
        const file = result.assets[0];
        addMessage(`[Fichier joint: ${file.name}] 📎`, false, { type: 'document', uri: file.uri, name: file.name });
        setIsTyping(true);
        try {
          const reply = await sendMessage(`L'utilisateur a partagé un document nommé "${file.name}". Indique-lui que tu l'as reçu et propose ton aide à ce sujet.`);
          setIsTyping(false);
          addMessage(reply, true);
        } catch {
          setIsTyping(false);
          addMessage(`J'ai bien reçu le document **${file.name}**. Que souhaitez-vous que j'analyse ? 📋`, true);
        }
      }
    } catch (e) {
      console.error('Erreur sélection document:', e);
    }
  };

  // ── Sélection d'image ──
  const handlePickImage = async () => {
    setShowAttachMenu(false);
    if (!ImagePicker) {
      Alert.alert('Non supporté', "La sélection d'images est disponible uniquement sur mobile.");
      return;
    }
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission refusée', "Veuillez autoriser l'accès à la galerie.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets?.[0]) {
        const img = result.assets[0];
        addMessage('[Image partagée 🖼️]', false, { type: 'image', uri: img.uri, name: 'Image' });
        setIsTyping(true);
        try {
          const reply = await sendMessage("L'utilisateur a partagé une image médicale (ordonnance, résultat d'examen, photo...). Dis-lui que tu l'as reçue et propose ton aide.");
          setIsTyping(false);
          addMessage(reply, true);
        } catch {
          setIsTyping(false);
          addMessage("J'ai bien reçu votre image. Pouvez-vous me dire de quoi il s'agit ? 🔍", true);
        }
      }
    } catch (e) {
      console.error('Erreur sélection image:', e);
    }
  };

  // ── Prendre une photo ──
  const handleCamera = async () => {
    setShowAttachMenu(false);
    if (!ImagePicker) return;
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission refusée', "Veuillez autoriser l'accès à la caméra.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (!result.canceled && result.assets?.[0]) {
        const img = result.assets[0];
        addMessage('[Photo prise 📷]', false, { type: 'image', uri: img.uri, name: 'Photo' });
        setIsTyping(true);
        try {
          const reply = await sendMessage("L'utilisateur a pris une photo (peut-être d'une ordonnance, d'une blessure, etc.). Dis-lui que tu l'as reçue et propose ton aide médicale.");
          setIsTyping(false);
          addMessage(reply, true);
        } catch {
          setIsTyping(false);
          addMessage("Photo reçue ! Comment puis-je vous aider avec cela ? 📷", true);
        }
      }
    } catch (e) {
      console.error('Erreur caméra:', e);
    }
  };

  // ── Rendu pièce jointe ──
  const renderAttachment = (attachment: Attachment) => {
    if (attachment.type === 'image') {
      return (
        <Image
          source={{ uri: attachment.uri }}
          style={styles.attachmentImage}
          resizeMode="cover"
        />
      );
    }
    const iconName = attachment.type === 'audio' ? 'mic-circle' : 'document-text';
    const iconColor = attachment.type === 'audio' ? '#EF4444' : '#2563EB';
    return (
      <View style={styles.attachmentFile}>
        <Ionicons name={iconName as any} size={28} color={iconColor} />
        <Text style={styles.attachmentName} numberOfLines={1}>{attachment.name}</Text>
      </View>
    );
  };

  // ── Rendu bulle de message ──
  const renderMessage = (message: Message, index: number) => (
    <View key={message.id + index} style={[styles.messageRow, message.isAI ? styles.aiRow : styles.userRow]}>
      <View style={[styles.messageBubble, message.isAI ? styles.aiBubble : styles.userBubble]}>
        {message.attachment && renderAttachment(message.attachment)}
        {message.text ? (
          <Text style={[styles.messageText, message.isAI ? styles.aiText : styles.userText]}>
            {message.text.replace('[Message vocal 🎤]', '').replace('[Image partagée 🖼️]', '').replace(/\[Fichier joint:.*?\]/, '').replace('[Photo prise 📷]', '').trim()}
          </Text>
        ) : null}
      </View>
    </View>
  );

  // ── Empty state ──
  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <Text style={styles.emptyTitle}>Comment puis-je{'\n'}vous aider ?</Text>
      <Text style={styles.emptySubtitle}>Dr. Esdras a accès à votre dossier médical complet. 🩺</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={openDrawer}>
          <Ionicons name="menu-outline" size={26} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Dr. Esdras</Text>
          <View style={styles.onlineIndicator}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>En ligne</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.headerButton} onPress={() => navigation.goBack()}>
          <Ionicons name="close-outline" size={28} color="#4B5563" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
      >
        <View style={{ flex: 1, backgroundColor: '#FAFAFA' }}>
          <Image 
            source={require('../../assets/caducee.png')}
            style={styles.chatWatermark}
            resizeMode="contain"
          />
          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesContainer}
            contentContainerStyle={[styles.messagesContent, messages.length === 0 && { flex: 1 }]}
            showsVerticalScrollIndicator={false}
          >
            {messages.length === 0 ? renderEmptyState() : messages.map((m, i) => renderMessage(m, i))}
            {isTyping && (
              <View style={[styles.messageRow, styles.aiRow]}>
                <View style={[styles.messageBubble, styles.aiBubble, styles.typingBubble]}>
                  <Animated.View style={{ transform: [{ scale: typingAnimation }] }}>
                    <Ionicons name="ellipsis-horizontal" size={20} color="#4B5563" />
                  </Animated.View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Zone saisie */}
          <View style={styles.footer}>
            <View style={styles.inputCard}>
              <TextInput
                style={[styles.textInput, { maxHeight: 120 }]}
                value={inputValue}
                onChangeText={setInputValue}
                placeholder="Message à Dr. Esdras..."
                placeholderTextColor="#9CA3AF"
                multiline
              />

              <View style={styles.inputActionsRow}>
                {/* Pills à gauche */}
                <View style={styles.leftActions}>
                  <TouchableOpacity style={styles.actionPill}>
                    <Ionicons name="flash-outline" size={15} color="#4B5563" />
                    <Text style={styles.actionText}>Réflexion</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.actionPill, styles.searchPill]}>
                    <Ionicons name="search-outline" size={15} color="#1A56DB" />
                    <Text style={[styles.actionText, { color: '#1A56DB' }]}>Rechercher</Text>
                  </TouchableOpacity>
                </View>

                {/* Boutons à droite */}
                <View style={styles.rightActions}>
                  {/* Bouton Pièce jointe */}
                  <TouchableOpacity
                    style={styles.roundActionButton}
                    onPress={() => setShowAttachMenu(true)}
                  >
                    <Ionicons name="add" size={22} color="#4B5563" />
                  </TouchableOpacity>

                  {/* Bouton Micro ou Envoyer */}
                  {inputValue.trim() ? (
                    <TouchableOpacity
                      style={[styles.roundActionButton, styles.sendButton]}
                      onPress={() => handleSend()}
                      disabled={isTyping}
                    >
                      <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                  ) : (
                    <Animated.View style={{ transform: [{ scale: recordingAnim }] }}>
                      <TouchableOpacity
                        style={[styles.roundActionButton, isRecording && styles.recordingButton]}
                        onPress={handleMicPress}
                      >
                        <Ionicons
                          name={isRecording ? 'stop' : 'mic-outline'}
                          size={20}
                          color={isRecording ? '#FFFFFF' : '#4B5563'}
                        />
                      </TouchableOpacity>
                    </Animated.View>
                  )}
                </View>
              </View>
            </View>
            {isRecording && (
              <View style={styles.recordingIndicator}>
                <View style={styles.recordingDot} />
                <Text style={styles.recordingText}>Enregistrement en cours...</Text>
                <Text style={styles.recordingHint}>Appuyez sur ⏹ pour envoyer</Text>
              </View>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Modal Pièce jointe */}
      <Modal
        visible={showAttachMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAttachMenu(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowAttachMenu(false)}>
          <View style={styles.attachMenuContainer}>
            <Text style={styles.attachMenuTitle}>Joindre à la conversation</Text>

            <TouchableOpacity style={styles.attachOption} onPress={handleCamera}>
              <View style={[styles.attachIconContainer, { backgroundColor: '#F3F4F6' }]}>
                <Ionicons name="camera" size={22} color="#374151" />
              </View>
              <View>
                <Text style={styles.attachOptionTitle}>Prendre une photo</Text>
                <Text style={styles.attachOptionSub}>Ordonnance, blessure, résultat...</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.attachOption} onPress={handlePickImage}>
              <View style={[styles.attachIconContainer, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="image" size={22} color="#1A56DB" />
              </View>
              <View>
                <Text style={styles.attachOptionTitle}>Galerie de photos</Text>
                <Text style={styles.attachOptionSub}>Sélectionner une image</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.attachOption} onPress={handlePickDocument}>
              <View style={[styles.attachIconContainer, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="document-text" size={22} color="#1A56DB" />
              </View>
              <View>
                <Text style={styles.attachOptionTitle}>Fichier / Document</Text>
                <Text style={styles.attachOptionSub}>PDF, Word, Excel...</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.attachOption, { borderBottomWidth: 0 }]}
              onPress={handleMicPress}
            >
              <View style={[styles.attachIconContainer, { backgroundColor: '#FFF1F2' }]}>
                <Ionicons name="mic" size={22} color="#E11D48" />
              </View>
              <View>
                <Text style={styles.attachOptionTitle}>Message vocal</Text>
                <Text style={styles.attachOptionSub}>Enregistrer un audio</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAttachMenu(false)}>
              <Text style={styles.cancelText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* ── Drawer coulissant ── */}
      {drawerOpen && (
        <>
          {/* Overlay semi-transparent */}
          <Animated.View
            style={[styles.drawerOverlay, { opacity: overlayAnim }]}
            pointerEvents="auto"
          >
            <Pressable style={{ flex: 1 }} onPress={closeDrawer} />
          </Animated.View>

          {/* Panneau du drawer */}
          <Animated.View style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}>
            <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'bottom']}>
              {/* En-tête du drawer */}
              <View style={styles.drawerHeader}>
                <View style={styles.drawerAvatar}>
                  <Ionicons name="medical" size={28} color="#1A56DB" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.drawerName}>Dr. Esdras</Text>
                  <Text style={styles.drawerSub}>Assistant médical IA</Text>
                </View>
                <TouchableOpacity onPress={closeDrawer} style={styles.drawerCloseBtn}>
                  <Ionicons name="close" size={22} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <View style={styles.drawerDivider} />

              {/* Nouvelle conversation */}
              <TouchableOpacity
                style={styles.drawerItem}
                onPress={handleNewDiscussion}
              >
                <View style={styles.drawerItemIcon}>
                  <Ionicons name="add-circle-outline" size={22} color="#1A56DB" />
                </View>
                <Text style={styles.drawerItemText}>Nouvelle discussion</Text>
              </TouchableOpacity>

              {/* Historique récent */}
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>RÉCENT</Text>
                {recentConversations.length > 0 ? (
                  recentConversations.map((disco) => (
                    <TouchableOpacity 
                      key={disco.id} 
                      style={styles.drawerItem} 
                      onPress={() => loadArchivedDiscussion(disco)}
                    >
                      <View style={styles.drawerItemIcon}>
                        <Ionicons name="chatbubble-ellipses-outline" size={20} color="#6B7280" />
                      </View>
                      <Text style={styles.drawerItemText} numberOfLines={1}>
                        {disco.title}
                      </Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.drawerEmpty}>Aucune conversation récente</Text>
                )}
              </View>

              {/* Bas du drawer */}
              <View style={styles.drawerFooter}>
                <View style={styles.drawerDivider} />
                <TouchableOpacity
                  style={styles.drawerItem}
                  onPress={() => { closeDrawer(); navigation.navigate('Profile' as any); }}
                >
                  <View style={styles.drawerItemIcon}>
                    <Ionicons name="person-outline" size={20} color="#6B7280" />
                  </View>
                  <Text style={styles.drawerItemText}>Mon profil</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.drawerItem} onPress={closeDrawer}>
                  <View style={styles.drawerItemIcon}>
                    <Ionicons name="settings-outline" size={20} color="#6B7280" />
                  </View>
                  <Text style={styles.drawerItemText}>Paramètres</Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </Animated.View>
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    letterSpacing: 0.2,
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  onlineText: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '500',
  },
  messagesContainer: { flex: 1, backgroundColor: 'transparent' },
  messagesContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    paddingTop: 16,
  },
  chatWatermark: {
    position: 'absolute',
    alignSelf: 'center',
    top: '25%',
    width: 320,
    height: 320,
    opacity: Platform.OS === 'ios' ? 0.12 : 0.08,
    zIndex: 0,
  },
  emptyStateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -40,
  },
  whaleLogoContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    backgroundColor: '#EFF6FF',
    borderRadius: 36,
  },
  whaleGlow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 36,
    backgroundColor: '#1A56DB',
    opacity: 0,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    lineHeight: 30,
  },
  emptySubtitle: {
    marginTop: 10,
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  messageRow: {
    marginVertical: 4,
    width: '100%',
  },
  aiRow: { alignItems: 'flex-start' },
  userRow: { alignItems: 'flex-end' },
  messageBubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    maxWidth: '82%',
  },
  aiBubble: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  userBubble: { backgroundColor: '#1A56DB' },
  messageText: { fontSize: 15, lineHeight: 22 },
  aiText: { color: '#1F2937' },
  userText: { color: '#FFFFFF' },
  typingBubble: { opacity: 0.7, paddingVertical: 8 },
  attachmentImage: {
    width: 200,
    height: 140,
    borderRadius: 12,
    marginBottom: 6,
  },
  attachmentFile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  attachmentName: {
    fontSize: 14,
    color: '#374151',
    maxWidth: 160,
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 12 : 20,
    backgroundColor: '#FAFAFA',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 3 },
      default: {},
    }),
  },
  textInput: {
    fontSize: 16,
    color: '#111827',
    paddingHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 8,
    minHeight: 36,
  },
  inputActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    marginTop: 4,
  },
  leftActions: { flexDirection: 'row', gap: 6 },
  rightActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  searchPill: { backgroundColor: '#EFF6FF' },
  actionText: { fontSize: 13, fontWeight: '500', color: '#4B5563' },
  roundActionButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButton: { backgroundColor: '#1A56DB' },
  recordingButton: { backgroundColor: '#E11D48' },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 6,
  },
  recordingDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#E11D48',
  },
  recordingText: { fontSize: 13, color: '#E11D48', fontWeight: '600' },
  recordingHint: { fontSize: 11, color: '#9CA3AF' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  attachMenuContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 44,
  },
  attachMenuTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 20,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  attachOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },
  attachIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachOptionTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  attachOptionSub: { fontSize: 13, color: '#9CA3AF', marginTop: 1 },
  cancelBtn: {
    marginTop: 16,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
  },
  cancelText: { fontSize: 16, fontWeight: '600', color: '#6B7280' },
  drawerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 100,
  },
  drawer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: DRAWER_WIDTH,
    backgroundColor: '#FFFFFF',
    zIndex: 200,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 4, height: 0 }, shadowOpacity: 0.15, shadowRadius: 16 },
      android: { elevation: 16 },
      default: {},
    }),
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 12,
  },
  drawerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  drawerSub: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  drawerCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 16,
    marginVertical: 4,
  },
  drawerSection: {
    paddingTop: 16,
  },
  drawerSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderRadius: 12,
    marginHorizontal: 8,
    marginVertical: 2,
  },
  drawerItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerItemText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
    flex: 1,
  },
  drawerEmpty: {
    fontSize: 13,
    color: '#D1D5DB',
    paddingHorizontal: 20,
    paddingVertical: 10,
    fontStyle: 'italic',
  },
  drawerFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: 16,
  },
});

export default ConversationScreen;
