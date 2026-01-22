
import { GoogleGenAI, Type } from "@google/genai";
import { SkillStack, SkillCategory } from "../types";

// Fix: Use process.env.API_KEY directly for initialization as per SDK guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SKILL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    version: { type: Type.STRING },
    robotModel: { type: Type.STRING },
    skills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          category: { 
            type: Type.STRING, 
            description: "Must be one of: Locomotion, Manipulation, Perception, Cognition, Interaction, Foundation" 
          },
          description: { type: Type.STRING },
          complexity: { type: Type.NUMBER },
          prerequisites: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "IDs of skills that must be learned first"
          },
          status: { type: Type.STRING, description: "One of: locked, learning, mastered" },
          impact: { type: Type.STRING }
        },
        required: ["id", "name", "category", "description", "complexity", "prerequisites", "status"]
      }
    }
  },
  required: ["version", "robotModel", "skills"]
};

export const generateSkillStack = async (prompt: string): Promise<SkillStack> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `Design a comprehensive skill hierarchy for a humanoid robot. 
    Focus on the following theme or requirement: ${prompt}.
    Include at least 15 interconnected skills ranging from foundational motor control to high-level reasoning.
    Ensure prerequisites make logical sense (e.g., balance before walking).`,
    config: {
      responseMimeType: "application/json",
      responseSchema: SKILL_SCHEMA,
      thinkingConfig: { thinkingBudget: 4000 }
    },
  });

  try {
    // Fix: Access the response.text property directly, do not call it as a function
    const text = response.text;
    return JSON.parse(text || '{}') as SkillStack;
  } catch (error) {
    console.error("Failed to parse AI response", error);
    throw new Error("Failed to construct the skill stack. Please try again.");
  }
};

export const suggestNewSkill = async (currentStack: SkillStack, request: string): Promise<SkillStack> => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Current Stack: ${JSON.stringify(currentStack)}. 
      User request: ${request}. 
      Modify or add new skills to this stack to accommodate the request. Return the FULL updated stack JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: SKILL_SCHEMA,
      },
    });
  
    try {
      // Fix: Access the response.text property directly
      const text = response.text;
      return JSON.parse(text || '{}') as SkillStack;
    } catch (error) {
      console.error("Failed to parse AI expansion", error);
      throw new Error("Failed to expand the skill stack.");
    }
  };
