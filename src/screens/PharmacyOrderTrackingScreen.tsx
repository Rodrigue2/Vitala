import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, TouchableOpacity, Modal, Image, Linking, ScrollView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { LinearGradient } from 'expo-linear-gradient';

type Props = NativeStackScreenProps<RootStackParamList, 'PharmacyOrderTracking'>;

const PAYMENT_METHODS = [
  { id: 'wave', name: 'Wave', color: '#16B4F8' },
  { id: 'orange', name: 'Orange Money', color: '#FF7900' },
  { id: 'mtn', name: 'MTN Mobile Money', color: '#FFCC00' },
];

const RIDE_APPS = [
  { id: 'bolt', name: 'Bolt', label: 'Bolt', bgColor: '#33BC64', type: 'text' },
  { id: 'earth', name: 'Google Earth', icon: 'earth', bgColor: '#1E40AF', type: 'icon' },
  { id: 'gozem', name: 'Gozem', label: 'G', bgColor: '#25A14C', type: 'text', fontStyle: 'italic' },
  { id: 'maps', name: 'Maps', icon: 'location', bgColor: '#FFFFFF', iconColor: '#EA4335', type: 'icon' },
  { id: 'uber', name: 'Uber', label: 'Uber', bgColor: '#000000', type: 'text' },
  { id: 'yango', name: 'Yango', label: 'YANGO', bgColor: '#F10000', type: 'text', fontStyle: 'italic', fontWeight: '900' },
  { id: 'zoom', name: 'Zoom', label: 'zoom', bgColor: '#2D8CFF', type: 'text' },
];

