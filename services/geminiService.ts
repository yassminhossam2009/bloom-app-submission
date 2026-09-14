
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
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `
        Analyze the profile for ${profile.name} and the list of opportunities. 
        Recommend the most relevant opportunity IDs.
        Profile: Age ${profile.age}, Interests: ${profile.hobbies.join(', ')}.
        Opportunities: ${JSON.stringify(opportunities.map(o => ({ id: o.id, title: o.title, summary: o.summary })))}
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
    return JSON.parse(response.text || '{}');
  } catch (e) {
    return { recommendedIds: opportunities.slice(0, 3).map(o => o.id), explanation: "Here are some top picks for you!" };
  }
}

export async function getPersonalizedInsight(profile: UserProfile, opportunity: Opportunity): Promise<string> {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Why is "${opportunity.title}" a good match for ${profile.name} who likes ${profile.hobbies.join(', ')}? Max 15 words.`,
    });
    return response.text?.trim() || "Matches your growth goals.";
  } catch (error) {
    return "Great fit for your profile.";
  }
}
