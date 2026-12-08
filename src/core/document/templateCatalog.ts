/// <reference types="vite/client" />
import { CanvasForgeDocument } from './types';
import finTechMobileRaw from '../../../templates/FinTech_Mobile_App.vccanvas?raw';
import saasAnalyticsRaw from '../../../templates/SaaS_Analytics_Pro.vccanvas?raw';
import ecommerceCheckoutRaw from '../../../templates/ECommerce_Checkout_Flow.vccanvas?raw';
import healthcarePortalRaw from '../../../templates/HealthCare_Patient_Portal.vccanvas?raw';
import edtechCourseRaw from '../../../templates/EdTech_Course_Platform.vccanvas?raw';
import travelBookingRaw from '../../../templates/Travel_Booking_App.vccanvas?raw';
import aiWorkspaceRaw from '../../../templates/AI_Workspace_Studio.vccanvas?raw';
import foodDeliveryRaw from '../../../templates/FoodDelivery_App.vccanvas?raw';

export interface TemplateCatalogEntry {
  id: string;
  name: string;
  description: string;
  category: string;
  screenCount: number;
  getDocument: () => CanvasForgeDocument;
}

/**
 * Parse and return a fresh deep-cloned CanvasForgeDocument with updated timestamps.
 */
function cloneTemplateDocument(rawJson: string): CanvasForgeDocument {
  const doc = JSON.parse(rawJson) as CanvasForgeDocument;
  const now = Date.now();
  return {
    ...doc,
    createdAt: now,
    updatedAt: now,
  };
}

export const TEMPLATE_CATALOG: TemplateCatalogEntry[] = [
  {
    id: 'fintech-mobile-app',
    name: 'FinTech Mobile App',
    description:
      '4-screen dark-mode mobile banking & P2P transfer flow with gradient virtual card, masked avatar, smart-animate transitions, and confirmation modal overlay.',
    category: 'Mobile App',
    screenCount: 4,
    getDocument: () => cloneTemplateDocument(finTechMobileRaw),
  },
  {
    id: 'saas-analytics-pro',
    name: 'SaaS Analytics Pro',
    description:
      '3-screen desktop analytics dashboard featuring sidebar navigation, 4 KPI metric cards, vector area/line chart, auto-layout orders table, and slide-in filters drawer.',
    category: 'SaaS Dashboard',
    screenCount: 3,
    getDocument: () => cloneTemplateDocument(saasAnalyticsRaw),
  },
  {
    id: 'ecommerce-checkout-flow',
    name: 'E-Commerce Checkout Flow',
    description:
      '3-screen luxury audio storefront with gradient product showcase, masked edition badge, slide-in cart drawer overlay, and order confirmation.',
    category: 'E-Commerce',
    screenCount: 3,
    getDocument: () => cloneTemplateDocument(ecommerceCheckoutRaw),
  },
  {
    id: 'healthcare-patient-portal',
    name: 'HealthCare Patient Portal',
    description:
      '3-screen desktop patient portal with upcoming appointments, vitals summary, lab results overview, and prescription refill modal overlay.',
    category: 'Healthcare',
    screenCount: 3,
    getDocument: () => cloneTemplateDocument(healthcarePortalRaw),
  },
  {
    id: 'edtech-course-platform',
    name: 'EdTech Course Platform',
    description:
      '3-screen desktop learning platform with gradient hero banner, 3 course cards with progress bars and star ratings, video lesson player with auto-layout syllabus, and module quiz overlay.',
    category: 'EdTech',
    screenCount: 3,
    getDocument: () => cloneTemplateDocument(edtechCourseRaw),
  },
  {
    id: 'travel-booking-app',
    name: 'Travel Booking App',
    description:
      '3-screen mobile travel booking flow with destination discovery cards, flight & hotel itinerary details, and booking confirmation overlay.',
    category: 'Travel',
    screenCount: 3,
    getDocument: () => cloneTemplateDocument(travelBookingRaw),
  },
  {
    id: 'ai-workspace-studio',
    name: 'AI Workspace Studio',
    description:
      '3-screen AI prompt engineering studio with prompt history sidebar, gradient prompt card, vector node execution diagram, model settings drawer overlay, and prompt library grid.',
    category: 'AI Studio',
    screenCount: 3,
    getDocument: () => cloneTemplateDocument(aiWorkspaceRaw),
  },
  {
    id: 'food-delivery-app',
    name: 'Food Delivery App',
    description:
      '3-screen mobile food ordering flow with restaurant discovery feed, menu customization, and live order tracking overlay.',
    category: 'Food & Delivery',
    screenCount: 3,
    getDocument: () => cloneTemplateDocument(foodDeliveryRaw),
  },
];