export default function PharmacyOrderTrackingScreen({ navigation, route }: Props) {
  const { pharmacyName, pharmacyLocation, pharmacyAddress, pharmacyLat, pharmacyLon } = route.params;
  const [step, setStep] = useState<number>(0);
  const [showPaymentSelection, setShowPaymentSelection] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [showDeliveryApps, setShowDeliveryApps] = useState(false);
  const [pharmacyMessage, setPharmacyMessage] = useState<{title: string, content: string} | null>(null);
  const [isMessageResolved, setIsMessageResolved] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Constants
  const BASE_PRICE = 14500;
  const FEE_PERCENT = 0.03;
  const feeAmount = Math.round(BASE_PRICE * FEE_PERCENT);

  useEffect(() => {
    // Simulate progression
    const t1 = setTimeout(() => setStep(1), 2000); // 0 -> Reçu
    
    // After 4s of being in "En traitement", simulate a message from pharmacy
    const t2 = setTimeout(() => {
      setPharmacyMessage({
        title: "Substitution suggérée",
        content: "Le médicament 'Augmentin 1g' est en rupture. Nous vous suggérons 'Amoxicilline/Acide Clavulanique' (Générique) à la place. Acceptez-vous ?"
      });
    }, 5000);
    
    // Check subscription status
    const checkSubscription = async () => {
      const activated = await AsyncStorage.getItem('vitala_plan_activated');
      setIsSubscribed(activated === 'true');
    };
    checkSubscription();

    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const resolvePharmacyMessage = () => {
    setPharmacyMessage(null);
    setIsMessageResolved(true);
    // Continue to step 2 after resolution
    setTimeout(() => setStep(2), 1000);
  };

  const handlePaymentSelect = (methodId: string) => {
    setPaymentLoading(true);
    // Simulate loading payment
    setTimeout(() => {
      setPaymentLoading(false);
      setShowPaymentSelection(false);
      setIsPaid(true);
    }, 1500);
  };

  const handleFulfillment = (type: 'delivery' | 'pickup') => {
    if (type === 'delivery') {
      setShowDeliveryApps(true);
    } else {
      alert("La pharmacie est notifiée de votre passage !");
      navigation.popToTop();
    }
  };

  const openAppLaunch = async (appId: string) => {
    const originName = encodeURIComponent(pharmacyAddress || pharmacyName);
    const destName = encodeURIComponent("Ma position");
    
    let urlsToTry = [];
    if (appId === 'yango') {
      const lat = pharmacyLat;
      const lon = pharmacyLon;
      const ll = lat && lon ? `${lat},${lon}` : null;
      
      urlsToTry = [
        // Role: Standard Taxi Ride (Pickup at Pharmacy, Dropoff at Me)
        `yandextaxi://route?${ll ? `sll=${ll}` : `pickup-name=${originName}`}&dropoff-name=Ma%20position`,
        `yango://route?${ll ? `sll=${ll}` : `pickup-name=${originName}`}&dropoff-name=Ma%20position`,
        `yandextaxi://route?pickup-name=${originName}&dropoff-name=Ma%20position`,
        `yango://route?pickup-name=${originName}&dropoff-name=Ma%20position`,

        // Basic app openers
        `yango://`,
        `yandextaxi://`
      ];
    } else {
      let url = '';
      switch (appId) {
        case 'uber':
          url = `uber://?action=setPickup&pickup[formatted_address]=${originName}&dropoff[formatted_address]=${destName}`;
          break;
        case 'bolt':
          url = `taxify://`;
          break;
        case 'gozem':
          url = `gozem://`;
          break;
        case 'zoom':
          url = `zoomus://`;
          break;
        case 'earth':
          url = `googleearth://`;
          break;
        case 'maps':
        default:
          url = `https://www.google.com/maps/dir/?api=1&origin=${originName}&destination=${destName}`;
          break;
      }
      urlsToTry = [url];
    }
    
    try {
      await RenderingTryOpen(urlsToTry, appId, originName, destName);
    } catch (err) { }
    
    setShowDeliveryApps(false);
  };

  const RenderingTryOpen = async (urls: string[], appId: string, origin: string, dest: string) => {
    let opened = false;
    for (const url of urls) {
      try {
        await Linking.openURL(url);
        opened = true;
        break;
      } catch (e) {
        // Skip and try next URL scheme
      }
    }

    if (!opened && appId !== 'maps') {
      // For Yango, user wants a download prompt if not installed
      if (appId === 'yango') {
        const storeUrl = Platform.OS === 'ios' 
          ? 'https://apps.apple.com/app/id1439220000' // Example Yango iOS ID
          : 'https://play.google.com/store/apps/details?id=com.yandex.yango';
        
        Linking.openURL(storeUrl).catch(() => {
          alert("Impossible d'ouvrir l'App Store.");
        });
        return;
      }

      const fallbackUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}`;
      Linking.openURL(fallbackUrl).catch(() => {
        alert("L'application n'est pas installée.");
      });
    }
  };

  const renderStep = (index: number, title: string, description: string, icon: any) => {
    const isActive = step >= index;
    const isCurrent = step === index;

    return (
      <View style={styles.stepContainer}>
        <View style={styles.stepLeft}>
          <View style={[styles.stepDot, isActive && styles.stepDotActive]}>
            {isActive ? (
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
            ) : (
              <View style={styles.stepDotInner} />
            )}
          </View>
          {index < 2 && <View style={[styles.stepLine, isActive && styles.stepLineActive]} />}
        </View>
        
        <View style={[styles.stepCard, isActive && styles.stepCardActive, isCurrent && styles.stepCardCurrent]}>
          <View style={[styles.stepIconBg, isActive && styles.stepIconBgActive]}>
            <Ionicons name={icon} size={24} color={isActive ? "#FFFFFF" : "#94A3B8"} />
          </View>
          <View style={styles.stepInfo}>
            <Text style={[styles.stepTitle, isActive && styles.stepTitleActive]}>{title}</Text>
            <Text style={styles.stepDesc}>{description}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1E293B" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Suivi de commande</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView 
          style={styles.content} 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.pharmaName}>{pharmacyName}</Text>
          <Text style={styles.orderId}>Commande #ORD-4592</Text>

          <View style={styles.trackerArea}>
            {renderStep(0, "Ordonnance reçue", "La pharmacie a bien reçu votre demande.", "document-text")}
            {renderStep(1, "En traitement", "Le pharmacien vérifie les disponibilités et prépare la facture.", "medical")}
            {renderStep(2, "Commande traitée", "Vos médicaments sont prêts.", "checkmark-circle")}
          </View>

          {/* Pharmacy Message / Interaction */}
          {pharmacyMessage && (
            <Animated.View style={styles.messageCard}>
              <View style={styles.messageHeader}>
                <View style={styles.pharmacyAvatar}>
                  <Ionicons name="medical" size={20} color="#FFFFFF" />
                </View>
                <View>
                  <Text style={styles.messageTitle}>{pharmacyMessage.title}</Text>
                  <Text style={styles.messageSubtitle}>Message de la pharmacie</Text>
                </View>
              </View>
              
              <Text style={styles.messageBody}>{pharmacyMessage.content}</Text>
              
              <View style={styles.messageActions}>
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.refuseBtn]} 
                  onPress={() => resolvePharmacyMessage()}
                >
                  <Text style={styles.refuseBtnText}>Refuser</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.proposeBtn]} 
                  onPress={() => {
                    alert("Veuillez saisir votre suggestion...");
                    resolvePharmacyMessage();
                  }}
                >
                  <Text style={styles.proposeBtnText}>Proposer</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.acceptBtn]} 
                  onPress={() => resolvePharmacyMessage()}
                >
                  <Text style={styles.acceptBtnText}>Accepter</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}

          {step === 2 && !isPaid && (
            <Animated.View style={styles.billingCard}>
              <Text style={styles.billingTitle}>Total à payer</Text>
              
              {isSubscribed ? (
                <>
                  <Text style={styles.billingAmount}>{BASE_PRICE.toLocaleString()} FCFA</Text>
                  <Text style={styles.feeInfoSubscribed}>+ 0 FCFA de frais pour abonné</Text>
                  <View style={styles.savingsBadge}>
                    <Ionicons name="sparkles" size={14} color="#039790" />
                    <Text style={styles.savingsText}>Vous économisez {feeAmount} FCFA</Text>
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.billingAmount}>
                    {(BASE_PRICE + feeAmount).toLocaleString()} FCFA
                  </Text>
                  <Text style={styles.feeInfoNonSubscribed}>
                    ({BASE_PRICE.toLocaleString()} + {feeAmount.toLocaleString()} FCFA de frais)
                  </Text>
                  <TouchableOpacity 
                    style={styles.promoSubContainer}
                    onPress={() => navigation.navigate('Subscription')}
                  >
                    <Text style={styles.promoSubText}>0 FCFA de frais pour les abonnés</Text>
                    <Ionicons name="arrow-forward" size={12} color="#039790" />
                  </TouchableOpacity>
                </>
              )}
              
              <TouchableOpacity style={styles.payButton} onPress={() => setShowPaymentSelection(true)}>
                <LinearGradient
                  colors={['#039790', '#02665E']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.payGradient}
                >
                  <Text style={styles.payText}>Payer maintenant</Text>
                  <Ionicons name="wallet-outline" size={20} color="#FFFFFF" />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          )}

          {isPaid && (
            <Animated.View style={styles.postPaymentCard}>
              <View style={styles.successHeader}>
                <Ionicons name="checkmark-circle" size={48} color="#10B981" />
                <Text style={styles.successTitle}>Paiement validé !</Text>
                <Text style={styles.successDesc}>Comment souhaitez-vous récupérer vos médicaments ?</Text>
              </View>

              <TouchableOpacity style={styles.fulfillmentButton} onPress={() => handleFulfillment('delivery')}>
                <Ionicons name="bicycle-outline" size={24} color="#3B82F6" />
                <Text style={styles.fulfillmentText}>Demander une livraison</Text>
                <Ionicons name="chevron-forward" size={20} color="#CBD5E1" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>

              <TouchableOpacity style={styles.fulfillmentButton} onPress={() => handleFulfillment('pickup')}>
                <Ionicons name="walk-outline" size={24} color="#10B981" />
                <Text style={styles.fulfillmentText}>Je passe récupérer en personne</Text>
                <Ionicons name="chevron-forward" size={20} color="#CBD5E1" style={{ marginLeft: 'auto' }} />
              </TouchableOpacity>
            </Animated.View>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Payment Selection Modal */}
      <Modal visible={showPaymentSelection} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Moyen de paiement</Text>
              <TouchableOpacity onPress={() => setShowPaymentSelection(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            {paymentLoading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Traitement du paiement...</Text>
              </View>
            ) : (
              <View style={styles.paymentList}>
                {PAYMENT_METHODS.map(method => (
                  <TouchableOpacity 
                    key={method.id} 
                    style={styles.paymentItem}
                    onPress={() => handlePaymentSelect(method.id)}
                  >
                    <View style={[styles.paymentIconBg, { backgroundColor: method.color + '20' }]}>
                      <Ionicons name="phone-portrait-outline" size={24} color={method.color} />
                    </View>
                    <Text style={styles.paymentName}>{method.name}</Text>
                    <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Delivery Apps Bottom Sheet */}
      <Modal visible={showDeliveryApps} transparent animationType="fade">
        <View style={[styles.modalOverlay, { justifyContent: 'center' }]}>
          <View style={styles.modalContent}>
            <Text style={styles.appSheetTitle}>Ouvrir avec</Text>
            
            <View style={styles.appsGrid}>
              {RIDE_APPS.map(app => (
                <TouchableOpacity 
                  key={app.id} 
                  style={styles.appIconContainer}
                  onPress={() => openAppLaunch(app.id)}
                >
                  <View style={[
                    styles.appIconBg, 
                    { backgroundColor: app.bgColor },
                    app.id === 'maps' && { borderWidth: 1, borderColor: '#E2E8F0' }
                  ]}>
                    {app.type === 'icon' ? (
                      <Ionicons name={app.icon as any} size={30} color={app.iconColor || "#FFFFFF"} />
                    ) : (
                      <Text style={[
                         styles.appIconText, 
                         app.fontStyle && { fontStyle: app.fontStyle as any },
                         app.fontWeight && { fontWeight: app.fontWeight as any }
                      ]}>
                        {app.label}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.appNameText}>{app.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.cancelButton} onPress={() => setShowDeliveryApps(false)}>
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  content: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 40 },
  
  pharmaName: { fontSize: 22, fontWeight: '800', color: '#1E293B', marginBottom: 4 },
  orderId: { fontSize: 14, color: '#64748B', fontWeight: '500', marginBottom: 30 },

  trackerArea: {
    marginBottom: 30,
  },
  stepContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  stepLeft: {
    alignItems: 'center',
    marginRight: 16,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  stepDotActive: { backgroundColor: '#039790' },
  stepDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  stepLine: {
    width: 2,
    height: 70, // Matches card height roughly
    backgroundColor: '#E2E8F0',
    position: 'absolute',
    top: 24,
    zIndex: 1,
  },
  stepLineActive: { backgroundColor: '#039790' },
  
  stepCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    opacity: 0.6,
  },
  stepCardActive: {
    borderColor: '#E2E8F0',
    opacity: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  stepCardCurrent: {
    borderColor: '#039790',
    borderWidth: 2,
  },
  stepIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  stepIconBgActive: { backgroundColor: '#039790' },
  stepInfo: { flex: 1 },
  stepTitle: { fontSize: 16, fontWeight: '700', color: '#64748B', marginBottom: 4 },
  stepTitleActive: { color: '#1E293B' },
  stepDesc: { fontSize: 12, color: '#94A3B8', lineHeight: 18 },

  // Message Card Styles
  messageCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  pharmacyAvatar: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  messageTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  messageSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  messageBody: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 16,
  },
  messageActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptBtn: {
    backgroundColor: '#10B981',
    flex: 1.5,
  },
  acceptBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  refuseBtn: {
    backgroundColor: '#F1F5F9',
  },
  refuseBtnText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 13,
  },
  proposeBtn: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  proposeBtnText: {
    color: '#059669',
    fontWeight: '600',
    fontSize: 12,
  },

  billingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  billingTitle: { fontSize: 14, color: '#64748B', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  billingAmount: { fontSize: 26, fontWeight: '900', color: '#1E293B', marginBottom: 4, textAlign: 'center' },
  feeInfoSubscribed: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '700',
    marginBottom: 20,
  },
  feeInfoNonSubscribed: {
    fontSize: 14,
    color: '#F43F5E',
    fontWeight: '700',
    marginBottom: 8,
  },
  savingsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: -8,
    marginBottom: 20,
    gap: 6,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  savingsText: {
    fontSize: 13,
    color: '#039790',
    fontWeight: '800',
  },
  promoSubContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
    gap: 4,
  },
  promoSubText: {
    fontSize: 12,
    color: '#039790',
    fontWeight: '700',
  },
  
  payButton: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  payGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  payText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    width: '90%',
    alignSelf: 'center',
    padding: 24,
    paddingTop: 20,
    marginBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
  paymentList: { gap: 12 },
  paymentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  paymentIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  paymentName: { flex: 1, fontSize: 16, fontWeight: '700', color: '#1E293B' },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
    fontWeight: '600',
  },

  postPaymentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  successHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#10B981',
    marginTop: 12,
    marginBottom: 8,
  },
  successDesc: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
  },
  fulfillmentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  fulfillmentText: {
    marginLeft: 12,
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },

  // Apps Bottom Sheet
  appSheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 20,
  },
  appsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 5,
  },
  appIconContainer: {
    width: '25%', // 4 columns roughly
    alignItems: 'center',
    marginBottom: 24,
  },
  appIconBg: {
    width: 60,
    height: 60,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  appIconText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  appNameText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  cancelButton: {
    marginTop: 10,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  }

});
