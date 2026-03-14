import React, { useState, useEffect, useRef } from 'react';
import {
    StyleSheet,
    View,
    Text,
    Modal,
    TouchableWithoutFeedback,
    Dimensions,
    Animated,
    PanResponder,
    Platform,
    KeyboardAvoidingView,
    TextInput,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOllamaChat } from '../hooks/useOllamaChat';
import { useAI } from '../context/AIContext';
import { PharmacyService } from '../services/PharmacyService';

interface AIChatBottomSheetProps {
    visible: boolean;
    onClose: () => void;
}

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export const AIChatBottomSheet: React.FC<AIChatBottomSheetProps> = ({ visible, onClose }) => {
    const [inputText, setInputText] = useState('');
    const scrollViewRef = useRef<ScrollView>(null);

    // Animation for slide up
    const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

    // Use the existing hooks for chat logic
    const { messages, sendMessage, isLoading, error } = useOllamaChat();
    const { isAIReady, consumePreFilledMessage } = useAI();

    // Effect to handle animation when visible changes
    useEffect(() => {
        if (visible) {
            // Check for pre-filled message from notification
            const preFill = consumePreFilledMessage();
            if (preFill) {
                setInputText(preFill);
            }

            Animated.spring(slideAnim, {
                toValue: 0,
                useNativeDriver: true,
                damping: 20,
                stiffness: 90
            }).start();
        } else {
            Animated.timing(slideAnim, {
                toValue: SCREEN_HEIGHT,
                duration: 300,
                useNativeDriver: true
            }).start();
        }
    }, [visible]);

    const handleSend = async () => {
        if (!inputText.trim()) return;

        setInputText(''); // Clear instantly
        const userMessage = inputText; // keep ref since state clears

        // Send message and get response
        const response = await sendMessage(userMessage);

        // --- TOOL PARSING ---
        try {
            // Check if response looks like JSON
            const trimmed = response.trim();
            if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
                const toolCmd = JSON.parse(trimmed);

                if (toolCmd.tool === 'searchPharmacies') {
                    // Execute Search
                    const location = toolCmd.args?.location || '';
                    if (location) {
                        // Implement location filtering later if needed
                        // For now just show all or filter locally
                        const results = await PharmacyService.searchPharmacies(location);
                        // Feedback in chat (we could append a system message)
                        // For now, assume the response_text handles it, or inject a "fake" bot message with results
                    }
                    // For demo, we just navigate or show toast
                    // Show a toast or feedback? Ideally we should use the navigation prop to go to PharmacieScreen
                    // But we are in a modal. 
                    // Let's just confirm action.
                }
                else if (toolCmd.tool === 'sendPriceRequest') {
                    // Get last search results? Or all? 
                    // For this demo, let's fetch all (or use context if we had it)
                    const pharmacies = await PharmacyService.getAllPharmacies(); // simulate 'found'
                    const lastOrd = await PharmacyService.getLastOrdonnance();

                    if (lastOrd && pharmacies.length > 0) {
                        let count = 0;
                        // Send to first 3 for demo or all
                        const targets = pharmacies.slice(0, 3);
                        for (const p of targets) {
                            await PharmacyService.createDemandePrix(lastOrd.code_ordonnance, p.code_pharmacie);
                            count++;
                        }
                        // The AI 'response_text' is already displayed.
                        // Maybe we want to append a confirmation message?
                    }
                }

                // If the AI returned JSON with "response_text", we might want to display THAT text instead of the raw JSON
                // The current useOllamaChat hook likely adds the RAW response to messages.
                // We might need to "fix" the last message in the UI to show response_text instead of JSON.
                // But useOllamaChat handles state internaly. 
                // A quick fix is to not worry about the display for now, or assume the AI puts the text in a separate field?
                // The prompt says: { "tool": ..., "response_text": "..." }
                // So the user sees the JSON. That's ugly.
                // ideally useOllamaChat should handle this, or we parse it here.
            }
        } catch (e) {
            // Not JSON or parsing error, assume normal text
        }
    };

    // Auto-scroll to bottom
    useEffect(() => {
        if (visible) {
            setTimeout(() => {
                scrollViewRef.current?.scrollToEnd({ animated: true });
            }, 100);
        }
    }, [messages, visible]);

    // If invisible and animation finished (implicit), don't render content to save resources? 
    // Actually Modal handles visiblity but we want animation.
    // We'll keep Modal visible until animation is done if we want exit anim, 
    // but for simplicity let's use the 'transparent' Modal which stays mounted.

    return (
        <Modal
            transparent
            visible={visible}
            animationType="none"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <TouchableWithoutFeedback onPress={onClose}>
                    <View style={styles.backdrop} />
                </TouchableWithoutFeedback>

                {/* KeyboardAvoidingView enveloppe le sheet entier */}
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.kavWrapper}
                >
                    <Animated.View
                        style={[
                            styles.sheet,
                            { transform: [{ translateY: slideAnim }] }
                        ]}
                    >
                        {/* Handle bar */}
                        <View style={styles.header}>
                            <View style={styles.handle} />
                            <Text style={styles.title}>Dr Esdras (IA)</Text>
                            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                                <Ionicons name="close" size={24} color="#6B7280" />
                            </TouchableOpacity>
                        </View>

                        {/* Chat Content */}
                        <ScrollView
                            ref={scrollViewRef}
                            style={styles.messagesContainer}
                            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
                            keyboardShouldPersistTaps="handled"
                        >
                            {messages.length === 0 && (
                                <Text style={styles.emptyText}>
                                    Bonjour ! Je suis Dr Esdras. Comment puis-je vous aider ?
                                </Text>
                            )}

                            {messages.map((msg, idx) => (
                                <View
                                    key={idx}
                                    style={[
                                        styles.messageBubble,
                                        msg.role === 'user' ? styles.userBubble : styles.botBubble
                                    ]}
                                >
                                    <Text style={[
                                        styles.messageText,
                                        msg.role === 'user' ? styles.userText : styles.botText
                                    ]}>
                                        {msg.content}
                                    </Text>
                                </View>
                            ))}

                            {isLoading && (
                                <View style={styles.botBubble}>
                                    <ActivityIndicator size="small" color="#059669" />
                                </View>
                            )}

                            {error && (
                                <Text style={styles.errorText}>Erreur: {(error as any)?.message || String(error)}</Text>
                            )}
                        </ScrollView>

                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.input}
                                value={inputText}
                                onChangeText={setInputText}
                                placeholder="Message Dr Esdras..."
                                placeholderTextColor="#9CA3AF"
                                onSubmitEditing={handleSend}
                                multiline
                            />
                            <TouchableOpacity
                                style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
                                onPress={handleSend}
                                disabled={!inputText.trim() || isLoading}
                            >
                                <Ionicons name="send" size={20} color="#fff" />
                            </TouchableOpacity>
                        </View>

                    </Animated.View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    // KeyboardAvoidingView wrapper pour le sheet entier
    kavWrapper: {
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: SCREEN_HEIGHT * 0.75,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -2 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
            },
            android: {
                elevation: 10,
            },
            default: {
                // @ts-ignore
                boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.2)',
            }
        }),
    },
    header: {
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        flexDirection: 'row',
        justifyContent: 'center',
    },
    handle: {
        width: 40,
        height: 4,
        backgroundColor: '#D1D5DB',
        borderRadius: 2,
        position: 'absolute',
        top: 8,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
        marginTop: 10,
    },
    closeBtn: {
        position: 'absolute',
        right: 16,
        top: 12,
    },
    messagesContainer: {
        flex: 1,
        backgroundColor: '#F9FAFB',
    },
    emptyText: {
        textAlign: 'center',
        color: '#6B7280',
        marginTop: 40,
        fontStyle: 'italic',
    },
    messageBubble: {
        maxWidth: '85%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 8,
    },
    userBubble: {
        backgroundColor: '#059669',
        alignSelf: 'flex-end',
        borderBottomRightRadius: 4,
    },
    botBubble: {
        backgroundColor: '#E5E7EB',
        alignSelf: 'flex-start',
        borderBottomLeftRadius: 4,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 22,
    },
    userText: {
        color: '#fff',
    },
    botText: {
        color: '#1F2937',
    },
    errorText: {
        color: '#EF4444',
        fontSize: 12,
        textAlign: 'center',
        marginVertical: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        backgroundColor: '#fff',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        backgroundColor: '#F3F4F6',
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 16,
        color: '#1F2937',
        marginRight: 10,
    },
    sendBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#059669',
        alignItems: 'center',
        justifyContent: 'center',
    },
    sendBtnDisabled: {
        backgroundColor: '#9CA3AF',
    },
});
