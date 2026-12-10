import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { getApiErrorMessage } from '../services/api';
import { COLORS } from '../theme/colors';

const QUICK_PROMPTS = [
  'Documents for Germany Student visa',
  'UK Tourist visa fee and days',
  'How does passport OCR work?',
];

export default function ChatbotScreen() {
  const [aiMode, setAiMode] = useState('demo_kb');
  const [sessionId, setSessionId] = useState(`mob_${Date.now().toString(36)}`);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am your Hassle-Free Visa AI Assistant. Ask me about country requirements, fees, processing times, or tracking stages.',
      sources: [],
      mode: 'demo_kb',
    },
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    (async () => {
      let sid = await AsyncStorage.getItem('hfv_mobile_chat_session');
      if (!sid) {
        sid = `mob_${Date.now().toString(36)}`;
        await AsyncStorage.setItem('hfv_mobile_chat_session', sid);
      }
      setSessionId(sid);

      try {
        const h = await api.get('/health');
        if (h.data?.integrations?.aiChatbotMode) {
          setAiMode(h.data.integrations.aiChatbotMode);
        }
        const hist = await api.get(`/chatbot/history?sessionId=${encodeURIComponent(sid)}`);
        if (hist.data?.messages?.length > 0) {
          setMessages((prev) => [prev[0], ...hist.data.messages]);
        }
      } catch {
        // Ignore offline init errors
      }
    })();
  }, []);

  const modeLabel = (mode) => {
    if (mode === 'gemini') return 'Real AI (Gemini)';
    if (mode === 'openai') return 'Real AI (OpenAI)';
    return 'Demo KB Mode';
  };

  const sendMessage = async (override) => {
    const text = (override ?? input).trim();
    if (!text || sending) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);

    try {
      const { data } = await api.post('/chatbot/message', { message: text, sessionId });
      if (data.mode) setAiMode(data.mode);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          sources: data.sources || [],
          mode: data.mode || 'demo_kb',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Assistant unreachable: ${getApiErrorMessage(err)}`,
          sources: [],
          mode: aiMode,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.modeBanner}>
        <Ionicons name="sparkles" size={14} color={COLORS.sky700} />
        <Text style={styles.modeBannerText}>
          Active Mode: {modeLabel(aiMode)} — Verify final rules on official portals.
        </Text>
      </View>

      <ScrollView
        ref={scrollRef}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={styles.chatArea}
      >
        {messages.map((m, idx) => (
          <View
            key={idx}
            style={[styles.msgWrap, m.role === 'user' ? styles.alignRight : styles.alignLeft]}
          >
            {m.role === 'assistant' && (
              <Text style={styles.msgBadge}>{modeLabel(m.mode)}</Text>
            )}
            <View
              style={[
                styles.bubble,
                m.role === 'user' ? styles.userBubble : styles.botBubble,
              ]}
            >
              <Text style={[styles.msgText, m.role === 'user' && { color: COLORS.white }]}>
                {m.content}
              </Text>
            </View>
            {m.sources?.length > 0 && (
              <View style={styles.sourcesRow}>
                {m.sources.map((src, sIdx) => (
                  <TouchableOpacity
                    key={sIdx}
                    style={styles.sourceChip}
                    onPress={() => Linking.openURL(src.url)}
                  >
                    <Text style={styles.sourceText}>{src.label}</Text>
                    <Ionicons name="open-outline" size={12} color={COLORS.sky700} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ))}

        {sending && (
          <View style={styles.typing}>
            <ActivityIndicator size="small" color={COLORS.sky600} />
            <Text style={styles.typingText}>Checking structured visa guidance...</Text>
          </View>
        )}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.prompts}>
        {QUICK_PROMPTS.map((q) => (
          <TouchableOpacity key={q} style={styles.promptChip} onPress={() => sendMessage(q)}>
            <Text style={styles.promptText}>{q}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Ask about visas, documents, or fees..."
          placeholderTextColor={COLORS.slate400}
          onSubmitEditing={() => sendMessage()}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || sending) && { opacity: 0.5 }]}
          disabled={!input.trim() || sending}
          onPress={() => sendMessage()}
        >
          <Ionicons name="send" size={18} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  modeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.sky50,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.sky200,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  modeBannerText: { fontSize: 11, fontWeight: '700', color: COLORS.navy900, flex: 1 },
  chatArea: { padding: 14, gap: 12 },
  msgWrap: { maxWidth: '86%' },
  alignRight: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  alignLeft: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  msgBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.sky700,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 4,
    overflow: 'hidden',
  },
  bubble: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  userBubble: { backgroundColor: COLORS.navy900, borderBottomRightRadius: 4 },
  botBubble: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderBottomLeftRadius: 4,
  },
  msgText: { fontSize: 13, color: COLORS.navy900, lineHeight: 19 },
  sourcesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.sky50,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sourceText: { fontSize: 11, fontWeight: '700', color: COLORS.sky700 },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typingText: { fontSize: 12, color: COLORS.slate50 },
  prompts: { paddingHorizontal: 12, paddingVertical: 6, gap: 8, backgroundColor: COLORS.white },
  promptChip: {
    backgroundColor: COLORS.sky50,
    borderWidth: 1,
    borderColor: COLORS.sky200,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  promptText: { fontSize: 11, fontWeight: '600', color: COLORS.sky700 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate200,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.navy900,
  },
  sendBtn: {
    backgroundColor: COLORS.sky600,
    borderRadius: 12,
    padding: 11,
  },
});
