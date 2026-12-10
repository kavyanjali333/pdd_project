import axios from 'axios';
import env from '../config/env.js';
import Country from '../models/Country.js';
import VisaType from '../models/VisaType.js';
import Requirement from '../models/Requirement.js';

const CHATBOT_DISCLAIMER =
  'Note: Visa rules, fees, and timelines change frequently. Please verify all details on the official government or embassy website before applying.';

async function buildKnowledgeContext(message, countrySlugHint = '') {
  const countries = await Country.find({ isActive: true }).lean();
  const lowerMsg = message.toLowerCase();

  let matchedCountry = null;
  if (countrySlugHint) {
    matchedCountry = countries.find((c) => c.slug === countrySlugHint.toLowerCase());
  }
  if (!matchedCountry) {
    matchedCountry = countries.find(
      (c) =>
        lowerMsg.includes(c.name.toLowerCase()) ||
        lowerMsg.includes(c.slug.toLowerCase()) ||
        (c.slug === 'usa' && /\bus\b|america|united states/.test(lowerMsg)) ||
        (c.slug === 'uk' && /\buk\b|britain|england|london/.test(lowerMsg)) ||
        (c.slug === 'uae' && /\buae\b|dubai|abu dhabi/.test(lowerMsg))
    );
  }

  if (!matchedCountry) {
    return { matchedCountry: null, visas: [], requirements: [], allCountries: countries };
  }

  const visas = await VisaType.find({ country: matchedCountry._id, isActive: true }).lean();
  const categoryMatch = ['tourist', 'student', 'business', 'work'].find((cat) =>
    lowerMsg.includes(cat)
  );

  let requirements = [];
  if (categoryMatch) {
    const targetVisa = visas.find((v) => v.category.toLowerCase() === categoryMatch);
    if (targetVisa) {
      requirements = await Requirement.find({ visaType: targetVisa._id }).lean();
    }
  } else if (visas.length > 0) {
    requirements = await Requirement.find({ visaType: visas[0]._id }).lean();
  }

  return { matchedCountry, visas, requirements, allCountries: countries };
}

function buildDemoReply(userMessage, ctx) {
  const lower = userMessage.toLowerCase();
  const sources = [];

  if (ctx.matchedCountry) {
    const c = ctx.matchedCountry;
    sources.push({ label: `${c.name} Official Visa Portal`, url: c.officialPortalUrl });

    const categoryMatch = ['tourist', 'student', 'business', 'work'].find((cat) =>
      lower.includes(cat)
    );
    const selectedVisa = categoryMatch
      ? ctx.visas.find((v) => v.category.toLowerCase() === categoryMatch)
      : null;

    if (selectedVisa) {
      const reqList = ctx.requirements
        .map((r) => `• ${r.title}${r.isMandatory ? ' (Mandatory)' : ' (Optional)'}`)
        .join('\n');
      return {
        reply:
          `Here is our structured guidance for the **${c.name} — ${selectedVisa.title}** (${selectedVisa.visaCode || selectedVisa.category}):\n\n` +
          `• **Estimated Government Fee:** $${selectedVisa.estimatedGovernmentFeeUsd} USD (estimate)\n` +
          `• **Estimated Processing Time:** ${selectedVisa.estimatedProcessingDaysMin}-${selectedVisa.estimatedProcessingDaysMax} business days\n` +
          `• **Typical Validity / Stay:** ${selectedVisa.validityPeriod} | ${selectedVisa.maxStayDuration}\n\n` +
          `**Common Document Checklist:**\n${reqList || '• Valid passport, biometric photo, bank statement, and purpose proof.'}\n\n` +
          `${CHATBOT_DISCLAIMER}`,
        sources,
        mode: 'demo_kb',
      };
    }

    const visaSummary = ctx.visas
      .map(
        (v) =>
          `• **${v.category} (${v.title}):** ~$${v.estimatedGovernmentFeeUsd} govt fee est., ${v.estimatedProcessingDaysMin}-${v.estimatedProcessingDaysMax} business days`
      )
      .join('\n');

    return {
      reply:
        `**${c.name} Visa Overview** (${c.region}):\n${c.description}\n\n` +
        `**Available Visa Categories:**\n${visaSummary}\n\n` +
        `Ask me about a specific category (e.g., "${c.name} Student visa documents") or click **Apply Now** on the ${c.name} details page.\n\n` +
        `${CHATBOT_DISCLAIMER}`,
      sources,
      mode: 'demo_kb',
    };
  }

  if (/document|ocr|passport|photo|bank/.test(lower)) {
    return {
      reply:
        `For most visa categories, you will need:\n` +
        `1. **Valid Passport** (typically 6+ months validity beyond return date)\n` +
        `2. **Recent Biometric Photo** (plain light background, crisp focus)\n` +
        `3. **Bank Statements** (3-6 months showing steady funds)\n` +
        `4. **Category Proof** (flight/hotel itinerary for Tourist, University Offer for Student, Invitation Letter for Business, or Employment Contract for Work)\n\n` +
        `You can upload files in the **AI Document Verification** section to check image readability and visible fields before submitting.\n\n${CHATBOT_DISCLAIMER}`,
      sources: [],
      mode: 'demo_kb',
    };
  }

  if (/track|status|timeline|step|how it works/.test(lower)) {
    return {
      reply:
        `**How Hassle-Free Visa Assistance Works:**\n` +
        `1. **Check Eligibility & Compare Countries** to review estimated fees, timelines, and checklists.\n` +
        `2. **Create & Save Draft Application** with your passport and travel dates.\n` +
        `3. **Run AI Document Pre-Check (OCR)** to catch blurry scans, near-expiry passports, or missing pages.\n` +
        `4. **Submit & Pay** (government fee estimates shown separately from platform service fee).\n` +
        `5. **Track Live Status:** Draft → Submitted → Under Verification → Documents Required → Processing → Completed.\n\n${CHATBOT_DISCLAIMER}`,
      sources: [],
      mode: 'demo_kb',
    };
  }

  const countryNames = ctx.allCountries.slice(0, 8).map((c) => c.name).join(', ');
  return {
    reply:
      `Hello! I am the **Hassle-Free Visa AI Assistant** (Demo Knowledge Base Mode).\n\n` +
      `I can help you with country-specific visa categories, estimated fees, processing times, and document checklists for destinations including **${countryNames}**, and more.\n\n` +
      `Try asking:\n` +
      `• "What documents do I need for a Germany Student visa?"\n` +
      `• "Compare UK and Canada Tourist visa timelines"\n` +
      `• "How does passport OCR verification work?"\n\n${CHATBOT_DISCLAIMER}`,
    sources: [],
    mode: 'demo_kb',
  };
}

