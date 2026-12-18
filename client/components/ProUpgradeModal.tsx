import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store';
import { subscriptionApi, apiErrorMessage } from '../services/api';

interface ProUpgradeModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function ProUpgradeModal({ visible, onClose }: ProUpgradeModalProps) {
  const handleClose = () => {
    onClose();
  };

  const features = [
    { title: 'VEO AI Video Generation', desc: 'Create animated visual scenes for your study units.' },
    { title: 'AI Imagen Illustrations', desc: 'Generate high-res conceptual diagrams and artwork.' },
    { title: '100MB Upload Limits', desc: 'Process massive textbooks, lecture notes, and research papers.' },
    { title: 'High-Priority RAG Indexing', desc: 'Faster chunking, vector embedding, and real-time response.' },
    { title: 'Advanced Crucible Analytics', desc: 'Detailed mastery tracking and examiner insights.' },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.badgeRow}>
              <Ionicons name="sparkles" size={18} color="#dfb7ff" />
              <Text style={styles.badgeText}>COMING SOON</Text>
            </View>
            <TouchableOpacity onPress={handleClose} activeOpacity={0.7} accessibilityLabel="Close modal">
              <Ionicons name="close-circle-outline" size={24} color="#6e748a" />
            </TouchableOpacity>
          </View>

          <View style={styles.contentBox}>
            <View style={styles.comingSoonHeader}>
              <Ionicons name="rocket-outline" size={32} color="#dfb7ff" />
              <View style={{ flex: 1 }}>
                <Text style={styles.headline}>Lumina Pro Features</Text>
                <Text style={styles.subheadline}>
                  Pro subscriptions are coming soon. We are actively expanding tier capabilities and media features.
                </Text>
              </View>
            </View>

            {/* Feature List */}
            <View style={styles.featureList}>
              {features.map((item, i) => (
                <View key={i} style={styles.featureRow}>
                  <Ionicons name="time-outline" size={18} color="#dfb7ff" />
                  <View style={styles.featureTexts}>
                    <Text style={styles.featureTitle}>{item.title}</Text>
                    <Text style={styles.featureDesc}>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Simple Close Button */}
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleClose}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>Got it, Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#161616',
    borderWidth: 1,
    borderColor: 'rgba(223, 183, 255, 0.25)',
    borderRadius: 24,
    padding: 24,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(153, 27, 247, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(153, 27, 247, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#dfb7ff',
    letterSpacing: 1.0,
  },
  contentBox: {
    gap: 16,
  },
  comingSoonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  headline: {
    fontSize: 20,
    fontWeight: '700',
    color: '#f0f2f8',
    letterSpacing: -0.3,
  },
  subheadline: {
    fontSize: 13,
    color: '#6e748a',
    lineHeight: 18,
    marginTop: -8,
  },
  featureList: {
    gap: 12,
    marginVertical: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  featureTexts: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e2e2e2',
  },
  featureDesc: {
    fontSize: 11,
    color: '#6e748a',
    marginTop: 2,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 180, 171, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 180, 171, 0.2)',
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    color: '#ffb4ab',
    fontSize: 13,
    flex: 1,
  },
  primaryBtn: {
    flexDirection: 'row',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#dfb7ff',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#131313',
    fontSize: 14,
    fontWeight: '700',
  },
  statusBox: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 12,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#e2e2e2',
  },
  statusSubtitle: {
    fontSize: 13,
    color: '#6e748a',
    textAlign: 'center',
    lineHeight: 18,
  },
});
