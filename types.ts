
// Fix: Import d3 types to provide access to SimulationNodeDatum and SimulationLinkDatum
import type * as d3 from 'd3';

export enum SkillCategory {
  LOCOMOTION = 'Locomotion',
  MANIPULATION = 'Manipulation',
  PERCEPTION = 'Perception',
  COGNITION = 'Cognition',
  INTERACTION = 'Interaction',
  FOUNDATION = 'Foundation'
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  description: string;
  complexity: number; // 1-10
  prerequisites: string[];
  status: 'locked' | 'learning' | 'mastered';
  impact?: string;
}

export interface SkillStack {
  version: string;
  robotModel: string;
  skills: Skill[];
}

export interface D3Node extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  category: SkillCategory;
  status: string;
}

export interface D3Link extends d3.SimulationLinkDatum<D3Node> {
  source: string | D3Node;
  target: string | D3Node;
}
