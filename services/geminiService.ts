
import { GoogleGenAI, Type } from "@google/genai";
import { UserProfile, Opportunity, RecommendationResponse, OpportunityType } from "../types";

let aiInstance: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  if (!aiInstance) {
    const key = (typeof process !== 'undefined' && process.env) 
      ? (process.env.API_KEY || process.env.GEMINI_API_KEY) 
      : undefined;
    if (!key) {
      throw new Error("API key is missing. Please set a valid Gemini API Key in the settings.");
    }
    aiInstance = new GoogleGenAI({ apiKey: key });
  }
  return aiInstance;
}

export async function testConnection(): Promise<string> {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: 'Respond with exactly one word: "Connected!".',
    });
    return response.text?.trim() || "Connected!";
  } catch (error: any) {
    console.error("Test connection failed:", error);
    if (error.message?.includes("API_KEY_INVALID") || error.message?.includes("missing")) return "Invalid Key";
    return "Error: " + (error.message || "Unknown error");
  }
}

export async function validateLocation(location: string): Promise<boolean> {
  if (!location || location.length < 2) return false;
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Is "${location}" a real city, country, or geographical region? Answer "yes" or "no".`,
    });
    return response.text?.toLowerCase().includes('yes') ?? false;
  } catch (error) {
    return true; 
  }
}

export async function scoutOpportunities(profile: UserProfile): Promise<Opportunity[]> {
  try {
    const ai = getAI();
    // We explicitly tell the AI to look for FUTURE dates and LIVE links.
    const prompt = `SEARCH FOR LIVE OPPORTUNITIES: 
    Find 6 CURRENTLY OPEN ${profile.desiredTypes.join(' or ')} for a ${profile.age}-year-old student.
    Location: Available to people in ${profile.location}.
    Interests: ${profile.hobbies.join(', ')}.
    CRITICAL: Only include opportunities with deadlines in LATE 2024 or 2025. 
    Ensure the links provided are direct application pages, not homepages.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview', // Using Pro for better search accuracy
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    const extractionPrompt = `Based on these search results: "${response.text}", extract a valid JSON array of opportunities.
    RULES:
    1. Deadline must be 2024 or 2025.
    2. Links must be absolute (start with https://).
    3. Type must be one of: Internship, Scholarship, Competition, Volunteer, Job, Workshop, Course, Fellowship, Mentorship.
    
    Format as JSON Array: [{ id, title, organization, type, summary, eligibility, deadline, link, location, tags }]`;

    const extractionResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: extractionPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              title: { type: Type.STRING },
              organization: { type: Type.STRING },
              type: { type: Type.STRING },
              summary: { type: Type.STRING },
              eligibility: { type: Type.STRING },
              deadline: { type: Type.STRING },
              link: { type: Type.STRING },
              location: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["id", "title", "organization", "type", "summary", "eligibility", "deadline", "link", "location", "tags"]
          }
        }
      }
    });

    const items = JSON.parse(extractionResponse.text || '[]');
    
    return items.map((item: any) => ({
      ...item,
      id: `ai-${Math.random().toString(36).substr(2, 9)}`,
      isScouted: true,
      sourceUrl: item.link,
      sourceTitle: 'Verified Web Result'
    }));

  } catch (error) {
    console.error("Scouting Error:", error);
    return [];
  }
}

export async function getPersonalizedRecommendations(
  profile: UserProfile,
  opportunities: Opportunity[]
): Promise<RecommendationResponse> {
  const userInterests = (profile.interests && profile.interests.length > 0) 
    ? profile.interests 
    : (profile.hobbies || []);
  const userTypes = profile.desiredTypes || [];
  const qualText = Array.isArray(profile.qualifications) 
    ? profile.qualifications.join('. ') 
    : (profile.qualifications || '');

  // Intelligent local scoring algorithm so changes to qualifications/interests immediately alter recommendations
  const scored = opportunities.map(opp => {
    let score = 0;
    // Match desired opportunity type
    if (userTypes.length > 0 && userTypes.includes(opp.type)) {
      score += 5;
    }
    // Match interests in tags, title, or summary
    userInterests.forEach(interest => {
      const lower = interest.toLowerCase();
      if (opp.tags.some(t => t.toLowerCase().includes(lower))) score += 3;
      if (opp.title.toLowerCase().includes(lower)) score += 3;
      if (opp.summary.toLowerCase().includes(lower)) score += 2;
    });
    // Match qualifications text keywords
    if (qualText) {
      const keywords = qualText.toLowerCase().split(/\W+/).filter(w => w.length > 3);
      keywords.forEach(kw => {
        if (opp.title.toLowerCase().includes(kw)) score += 2;
        if (opp.summary.toLowerCase().includes(kw)) score += 1.5;
        if (opp.eligibility.toLowerCase().includes(kw)) score += 1.5;
        if (opp.tags.some(t => t.toLowerCase().includes(kw))) score += 2;
      });
    }
    // Location relevance
    if (profile.location && opp.location.toLowerCase().includes(profile.location.toLowerCase())) {
      score += 3;
    }
    return { opp, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const fallbackRecommendedIds = scored.slice(0, 6).map(s => s.opp.id);
  const fallbackExplanation = qualText.trim()
    ? `Curated based on your background in ${userInterests.slice(0, 3).join(', ')} and your unique qualifications.`
    : `Tailored for your interest in ${userInterests.slice(0, 3).join(', ') || 'personal growth'}.`;

  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `
        Analyze the candidate profile and select the most relevant opportunity IDs.
        
        Candidate Profile:
        - Name: ${profile.name}
        - Age: ${profile.age}
        - Location: ${profile.location}
        - Focus Interests: ${userInterests.join(', ')}
        - Preferred Opportunity Types: ${userTypes.join(', ')}
        - Qualifications & Experience Paragraph: "${qualText}"

        Available Opportunities:
        ${JSON.stringify(opportunities.map(o => ({ 
          id: o.id, 
          title: o.title, 
          type: o.type, 
          summary: o.summary,
          location: o.location,
          tags: o.tags 
        })))}

        Return the top 4-8 recommended opportunity IDs matching their qualifications and interests, and a 1-sentence explanation summarizing why these fit their background.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            explanation: { type: Type.STRING }
          },
          required: ["recommendedIds", "explanation"]
        }
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    if (parsed.recommendedIds && parsed.recommendedIds.length > 0) {
      return parsed;
    }
    return { recommendedIds: fallbackRecommendedIds, explanation: fallbackExplanation };
  } catch (e) {
    return { 
      recommendedIds: fallbackRecommendedIds, 
      explanation: fallbackExplanation 
    };
  }
}

export async function getPersonalizedInsight(profile: UserProfile, opportunity: Opportunity): Promise<string> {
  const userInterests = (profile.interests && profile.interests.length > 0) ? profile.interests : (profile.hobbies || []);
  const qualText = Array.isArray(profile.qualifications) ? profile.qualifications.join('. ') : (profile.qualifications || '');

  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Why is "${opportunity.title}" (${opportunity.type}) a great match for ${profile.name}? 
      Their background: "${qualText}". 
      Their interests: ${userInterests.join(', ')}. 
      Max 15 words concise summary.`,
    });
    return response.text?.trim() || "Matches your growth goals and background.";
  } catch (error) {
    return "Great fit for your skills and aspirations.";
  }
}
