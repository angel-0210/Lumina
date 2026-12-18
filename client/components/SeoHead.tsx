import React, { useEffect } from 'react';
import { Platform } from 'react-native';

export interface SeoHeadProps {
  title: string;
  description: string;
  isPrivate?: boolean;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

export default function SeoHead({
  title,
  description,
  isPrivate = true,
  canonicalUrl = 'https://lumina.ai',
  ogTitle,
  ogDescription,
  ogImage = 'https://lumina.ai/og-image.png',
}: SeoHeadProps) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;

    // 1. Title
    const fullTitle = `${title} | Lumina — AI Study & Assessment`;
    document.title = fullTitle;

    // Helper to set meta tag
    const setMetaTag = (selector: string, attrName: string, attrVal: string, content: string) => {
      let element = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attrName, attrVal);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // 2. Meta description
    setMetaTag('meta[name="description"]', 'name', 'description', description);

    // 3. Robots directive
    const robotsContent = isPrivate ? 'noindex, nofollow' : 'index, follow';
    setMetaTag('meta[name="robots"]', 'name', 'robots', robotsContent);

    // 4. Open Graph
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', ogTitle || fullTitle);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', ogDescription || description);
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', ogImage);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', 'website');
    setMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', 'Lumina');

    // 5. Twitter Card
    setMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', ogTitle || fullTitle);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', ogDescription || description);
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);

    // 6. Canonical URL
    let linkCanonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.setAttribute('rel', 'canonical');
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.setAttribute('href', canonicalUrl);

  }, [title, description, isPrivate, canonicalUrl, ogTitle, ogDescription, ogImage]);

  return null;
}
