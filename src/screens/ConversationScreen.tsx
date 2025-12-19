// src/screens/ConversationScreen.tsx

import React, { useState, useEffect, useRef } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import useOllamaChat from '../hooks/useOllamaChat';
import { ChatMessage } from '../services/ai/OllamaService';

type Props = NativeStackScreenProps<RootStackParamList, 'Conversation'>;

interface Message {
  id: string;
  text: string;
  isAI: boolean;
  timestamp: Date;
  showInput?: {
    type: 'text' | 'number';
    placeholder: string;
    field: string;
  };
}

interface UserData {
  nom?: string;
  prenom?: string;
  poids?: string;
  taille?: string;
  groupeSanguin?: string;
  age?: string;
  telephone?: string;
}

const ConversationScreen = ({ navigation }: Props) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [userData, setUserData] = useState<UserData>({});
  const [currentField, setCurrentField] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingAnimation = useRef(new Animated.Value(1)).current;

  // Animation pulsante pour l'indicateur de frappe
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
      // reset to default scale
      Animated.timing(typingAnimation, { toValue: 1, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start();
    }
    return () => { mounted = false; };
  }, [isTyping, typingAnimation]);

  const { messages: serviceMessages, isLoading: serviceLoading, sendMessage, resetConversation } = useOllamaChat();
  const scrollViewRef = useRef<ScrollView>(null);

  const onboardingFlow = [
    { field: 'prenom', question: 'Quel est votre prénom pour personnaliser nos échanges ?', type: 'text' as const },
    { field: 'age', question: 'Quel âge avez-vous ? (pour adapter mes conseils)', type: 'number' as const },
  ];

  const addMessage = (text: string, isAI: boolean, showInput?: Message['showInput']) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      isAI,
      timestamp: new Date(),
      showInput,
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const startOnboarding = () => {
    addMessage('Bonjour et bienvenue ! 👋 Je suis Dr Esdras, votre assistant IA médical.', true);
    setTimeout(() => {
      addMessage('🤖 Pour activer mon IA médicale, j\'ai juste besoin de 2 informations rapides !', true);
      setTimeout(() => {
        askNextQuestion();
      }, 1000);
    }, 1500);
  };

  const askNextQuestion = () => {
    const missingFields = onboardingFlow.filter(item => !userData[item.field as keyof UserData]);

    if (missingFields.length === 0) {
      completeOnboarding();
      return;
    }

    const nextField = missingFields[0];
    setCurrentField(nextField.field);

    addMessage(nextField.question, true, {
      type: nextField.type,
      placeholder: `Votre ${nextField.field}`,
      field: nextField.field,
    });
  };

  const completeOnboarding = () => {
    setOnboardingComplete(true);
    setCurrentField(null);
    addMessage(`Parfait ${userData.prenom} ! 🎉 Je vous connais maintenant un peu mieux.`, true);
    setTimeout(() => {
      addMessage(`🤖 Mode IA activé - Vous pouvez maintenant me poser toutes vos questions médicales !

💬 Essayez par exemple :
• "J'ai de la fièvre et mal à la gorge"
• "J'ai des douleurs abdominales"
• "Quels sont les symptômes de la grippe ?"
• "Je veux des conseils sur l'alimentation"
• "Je ressens du stress, que faire ?"

Comment puis-je vous aider ?`, true);
    }, 1500);
  };

  const handleInputSubmit = async () => {
    if (!inputValue.trim()) return;

    // Si on est en onboarding
    if (currentField) {
      await handleOnboardingInput();
      return;
    }

    // Si on est en conversation libre avec GPT
    if (onboardingComplete) {
      await handleGPTConversation();
      return;
    }
  };

  const handleOnboardingInput = async () => {
    if (!currentField) return;

    // Validation spéciale pour l'âge
    if (currentField === 'age') {
      const age = parseInt(inputValue);
      if (age < 18) {
        addMessage('Je suis désolé, cette application est réservée aux personnes majeures (18 ans et plus).', true);
        return;
      }
    }

    // Validation groupe sanguin
    if (currentField === 'groupeSanguin') {
      const validGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
      if (!validGroups.includes(inputValue.toUpperCase())) {
        addMessage('Veuillez entrer un groupe sanguin valide : A+, A-, B+, B-, AB+, AB-, O+, O-', true);
        return;
      }
    }

    // Enregistrer la réponse
    setUserData(prev => ({
      ...prev,
      [currentField]: inputValue,
    }));

    // Ajouter le message utilisateur
    addMessage(inputValue, false);

    // Réinitialiser l'input
    setInputValue('');

    // Message de confirmation
    setTimeout(() => {
      addMessage('Merci ! 👍', true);
      setTimeout(() => {
        askNextQuestion();
      }, 800);
    }, 500);
  };

  const handleGPTConversation = async () => {
    const userMessage = inputValue.trim();

    // Ajouter le message utilisateur
    addMessage(userMessage, false);

    // Ajouter à l'historique pour le contexte
    const newUserMessage: ChatMessage = {
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    };

    // Optimistically add the user message to UI
    setMessages(prev => [...prev, { id: Date.now().toString(), text: userMessage, isAI: false, timestamp: new Date() }]);

    // Réinitialiser l'input
    setInputValue('');

    // Afficher l'indicateur de frappe
    setIsTyping(true);
    addMessage('🤖 Dr Esdras analyse votre message...', true);

    try {
      const assistantText = await sendMessage(userMessage);
      // Supprimer le message de "analyse"
      setMessages(prev => prev.slice(0, -1));
      setIsTyping(false);

      // Ajouter la réponse de l'IA
      addMessage(assistantText, true);

      // Optionnel: récupérer l'historique complet depuis le service (pour debug)
      // const hist = getHistory();
    } catch (err) {
      setMessages(prev => prev.slice(0, -1));
      setIsTyping(false);
      addMessage('⚠️ Erreur de connexion au service Ollama. Vérifiez la configuration.', true);
      console.error('❌ OllamaService error:', err);
    }
  };

  useEffect(() => {
    startOnboarding();
  }, []);

  // keep UI messages synchronized with service persisted history when it changes
  useEffect(() => {
    // serviceMessages contains system/user/assistant messages; we only merge assistant/user into UI
    if (!serviceMessages || serviceMessages.length === 0) return;
    // rebuild UI messages from service history (skip system messages)
    const uiMessages = serviceMessages.filter(m => m.role !== 'system').map((m, i) => ({
      id: `${i}-${m.timestamp}`,
      text: m.content,
      isAI: m.role === 'assistant',
      timestamp: new Date(m.timestamp || Date.now())
    }));
    setMessages(uiMessages);
  }, [serviceMessages]);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const renderMessage = (message: Message, index: number) => (
    <View key={message.id + '-' + index} style={styles.messageContainer}>
      {message.isAI && (
        <View style={styles.aiAvatar}>
          <Ionicons
            name={isTyping && message.text.includes('analyse votre message') ? "hourglass-outline" : "sparkles"}
            size={16}
            color="#8B5CF6"
          />
        </View>
      )}
      <View style={[
        styles.messageBubble,
        message.isAI ? styles.aiMessageBubble : styles.userMessageBubble,
        isTyping && message.text.includes('analyse votre message') && styles.typingBubble,
      ]}>
        {isTyping && message.text.includes('analyse votre message')
          ? <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Animated.View
              style={{
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: '#8B5CF6',
                transform: [{ scale: typingAnimation }],
                marginRight: 8,
              }}
            />
            <Text style={[styles.messageText, styles.typingText, { color: '#374151' }]}>Dr Esdras écrit...</Text>
          </View>
          : <Text style={[
            styles.messageText,
            message.isAI ? styles.aiMessageText : styles.userMessageText,
          ]}>
            {message.text}
          </Text>
        }
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.title}>Dr Esdras</Text>
      </View>

      <KeyboardAvoidingView style={styles.chatContainer} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Messages */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
        >
          {messages.map((message, index) => renderMessage(message, index))}
        </ScrollView>

        {/* Zone de saisie - Onboarding ou Conversation libre */}
        {(currentField || onboardingComplete) && (
          <View style={styles.inputContainer}>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.textInput}
                value={inputValue}
                onChangeText={setInputValue}
                placeholder={
                  currentField
                    ? `Entrez votre ${currentField}`
                    : "Posez votre question médicale..."
                }
                placeholderTextColor="#9CA3AF"
                keyboardType={currentField && messages[messages.length - 1]?.showInput?.type === 'number' ? 'numeric' : 'default'}
                autoFocus={currentField ? true : false}
                onSubmitEditing={handleInputSubmit}
                multiline={!currentField}
                textAlignVertical={!currentField ? "top" : "center"}
                editable={!isTyping}
              />
              <TouchableOpacity
                style={[styles.sendButton, (!inputValue.trim() || isTyping) && styles.sendButtonDisabled]}
                onPress={handleInputSubmit}
                disabled={!inputValue.trim() || isTyping}
              >
                <LinearGradient
                  colors={(!inputValue.trim() || isTyping) ? ['#D1D5DB', '#D1D5DB'] : ['#8B5CF6', '#7C3AED']}
                  style={styles.sendButtonGradient}
                >
                  <Ionicons
                    name={isTyping ? "hourglass-outline" : "send"}
                    size={20}
                    color={(!inputValue.trim() || isTyping) ? '#9CA3AF' : '#FFFFFF'}
                  />
                </LinearGradient>
              </TouchableOpacity>
            </View>
            {onboardingComplete && (
              <Text style={styles.helpText}>
                🤖 Propulsé par l'IA • Posez vos questions médicales
              </Text>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
      },
      default: {
        // @ts-ignore
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
      }
    })
  },
  backButton: {
    marginRight: 15,
    padding: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  chatContainer: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  messagesContent: {
    paddingVertical: 20,
  },
  messageContainer: {
    flexDirection: 'row',
    marginVertical: 8,
    alignItems: 'flex-end',
  },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginBottom: 2,
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    marginBottom: 4,
  },
  aiMessageBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
      android: {
        elevation: 1,
      },
      default: {
        // @ts-ignore
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.1)',
      }
    })
  },
  userMessageBubble: {
    backgroundColor: '#8B5CF6',
    borderBottomRightRadius: 8,
    marginLeft: 'auto',
    marginRight: 0,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  aiMessageText: {
    color: '#374151',
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  inputContainer: {
    paddingHorizontal: 15,
    paddingVertical: 15,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    paddingVertical: 8,
    paddingHorizontal: 5,
  },
  sendButton: {
    marginLeft: 10,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typingBubble: {
    opacity: 0.8,
  },
  typingText: {
    fontStyle: 'italic',
    opacity: 0.8,
  },
  helpText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 20,
  },
});

export default ConversationScreen;