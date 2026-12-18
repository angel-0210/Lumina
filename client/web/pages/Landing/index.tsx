import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppStore } from '../../../store';
import SeoHead from '../../../components/SeoHead';

export default function MarketingLandingPage() {
  const accessToken = useAppStore((state) => state.accessToken);
  const user = useAppStore((state) => state.user);

  const jsonLdSchema = {
    '@context': 'https://schema.org',
    '@type': 'EducationalApplication',
    'name': 'Lumina',
    'url': 'https://lumina.ai',
    'applicationCategory': 'EducationalApplication',
    'operatingSystem': 'Web, iOS, Android',
    'description': 'AI-powered Socratic learning platform that converts study materials into interactive visual lessons, grounded Q&A, dynamic Concept Crucible assessments, and sub-concept mastery maps.',
    'offers': {
      '@type': 'Offer',
      'price': '0',
      'priceCurrency': 'USD',
    },
  };

  return (
    <View style={styles.container}>
      <SeoHead
        title="AI Socratic Learning & Concept Mastery Platform"
        description="Transform textbooks, notes, and research papers into interactive visual lessons, grounded RAG Q&A, and Socratic Concept Crucible assessments."
        isPrivate={false}
        canonicalUrl="https://lumina.ai"
        ogTitle="Lumina — AI Socratic Learning & Concept Mastery Platform"
        ogDescription="Turn study materials into structured visual slides, grounded Q&A, and Socratic examiner dialogue."
      />

      {/* Structured JSON-LD for Search Engines */}
      {Platform.OS === 'web' && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
        />
      )}

      {/* Navigation Header */}
      <View style={styles.navHeader}>
        <View style={styles.logoRow}>
          <Ionicons name="school" size={28} color="#dfb7ff" />
          <Text style={styles.logoText}>Lumina</Text>
        </View>

        {/* Header Links */}
        <View style={styles.headerLinks}>
          <TouchableOpacity onPress={() => router.push('/signup')}>
            <Text style={styles.headerLinkText}>How it Works</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/signup')}>
            <Text style={styles.headerLinkText}>Features</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/signup')}>
            <Text style={styles.headerLinkText}>Crucible</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.headerActions}>
          {accessToken ? (
            <TouchableOpacity
              style={styles.primaryCtaBtn}
              onPress={() => router.push('/(tabs)')}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryCtaText}>Go to App</Text>
              <Ionicons name="arrow-forward" size={16} color="#131313" />
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity
                style={styles.secondaryNavBtn}
                onPress={() => router.push('/login')}
                activeOpacity={0.7}
              >
                <Text style={styles.secondaryNavText}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryCtaBtn}
                onPress={() => router.push('/signup')}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryCtaText}>Start Learning</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* HERO SECTION */}
        <View style={styles.heroSection}>
          <View style={styles.heroBadge}>
            <Ionicons name="sparkles" size={14} color="#dfb7ff" />
            <Text style={styles.heroBadgeText}>Socratic AI Learning Engine</Text>
          </View>

          <Text style={styles.heroTitle}>
            Turn Raw Study Material into <Text style={styles.heroHighlight}>True Concept Mastery</Text>
          </Text>

          <Text style={styles.heroSubtitle}>
            Lumina transforms your textbooks, lecture notes, and research documents into structured visual lessons, RAG-grounded exploration, and interactive Socratic examiner dialogue.
          </Text>

          <View style={styles.heroCtaGroup}>
            <TouchableOpacity
              style={styles.heroPrimaryBtn}
              onPress={() => router.push(accessToken ? '/(tabs)' : '/signup')}
              activeOpacity={0.85}
            >
              <Text style={styles.heroPrimaryBtnText}>
                {accessToken ? 'Open Lumina Dashboard' : 'Get Started Free'}
              </Text>
              <Ionicons name="sparkles" size={18} color="#131313" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.heroSecondaryBtn}
              onPress={() => router.push('/login')}
              activeOpacity={0.8}
            >
              <Text style={styles.heroSecondaryBtnText}>Sign In to Account</Text>
            </TouchableOpacity>
          </View>

          {/* Product Loop Bar */}
          <View style={styles.loopContainer}>
            <Text style={styles.loopTitle}>THE LUMINA LEARNING LOOP</Text>
            <View style={styles.loopGrid}>
              {[
                { step: '01', name: 'Upload', desc: 'PDF, TXT, or Markdown' },
                { step: '02', name: 'Understand', desc: 'Semantic Vector Ingestion' },
                { step: '03', name: 'Learn', desc: 'Structured Visual Scenes' },
                { step: '04', name: 'Explore', desc: 'Grounded RAG Q&A' },
                { step: '05', name: 'Test', desc: 'Socratic Concept Crucible' },
                { step: '06', name: 'Mastery', desc: 'Sub-concept Level Map' },
              ].map((item, idx) => (
                <View key={idx} style={styles.loopCard}>
                  <Text style={styles.loopStepNum}>{item.step}</Text>
                  <Text style={styles.loopStepName}>{item.name}</Text>
                  <Text style={styles.loopStepDesc}>{item.desc}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* CORE MODULES SECTION */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderBox}>
            <Text style={styles.sectionBadge}>CORE MODULES</Text>
            <Text style={styles.sectionHeading}>Built for Deep Comprehension, Not Rote Memorization</Text>
            <Text style={styles.sectionSub}>
              Unlike static summary tools, Lumina generates active learning workflows tailored directly to your uploaded content.
            </Text>
          </View>

          <View style={styles.featuresGrid}>
            {/* Feature 1: Study Material Ingestion */}
            <View style={styles.featureCard}>
              <View style={styles.featureIconBox}>
                <Ionicons name="document-text" size={24} color="#dfb7ff" />
              </View>
              <Text style={styles.featureTitle}>Multi-Format Material Ingestion</Text>
              <Text style={styles.featureDesc}>
                Upload textbooks, lecture slides, papers, or course guides up to 50MB. Lumina breaks down complex documents into semantic vector chunks for instant retrieval.
              </Text>
            </View>

            {/* Feature 2: Structured Lessons */}
            <View style={styles.featureCard}>
              <View style={styles.featureIconBox}>
                <Ionicons name="school" size={24} color="#408175" />
              </View>
              <Text style={styles.featureTitle}>Interactive Visual Lessons</Text>
              <Text style={styles.featureDesc}>
                Generate 5–7 scene tutorial modules featuring concept definitions, process breakdowns, code blocks, and visual hints designed for quick retention.
              </Text>
            </View>

            {/* Feature 3: Grounded Explore */}
            <View style={styles.featureCard}>
              <View style={styles.featureIconBox}>
                <Ionicons name="chatbubbles" size={24} color="#dfb7ff" />
              </View>
              <Text style={styles.featureTitle}>Grounded RAG Exploration</Text>
              <Text style={styles.featureDesc}>
                Ask deep technical questions about your materials. Lumina provides precise, source-grounded answers backed by exact page and chunk citations.
              </Text>
            </View>

            {/* Feature 4: Socratic Crucible */}
            <View style={styles.featureCard}>
              <View style={styles.featureIconBox}>
                <Ionicons name="flame" size={24} color="#FFBF00" />
              </View>
              <Text style={styles.featureTitle}>Concept Crucible Examination</Text>
              <Text style={styles.featureDesc}>
                Step into a dynamic Socratic dialogue where an AI examiner probes your reasoning with follow-up questions instead of revealing raw answer keys.
              </Text>
            </View>

            {/* Feature 5: Understanding Map */}
            <View style={styles.featureCard}>
              <View style={styles.featureIconBox}>
                <Ionicons name="git-network" size={24} color="#dfb7ff" />
              </View>
              <Text style={styles.featureTitle}>Sub-Concept Mastery Maps</Text>
              <Text style={styles.featureDesc}>
                Visualize your subject progress down to sub-concept dependencies. Identify weak prerequisite nodes before taking exams or practical assessments.
              </Text>
            </View>

            {/* Feature 6: Production Security */}
            <View style={styles.featureCard}>
              <View style={styles.featureIconBox}>
                <Ionicons name="shield-checkmark" size={24} color="#408175" />
              </View>
              <Text style={styles.featureTitle}>Isolated Session Storage</Text>
              <Text style={styles.featureDesc}>
                Your course data, uploaded documents, and assessment history remain completely private to your authenticated account session.
              </Text>
            </View>
          </View>
        </View>

        {/* DETAILED WORKFLOW SHOWCASE */}
        <View style={styles.showcaseSection}>
          <View style={styles.showcaseRow}>
            <View style={styles.showcaseTextCol}>
              <View style={styles.showcaseTag}>
                <Ionicons name="flame-outline" size={14} color="#FFBF00" />
                <Text style={styles.showcaseTagText}>THE SOCRATIC METHOD</Text>
              </View>
              <Text style={styles.showcaseTitle}>Test your true grasp in the Concept Crucible</Text>
              <Text style={styles.showcaseDesc}>
                True understanding requires active recall and defense of ideas. The Crucible challenges you to articulate concepts in your own words, evaluating depth, accuracy, and prerequisite mastery.
              </Text>
              <TouchableOpacity
                style={styles.showcaseCta}
                onPress={() => router.push('/signup')}
              >
                <Text style={styles.showcaseCtaText}>Try Socratic Assessment</Text>
                <Ionicons name="arrow-forward" size={16} color="#dfb7ff" />
              </TouchableOpacity>
            </View>

            <View style={styles.showcaseCardCol}>
              <View style={styles.mockCrucibleBox}>
                <View style={styles.mockHeader}>
                  <View style={styles.mockDotRed} />
                  <View style={styles.mockDotYellow} />
                  <View style={styles.mockDotGreen} />
                  <Text style={styles.mockTitle}>Concept Crucible Examiner</Text>
                </View>
                <View style={styles.mockBody}>
                  <View style={styles.mockMessageExaminer}>
                    <Text style={styles.mockRole}>EXAMINER</Text>
                    <Text style={styles.mockMsgText}>
                      "How does vector embedding handle semantic similarity when two texts use completely different vocabularies?"
                    </Text>
                  </View>
                  <View style={styles.mockMessageStudent}>
                    <Text style={styles.mockRoleStudent}>STUDENT RESPONSE</Text>
                    <Text style={styles.mockMsgTextStudent}>
                      "Embeddings map tokens into high-dimensional vector spaces where conceptual distance is measured by cosine proximity rather than literal word matching."
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* BOTTOM FINAL CTA */}
        <View style={styles.finalCtaSection}>
          <View style={styles.finalCtaBox}>
            <Text style={styles.finalCtaTitle}>Ready to Master Your Study Materials?</Text>
            <Text style={styles.finalCtaDesc}>
              Upload your documents and start your personalized Socratic learning journey in seconds.
            </Text>
            <TouchableOpacity
              style={styles.heroPrimaryBtn}
              onPress={() => router.push(accessToken ? '/(tabs)' : '/signup')}
              activeOpacity={0.85}
            >
              <Text style={styles.heroPrimaryBtnText}>
                {accessToken ? 'Go to Application' : 'Create Free Account'}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#131313" />
            </TouchableOpacity>
          </View>
        </View>

        {/* FOOTER */}
        <View style={styles.footer}>
          <View style={styles.footerTop}>
            <View style={styles.logoRow}>
              <Ionicons name="school" size={20} color="#dfb7ff" />
              <Text style={styles.footerLogoText}>Lumina</Text>
            </View>
            <Text style={styles.footerTagline}>AI-Powered Socratic Learning & Concept Mastery</Text>
          </View>
          <View style={styles.footerBottom}>
            <Text style={styles.footerCopy}>© {new Date().getFullYear()} Lumina Platform. All rights reserved.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117',
  },
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    height: 72,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 248, 255, 0.08)',
    backgroundColor: 'rgba(13, 17, 23, 0.95)',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#f0f2f8',
    letterSpacing: -0.5,
  },
  headerLinks: {
    flexDirection: 'row',
    gap: 28,
    ...Platform.select({
      web: { display: 'flex' },
      default: { display: 'none' },
    }),
  },
  headerLinkText: {
    fontSize: 14,
    color: '#a0a5c0',
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  secondaryNavBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  secondaryNavText: {
    fontSize: 14,
    color: '#f0f2f8',
    fontWeight: '600',
  },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#dfb7ff',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  primaryCtaText: {
    color: '#131313',
    fontSize: 14,
    fontWeight: '700',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 48,
    maxWidth: 1100,
    alignSelf: 'center',
    width: '100%',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(153, 27, 247, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(153, 27, 247, 0.3)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginBottom: 24,
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#dfb7ff',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: Platform.OS === 'web' ? 48 : 32,
    fontWeight: '800',
    color: '#f0f2f8',
    textAlign: 'center',
    lineHeight: Platform.OS === 'web' ? 58 : 42,
    letterSpacing: -1,
    maxWidth: 820,
    marginBottom: 20,
  },
  heroHighlight: {
    color: '#dfb7ff',
  },
  heroSubtitle: {
    fontSize: Platform.OS === 'web' ? 18 : 15,
    color: '#a0a5c0',
    textAlign: 'center',
    lineHeight: 28,
    maxWidth: 720,
    marginBottom: 36,
  },
  heroCtaGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 56,
  },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#dfb7ff',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  heroPrimaryBtnText: {
    color: '#131313',
    fontSize: 16,
    fontWeight: '700',
  },
  heroSecondaryBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(154, 140, 160, 0.15)',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  heroSecondaryBtnText: {
    color: '#f0f2f8',
    fontSize: 15,
    fontWeight: '600',
  },
  loopContainer: {
    width: '100%',
    backgroundColor: '#131620',
    borderWidth: 1,
    borderColor: 'rgba(154, 140, 160, 0.12)',
    borderRadius: 20,
    padding: 24,
    marginTop: 12,
  },
  loopTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6e748a',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginBottom: 20,
  },
  loopGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  loopCard: {
    flex: 1,
    minWidth: 140,
    backgroundColor: 'rgba(20, 24, 33, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(154, 140, 160, 0.08)',
    borderRadius: 12,
    padding: 14,
  },
  loopStepNum: {
    fontSize: 10,
    fontWeight: '800',
    color: '#dfb7ff',
    marginBottom: 4,
  },
  loopStepName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f0f2f8',
    marginBottom: 2,
  },
  loopStepDesc: {
    fontSize: 11,
    color: '#6e748a',
  },
  sectionContainer: {
    paddingHorizontal: 24,
    paddingVertical: 64,
    maxWidth: 1100,
    alignSelf: 'center',
    width: '100%',
  },
  sectionHeaderBox: {
    alignItems: 'center',
    marginBottom: 48,
  },
  sectionBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#408175',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: Platform.OS === 'web' ? 32 : 24,
    fontWeight: '700',
    color: '#f0f2f8',
    textAlign: 'center',
    marginBottom: 12,
  },
  sectionSub: {
    fontSize: 15,
    color: '#a0a5c0',
    textAlign: 'center',
    maxWidth: 640,
    lineHeight: 22,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
  },
  featureCard: {
    flex: 1,
    minWidth: Platform.OS === 'web' ? 320 : '100%',
    backgroundColor: '#131620',
    borderWidth: 1,
    borderColor: 'rgba(154, 140, 160, 0.1)',
    borderRadius: 16,
    padding: 24,
  },
  featureIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(154, 140, 160, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#f0f2f8',
    marginBottom: 8,
  },
  featureDesc: {
    fontSize: 13,
    color: '#a0a5c0',
    lineHeight: 20,
  },
  showcaseSection: {
    paddingHorizontal: 24,
    paddingVertical: 48,
    maxWidth: 1100,
    alignSelf: 'center',
    width: '100%',
  },
  showcaseRow: {
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    alignItems: 'center',
    gap: 36,
    backgroundColor: '#131620',
    borderWidth: 1,
    borderColor: 'rgba(154, 140, 160, 0.12)',
    borderRadius: 24,
    padding: Platform.OS === 'web' ? 40 : 24,
  },
  showcaseTextCol: {
    flex: 1,
  },
  showcaseTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  showcaseTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFBF00',
    letterSpacing: 1.0,
  },
  showcaseTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#f0f2f8',
    marginBottom: 12,
    lineHeight: 34,
  },
  showcaseDesc: {
    fontSize: 14,
    color: '#a0a5c0',
    lineHeight: 22,
    marginBottom: 24,
  },
  showcaseCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  showcaseCtaText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#dfb7ff',
  },
  showcaseCardCol: {
    flex: 1,
    width: '100%',
  },
  mockCrucibleBox: {
    backgroundColor: '#07090e',
    borderWidth: 1,
    borderColor: 'rgba(154, 140, 160, 0.15)',
    borderRadius: 16,
    overflow: 'hidden',
  },
  mockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(154, 140, 160, 0.08)',
    gap: 6,
  },
  mockDotRed: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ff5f56' },
  mockDotYellow: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ffbd2e' },
  mockDotGreen: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#27c93f' },
  mockTitle: { fontSize: 11, color: '#6e748a', marginLeft: 8, fontWeight: '600' },
  mockBody: { padding: 16, gap: 14 },
  mockMessageExaminer: {
    backgroundColor: 'rgba(255, 191, 0, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 191, 0, 0.15)',
    borderRadius: 12,
    padding: 12,
  },
  mockRole: { fontSize: 9, fontWeight: '800', color: '#FFBF00', marginBottom: 4 },
  mockMsgText: { fontSize: 13, color: '#f0f2f8', lineHeight: 18 },
  mockMessageStudent: {
    backgroundColor: 'rgba(153, 27, 247, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(153, 27, 247, 0.15)',
    borderRadius: 12,
    padding: 12,
  },
  mockRoleStudent: { fontSize: 9, fontWeight: '800', color: '#dfb7ff', marginBottom: 4 },
  mockMsgTextStudent: { fontSize: 12, color: '#a0a5c0', lineHeight: 18 },

  finalCtaSection: {
    paddingHorizontal: 24,
    paddingVertical: 48,
    maxWidth: 1100,
    alignSelf: 'center',
    width: '100%',
  },
  finalCtaBox: {
    backgroundColor: 'linear-gradient(135deg, rgba(153, 27, 247, 0.15) 0%, rgba(13, 17, 23, 0.8) 100%)' as any,
    borderWidth: 1,
    borderColor: 'rgba(153, 27, 247, 0.3)',
    borderRadius: 24,
    padding: Platform.OS === 'web' ? 48 : 28,
    alignItems: 'center',
  },
  finalCtaTitle: {
    fontSize: Platform.OS === 'web' ? 32 : 22,
    fontWeight: '800',
    color: '#f0f2f8',
    textAlign: 'center',
    marginBottom: 12,
  },
  finalCtaDesc: {
    fontSize: 15,
    color: '#a0a5c0',
    textAlign: 'center',
    marginBottom: 28,
    maxWidth: 540,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(245, 248, 255, 0.08)',
    paddingHorizontal: 32,
    paddingTop: 32,
    paddingBottom: 24,
    maxWidth: 1100,
    alignSelf: 'center',
    width: '100%',
  },
  footerTop: {
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    justifyContent: 'space-between',
    alignItems: Platform.OS === 'web' ? 'center' : 'flex-start',
    gap: 12,
    marginBottom: 24,
  },
  footerLogoText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#f0f2f8',
  },
  footerTagline: {
    fontSize: 13,
    color: '#6e748a',
  },
  footerBottom: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(245, 248, 255, 0.04)',
    paddingTop: 16,
  },
  footerCopy: {
    fontSize: 12,
    color: '#6e748a',
    textAlign: 'center',
  },
});
