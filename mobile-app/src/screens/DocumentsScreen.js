import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import api, { getApiErrorMessage } from '../services/api';
import { COLORS } from '../theme/colors';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, LoadingView } from '../components/StateViews';

const DOC_TYPES = [
  { id: 'passport', label: 'Passport' },
  { id: 'photograph', label: 'Photo' },
  { id: 'bank_statement', label: 'Bank Stmt' },
  { id: 'invitation_letter', label: 'Invitation' },
  { id: 'employment_letter', label: 'Employment' },
  { id: 'travel_itinerary', label: 'Itinerary' },
];

export default function DocumentsScreen({ route }) {
  const applicationId = route?.params?.applicationId || '';
  const [docType, setDocType] = useState('passport');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const loadDocs = useCallback(async () => {
    try {
      const { data } = await api.get('/documents/my');
      setDocuments(data.documents || []);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDocs();
    }, [loadDocs])
  );

  const uploadAsset = async ({ uri, name, mimeType }) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', {
        uri,
        name: name || `document_${Date.now()}.jpg`,
        type: mimeType || 'image/jpeg',
      });
      formData.append('documentType', docType);
      if (applicationId) formData.append('applicationId', applicationId);

      const { data } = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      Alert.alert('OCR Complete', data.message);
      await loadDocs();
    } catch (err) {
      Alert.alert('Upload Error', getApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const pickFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/jpeg', 'image/png'],
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      await uploadAsset({ uri: a.uri, name: a.name, mimeType: a.mimeType });
    }
  };

  const pickFromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Camera permission is required to capture documents.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.9 });
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      await uploadAsset({
        uri: a.uri,
        name: a.fileName || `${docType}_${Date.now()}.jpg`,
        mimeType: a.mimeType || 'image/jpeg',
      });
    }
  };

  const deleteDoc = async (docId) => {
    try {
      await api.delete(`/documents/${docId}`);
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.notice}>
        <Ionicons name="shield-outline" size={18} color={COLORS.amber700} />
        <Text style={styles.noticeText}>
          Automated OCR checks readability and visible fields only. It does not verify legal
          authenticity or guarantee embassy acceptance.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Select Document Type</Text>
        <View style={styles.typesGrid}>
          {DOC_TYPES.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.typeChip, docType === t.id && styles.typeChipActive]}
              onPress={() => setDocType(t.id)}
            >
              <Text style={[styles.typeText, docType === t.id && { color: COLORS.white }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity style={styles.primaryBtn} onPress={pickFile} disabled={uploading}>
            {uploading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={17} color={COLORS.white} />
                <Text style={styles.btnText}>Pick PDF / Image</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.skyBtn} onPress={pickFromCamera} disabled={uploading}>
            <Ionicons name="camera-outline" size={17} color={COLORS.white} />
            <Text style={styles.btnText}>Scan Camera</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Verification Results ({documents.length})</Text>
      {loading ? (
        <LoadingView label="Loading documents..." />
      ) : documents.length === 0 ? (
        <EmptyState
          icon="scan-outline"
          title="No documents uploaded"
          description="Pick a PDF/JPG/PNG or scan with your camera above to run AI OCR verification."
        />
      ) : (
        documents.map((doc) => (
          <View key={doc._id} style={styles.card}>
            <View style={styles.docHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.docName}>{doc.originalName}</Text>
                <Text style={styles.docMeta}>
                  {doc.documentType.replace(/_/g, ' ')} • {doc.ocrResult?.ocrMode || 'OCR'} •{' '}
                  {Math.round((doc.ocrResult?.confidence || 0) * 100)}%
                </Text>
              </View>
              <StatusBadge status={doc.verificationStatus} />
            </View>

            {doc.ocrResult?.issues?.length > 0 && (
              <View style={styles.issueBox}>
                <Text style={styles.issueTitle}>Findings / Issues:</Text>
                {doc.ocrResult.issues.map((i, idx) => (
                  <Text key={idx} style={styles.issueBody}>• {i}</Text>
                ))}
              </View>
            )}

            {doc.ocrResult?.suggestions?.length > 0 && (
              <View style={styles.suggestBox}>
                <Text style={styles.suggestTitle}>Suggestions:</Text>
                {doc.ocrResult.suggestions.map((s, idx) => (
                  <Text key={idx} style={styles.suggestBody}>• {s}</Text>
                ))}
              </View>
            )}

            <TouchableOpacity style={styles.delBtn} onPress={() => deleteDoc(doc._id)}>
              <Ionicons name="trash-outline" size={14} color={COLORS.rose700} />
              <Text style={styles.delText}>Delete Document</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  notice: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.amber50,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 14,
    padding: 12,
  },
  noticeText: { flex: 1, fontSize: 12, color: COLORS.amber700, lineHeight: 17 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 16,
    gap: 10,
  },
  heading: { fontSize: 15, fontWeight: '800', color: COLORS.navy900 },
  typesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeChip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  typeChipActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  typeText: { fontSize: 12, fontWeight: '700', color: COLORS.slate700 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.navy900,
    borderRadius: 12,
    paddingVertical: 12,
  },
  skyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.sky600,
    borderRadius: 12,
    paddingVertical: 12,
  },
  btnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy900 },
  docHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  docName: { fontSize: 14, fontWeight: '700', color: COLORS.navy900 },
  docMeta: { fontSize: 11, color: COLORS.slate500, textTransform: 'capitalize' },
  issueBox: { backgroundColor: COLORS.amber50, borderRadius: 10, padding: 10, gap: 2 },
  issueTitle: { fontSize: 11, fontWeight: '800', color: COLORS.amber700 },
  issueBody: { fontSize: 12, color: COLORS.amber700 },
  suggestBox: { backgroundColor: COLORS.sky50, borderRadius: 10, padding: 10, gap: 2 },
  suggestTitle: { fontSize: 11, fontWeight: '800', color: COLORS.sky700 },
  suggestBody: { fontSize: 12, color: COLORS.navy900 },
  delBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end' },
  delText: { fontSize: 12, fontWeight: '700', color: COLORS.rose700 },
});
