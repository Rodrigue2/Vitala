// src/components/AIModelDownloader.tsx

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AIModelManager, ModelInfo } from '../services/ai/AIModelManager';

interface Props {
  visible: boolean;
  onClose: () => void;
  onModelSelected?: (modelName: string) => void;
}

export const AIModelDownloader: React.FC<Props> = ({ 
  visible, 
  onClose, 
  onModelSelected 
}) => {
  const [modelManager] = useState(new AIModelManager());
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      loadModels();
    }
  }, [visible]);

  const loadModels = async () => {
    try {
      setLoading(true);
      const availableModels = await modelManager.loadModelsState();
      setModels(availableModels);
    } catch (error) {
      console.error('Erreur chargement modèles:', error);
      Alert.alert('Erreur', 'Impossible de charger la liste des modèles');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadModel = async (modelName: string) => {
    try {
      setDownloading(modelName);
      setDownloadProgress(0);

      const success = await modelManager.downloadModel(
        modelName,
        (progress) => setDownloadProgress(progress)
      );

      if (success) {
        Alert.alert(
          'Téléchargement terminé',
          `Le modèle ${modelName} est prêt à être utilisé !`,
          [
            {
              text: 'Utiliser ce modèle',
              onPress: () => {
                if (onModelSelected) {
                  onModelSelected(modelName);
                }
                onClose();
              }
            },
            { text: 'OK' }
          ]
        );
        await loadModels(); // Recharger la liste
      } else {
        Alert.alert('Erreur', 'Échec du téléchargement du modèle');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Erreur lors du téléchargement');
    } finally {
      setDownloading(null);
      setDownloadProgress(0);
    }
  };

  const handleDeleteModel = async (modelName: string) => {
    Alert.alert(
      'Supprimer le modèle',
      `Êtes-vous sûr de vouloir supprimer ${modelName} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            const success = await modelManager.deleteModel(modelName);
            if (success) {
              await loadModels();
            }
          }
        }
      ]
    );
  };

  const getModelIcon = (modelName: string): string => {
    if (modelName.includes('DialoGPT')) return 'chatbubbles-outline';
    if (modelName.includes('BioGPT')) return 'medical-outline';
    if (modelName.includes('LLaMA')) return 'telescope-outline';
    return 'hardware-chip-outline';
  };

  const getModelDescription = (modelName: string): string => {
    if (modelName.includes('DialoGPT')) {
      return 'Modèle conversationnel rapide, idéal pour le chat médical de base';
    }
    if (modelName.includes('BioGPT')) {
      return 'Modèle spécialisé biomédical avec terminologie médicale avancée';
    }
    if (modelName.includes('LLaMA')) {
      return 'Modèle puissant pour diagnostics complexes (nécessite plus d\'espace)';
    }
    return 'Modèle IA médical généraliste';
  };

  const formatSize = (sizeInMB: number): string => {
    if (sizeInMB < 1024) {
      return `${sizeInMB} MB`;
    }
    return `${(sizeInMB / 1024).toFixed(1)} GB`;
  };

  const renderModelCard = (model: ModelInfo) => (
    <View key={model.name} style={styles.modelCard}>
      <View style={styles.modelHeader}>
        <View style={styles.modelIconContainer}>
          <Ionicons 
            name={getModelIcon(model.name) as any} 
            size={32} 
            color="#039790" 
          />
        </View>
        <View style={styles.modelInfo}>
          <Text style={styles.modelName}>{model.name}</Text>
          <Text style={styles.modelDescription}>
            {getModelDescription(model.name)}
          </Text>
          <Text style={styles.modelSize}>
            Taille: {formatSize(model.size)}
          </Text>
        </View>
        <View style={styles.modelStatus}>
          {model.isDownloaded ? (
            <View style={styles.downloadedBadge}>
              <Ionicons name="checkmark-circle" size={20} color="#10B981" />
              <Text style={styles.downloadedText}>Téléchargé</Text>
            </View>
          ) : (
            <View style={styles.notDownloadedBadge}>
              <Ionicons name="cloud-download-outline" size={20} color="#6B7280" />
              <Text style={styles.notDownloadedText}>Non téléchargé</Text>
            </View>
          )}
        </View>
      </View>

      {downloading === model.name && (
        <View style={styles.downloadProgress}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${downloadProgress}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>
            {Math.round(downloadProgress)}%
          </Text>
        </View>
      )}

      <View style={styles.modelActions}>
        {model.isDownloaded ? (
          <>
            <Pressable
              style={styles.useButton}
              onPress={() => {
                if (onModelSelected) {
                  onModelSelected(model.name);
                }
                onClose();
              }}
            >
              <LinearGradient
                colors={['#039790', '#02665E']}
                style={styles.buttonGradient}
              >
                <Ionicons name="play" size={16} color="#fff" />
                <Text style={styles.buttonText}>Utiliser</Text>
              </LinearGradient>
            </Pressable>
            <Pressable
              style={styles.deleteButton}
              onPress={() => handleDeleteModel(model.name)}
            >
              <Ionicons name="trash-outline" size={16} color="#EF4444" />
              <Text style={styles.deleteButtonText}>Supprimer</Text>
            </Pressable>
          </>
        ) : (
          <Pressable
            style={styles.downloadButton}
            onPress={() => handleDownloadModel(model.name)}
            disabled={downloading !== null}
          >
            <LinearGradient
              colors={downloading === model.name ? ['#9CA3AF', '#6B7280'] : ['#3B82F6', '#2563EB']}
              style={styles.buttonGradient}
            >
              {downloading === model.name ? (
                <ActivityIndicator size={16} color="#fff" />
              ) : (
                <Ionicons name="download" size={16} color="#fff" />
              )}
              <Text style={styles.buttonText}>
                {downloading === model.name ? 'Téléchargement...' : 'Télécharger'}
              </Text>
            </LinearGradient>
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#000" />
          </Pressable>
          <Text style={styles.title}>Modèles IA Médicaux</Text>
          <View style={{ width: 24 }} />
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#039790" />
            <Text style={styles.loadingText}>Chargement des modèles...</Text>
          </View>
        ) : (
          <ScrollView 
            style={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.infoCard}>
              <Ionicons name="information-circle" size={24} color="#3B82F6" />
              <View style={styles.infoText}>
                <Text style={styles.infoTitle}>À propos des modèles IA</Text>
                <Text style={styles.infoDescription}>
                  Ces modèles permettent à Dr Esdras de vous offrir une assistance médicale plus intelligente. 
                  Choisissez selon vos besoins et l'espace disponible sur votre appareil.
                </Text>
              </View>
            </View>

            {models.map(renderModelCard)}

            <View style={styles.recommendationCard}>
              <Text style={styles.recommendationTitle}>💡 Recommandations</Text>
              <Text style={styles.recommendationText}>
                • <Text style={styles.bold}>DialoGPT-Medical</Text> : Parfait pour débuter, rapide et léger{'\n'}
                • <Text style={styles.bold}>BioGPT</Text> : Meilleure précision médicale, taille modérée{'\n'}
                • <Text style={styles.bold}>Medical-LLaMA</Text> : Le plus puissant mais volumineux
              </Text>
            </View>
          </ScrollView>
        )}
      </View>
    </Modal>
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
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 16,
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 4,
  },
  infoDescription: {
    fontSize: 14,
    color: '#3730A3',
    lineHeight: 20,
  },
  modelCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modelHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  modelIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  modelInfo: {
    flex: 1,
  },
  modelName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  modelDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 6,
  },
  modelSize: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  modelStatus: {
    alignItems: 'center',
  },
  downloadedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  downloadedText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  notDownloadedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  notDownloadedText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  downloadProgress: {
    marginBottom: 12,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  modelActions: {
    flexDirection: 'row',
    gap: 12,
  },
  useButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  downloadButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    gap: 6,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButtonText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  recommendationCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    marginBottom: 32,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#92400E',
    marginBottom: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: '#78350F',
    lineHeight: 22,
  },
  bold: {
    fontWeight: 'bold',
  },
});

export default AIModelDownloader;