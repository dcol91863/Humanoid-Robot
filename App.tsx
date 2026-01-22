
import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  Cpu, 
  Settings, 
  ChevronRight, 
  BrainCircuit, 
  Plus, 
  Info, 
  Activity,
  Layers,
  Search,
  Bot
} from 'lucide-react';
import { SkillStack, Skill, SkillCategory } from './types';
import { generateSkillStack, suggestNewSkill } from './services/geminiService';
import SkillGraph from './components/SkillGraph';

const INITIAL_PROMPT = "Standard General Purpose Humanoid with Dexterous Manipulation";

const App: React.FC = () => {
  const [stack, setStack] = useState<SkillStack | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [userInput, setUserInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleInit = async (prompt?: string) => {
    setLoading(true);
    setError(null);
    try {
      const newStack = await generateSkillStack(prompt || INITIAL_PROMPT);
      setStack(newStack);
      if (newStack.skills.length > 0) setSelectedSkill(newStack.skills[0]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExpand = async () => {
    if (!stack || !userInput) return;
    setLoading(true);
    setError(null);
    try {
      const updatedStack = await suggestNewSkill(stack, userInput);
      setStack(updatedStack);
      setUserInput('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleInit();
  }, []);

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Sidebar - Skill List & Info */}
      <div className="w-96 border-r border-slate-800 bg-slate-900/50 flex flex-col z-20">
        <header className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3 mb-1">
            <div className="bg-cyan-500/10 p-2 rounded-lg">
              <Bot className="w-6 h-6 text-cyan-400" />
            </div>
            <h1 className="text-xl font-bold font-heading tracking-tight">RoboStack <span className="text-cyan-400 text-xs font-mono ml-1 uppercase">v1.2</span></h1>
          </div>
          <p className="text-xs text-slate-500 font-medium">Humanoid Skill Stack Architect</p>
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          {!stack && loading ? (
             <div className="space-y-4">
                {[1,2,3,4,5].map(i => (
                    <div key={i} className="h-12 bg-slate-800/50 animate-pulse rounded-md" />
                ))}
             </div>
          ) : stack ? (
            <>
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5" />
                    Stack Details
                  </h3>
                  <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 font-mono">
                    {stack.skills.length} SKILLS
                  </span>
                </div>
                <div className="bg-slate-950/50 border border-slate-800 rounded-lg p-4 mb-6">
                  <h2 className="text-lg font-bold mb-1 text-slate-200">{stack.robotModel}</h2>
                  <div className="flex gap-2">
                    <span className="text-[10px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded border border-blue-500/20">GAIA-CORE</span>
                    <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/20">LATEST VER</span>
                  </div>
                </div>

                {selectedSkill && (
                  <div className="animate-in fade-in slide-in-from-left-4 duration-500">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Info className="w-3.5 h-3.5" />
                      Active Selection
                    </h3>
                    <div className="bg-slate-800/30 border border-slate-800 rounded-xl p-5 mb-6 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-cyan-400/10 transition-colors" />
                      <div className="flex justify-between items-start mb-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase border ${
                          selectedSkill.category === SkillCategory.LOCOMOTION ? 'border-blue-500/50 text-blue-400' :
                          selectedSkill.category === SkillCategory.COGNITION ? 'border-amber-500/50 text-amber-400' :
                          selectedSkill.category === SkillCategory.MANIPULATION ? 'border-violet-500/50 text-violet-400' :
                          'border-slate-500/50 text-slate-400'
                        }`}>
                          {selectedSkill.category}
                        </span>
                        <div className="flex gap-1">
                          {[...Array(5)].map((_, i) => (
                            <div key={i} className={`w-1.5 h-1.5 rounded-full ${i < Math.floor(selectedSkill.complexity / 2) ? 'bg-cyan-400' : 'bg-slate-700'}`} />
                          ))}
                        </div>
                      </div>
                      <h4 className="text-xl font-bold mb-2 text-white font-heading">{selectedSkill.name}</h4>
                      <p className="text-sm text-slate-400 leading-relaxed mb-4">{selectedSkill.description}</p>
                      
                      {selectedSkill.impact && (
                        <div className="bg-slate-950/50 p-3 rounded-lg border border-slate-700/50 flex items-start gap-3">
                          <Zap className="w-4 h-4 text-amber-400 mt-1 flex-shrink-0" />
                          <p className="text-[11px] text-slate-300 italic">{selectedSkill.impact}</p>
                        </div>
                      )}

                      {selectedSkill.prerequisites.length > 0 && (
                        <div className="mt-4">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2">Prerequisites</p>
                          <div className="flex flex-wrap gap-2">
                            {selectedSkill.prerequisites.map(preId => (
                              <span key={preId} className="text-[10px] bg-slate-950 px-2 py-0.5 rounded border border-slate-700 text-slate-400">
                                {stack.skills.find(s => s.id === preId)?.name || preId}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
                <BrainCircuit className="w-12 h-12 text-slate-700 mb-4" />
                <h3 className="text-lg font-bold mb-2">No Stack Loaded</h3>
                <p className="text-sm text-slate-500 mb-6">Initialize a new humanoid core to begin building the skill stack.</p>
                <button 
                  onClick={() => handleInit()}
                  className="bg-cyan-500 hover:bg-cyan-600 text-slate-950 px-6 py-2.5 rounded-full font-bold transition-all flex items-center gap-2"
                >
                  <Activity className="w-4 h-4" />
                  Initialize Core
                </button>
            </div>
          )}
        </div>

        <footer className="p-6 border-t border-slate-800 bg-slate-950/50">
          <div className="mb-4">
             <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase">AI Architect Agent</span>
                {loading && <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />}
             </div>
             <div className="relative group">
               <textarea 
                 value={userInput}
                 onChange={(e) => setUserInput(e.target.value)}
                 disabled={loading}
                 placeholder="Request skill expansion... e.g. 'Add social intelligence for elderly care'"
                 className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 min-h-[100px] resize-none transition-all"
               />
               <button 
                 onClick={handleExpand}
                 disabled={loading || !userInput}
                 className="absolute bottom-3 right-3 p-2 bg-cyan-500 rounded-lg text-slate-950 disabled:opacity-50 disabled:bg-slate-700 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-cyan-500/20"
               >
                 {loading ? <Activity className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
               </button>
             </div>
          </div>
          {error && <p className="text-[10px] text-red-400 bg-red-400/10 p-2 rounded border border-red-400/20 mb-2">{error}</p>}
        </footer>
      </div>

      {/* Main Content - Visual Graph */}
      <div className="flex-1 relative bg-slate-950">
        {stack ? (
          <SkillGraph 
            stack={stack} 
            onSkillSelect={setSelectedSkill} 
            selectedSkillId={selectedSkill?.id} 
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,_#0f172a_0%,_#020617_100%)]">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500/20 blur-3xl rounded-full scale-150 animate-pulse" />
              <div className="relative bg-slate-900/50 border border-slate-800 p-12 rounded-3xl flex flex-col items-center max-w-lg">
                <div className="bg-cyan-500/10 p-4 rounded-2xl mb-6">
                  <Cpu className="w-12 h-12 text-cyan-400" />
                </div>
                <h2 className="text-3xl font-bold font-heading mb-4 text-center">Neural Architecture Required</h2>
                <p className="text-slate-400 text-center mb-8 leading-relaxed">
                  The skill stack visualization is currently dormant. Provide a specification to the AI architect to generate a functional humanoid hierarchy.
                </p>
                <div className="w-full space-y-3">
                  <button 
                    onClick={() => handleInit("Autonomous Combat and Tactical Movement Robot")}
                    className="w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm font-medium text-slate-300 border border-slate-700 flex items-center justify-between px-6 transition-all"
                  >
                    <span>Tactical Architecture</span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>
                  <button 
                    onClick={() => handleInit("Hospitality and High-Empathy Social Service Humanoid")}
                    className="w-full py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm font-medium text-slate-300 border border-slate-700 flex items-center justify-between px-6 transition-all"
                  >
                    <span>Service Architecture</span>
                    <ChevronRight className="w-4 h-4 opacity-50" />
                  </button>
                  <button 
                    onClick={() => handleInit()}
                    className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl text-sm font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98]"
                  >
                    <Plus className="w-5 h-5" />
                    Standard Core Initialization
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Floating Tooltips or HUD Elements */}
        {stack && (
          <div className="absolute top-6 right-6 flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
             <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-xl p-3 px-5 flex items-center gap-6">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">System Status</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                    <span className="text-sm font-mono font-bold text-emerald-400">OPTIMAL</span>
                  </div>
                </div>
                <div className="h-8 w-px bg-slate-800" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Model Affinity</span>
                  <span className="text-sm font-mono font-bold text-cyan-400">GEMINI-PRO-3</span>
                </div>
             </div>
             <button 
               onClick={() => setStack(null)}
               className="p-3 bg-slate-900/80 backdrop-blur border border-slate-800 rounded-xl text-slate-400 hover:text-white hover:bg-red-500/10 hover:border-red-500/50 transition-all"
               title="Reset Stack"
             >
                <Settings className="w-5 h-5" />
             </button>
          </div>
        )}
      </div>

      {/* Loading Overlay */}
      {loading && !stack && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm">
           <div className="flex flex-col items-center">
              <div className="relative mb-8">
                <div className="w-24 h-24 border-2 border-cyan-500/20 rounded-full animate-[spin_3s_linear_infinite]" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <BrainCircuit className="w-10 h-10 text-cyan-400 animate-pulse" />
                </div>
              </div>
              <h2 className="text-xl font-bold font-heading mb-2">Synthesizing Neural Matrix</h2>
              <p className="text-slate-500 text-sm animate-pulse">Consulting Gemini for Skill Hierarchy...</p>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