export async function generateChatbotReply({ message, countryContext = '' }) {
  const ctx = await buildKnowledgeContext(message, countryContext);
  const sources = ctx.matchedCountry
    ? [{ label: `${ctx.matchedCountry.name} Official Portal`, url: ctx.matchedCountry.officialPortalUrl }]
    : [];

  const systemPrompt = [
    'You are the Hassle-Free Visa Assistance AI guide.',
    'Provide clear, helpful, structured visa guidance based ONLY on general knowledge and the provided structured database context.',
    'NEVER invent official visa rules or guarantee visa approval.',
    'Always advise users to confirm exact fees, forms, and rules on official government immigration websites.',
    ctx.matchedCountry
      ? `Database Context for ${ctx.matchedCountry.name}: ${JSON.stringify({
          name: ctx.matchedCountry.name,
          officialPortalUrl: ctx.matchedCountry.officialPortalUrl,
          visas: ctx.visas.map((v) => ({
            category: v.category,
            title: v.title,
            estimatedGovernmentFeeUsd: v.estimatedGovernmentFeeUsd,
            estimatedProcessingDays: `${v.estimatedProcessingDaysMin}-${v.estimatedProcessingDaysMax}`,
            validityPeriod: v.validityPeriod,
          })),
          requirements: ctx.requirements.map((r) => `${r.title} (${r.isMandatory ? 'Mandatory' : 'Optional'})`),
        })}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  if (env.ai.provider === 'gemini' && env.ai.geminiApiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.ai.geminiModel}:generateContent?key=${env.ai.geminiApiKey}`;
      const resp = await axios.post(
        url,
        {
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: message }] }],
        },
        { timeout: 15000 }
      );
      const text = resp.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        return { reply: `${text}\n\n${CHATBOT_DISCLAIMER}`, sources, mode: 'gemini' };
      }
    } catch (err) {
      console.warn(`[Chatbot] Gemini API fallback triggered: ${err.message}`);
    }
  }

  if (env.ai.provider === 'openai' && env.ai.openaiApiKey) {
    try {
      const resp = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: env.ai.openaiModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: message },
          ],
          temperature: 0.4,
        },
        {
          headers: { Authorization: `Bearer ${env.ai.openaiApiKey}` },
          timeout: 15000,
        }
      );
      const text = resp.data?.choices?.[0]?.message?.content;
      if (text) {
        return { reply: `${text}\n\n${CHATBOT_DISCLAIMER}`, sources, mode: 'openai' };
      }
    } catch (err) {
      console.warn(`[Chatbot] OpenAI API fallback triggered: ${err.message}`);
    }
  }

  return buildDemoReply(message, ctx);
}
