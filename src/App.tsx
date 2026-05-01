import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, FileText, Settings, Activity, FolderGit2 } from 'lucide-react';
import { Editor } from './components/Editor';
import { AIAssistant } from './components/AIAssistant';

import { AIProvider } from './contexts/AIContext';

export default function App() {
  const [activeDoc, setActiveDoc] = useState('doc_001');

  return (
    <AIProvider>
      <div className="flex flex-col h-screen bg-[#050505] text-zinc-100 selection:bg-white/20 font-sans overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.03),_transparent_50%)] pointer-events-none" />

        {/* Header - Fixed Height */}
        <header className="flex-none flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#050505]/80 backdrop-blur-3xl z-50">
            <div className="flex items-center space-x-4">
            <div className="h-6 w-6 rounded-sm bg-white flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                <div className="h-2 w-2 rounded-full bg-black" />
            </div>
            <h1 className="text-xs font-bold tracking-[0.2em] text-white uppercase flex items-center">
                Null  
                <span className="ml-3 px-2 py-0.5 rounded text-[9px] bg-white/10 text-zinc-400 font-mono tracking-widest border border-white/5">ARCHITECT</span>
            </h1>
            </div>
            
            <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2 border border-white/5 rounded-full px-3 py-1 bg-white/[0.02]">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                    <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mt-px">System Opt</span>
                </div>
            </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 min-h-0 flex relative z-10 w-full overflow-hidden">
              <div className="flex flex-1 w-full overflow-hidden">
                  
                  {/* Left Sidebar - Documents */}
                  <div className="w-64 flex-none border-r border-white/5 bg-[#030303] hidden lg:flex flex-col relative z-20">
                      <div className="p-5 border-b border-white/5">
                          <h3 className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 flex items-center">
                              <FolderGit2 className="w-3.5 h-3.5 mr-2" /> Local Directory
                          </h3>
                      </div>
                      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1">
                          {['doc_001_core', 'doc_002_draft', 'doc_003_ideas', 'system_log'].map((docId) => (
                              <button
                                key={docId}
                                onClick={() => setActiveDoc(docId)}
                                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-mono tracking-wide transition-all flex items-center group relative overflow-hidden
                                  ${activeDoc === docId 
                                      ? 'bg-white/10 text-white shadow-inner' 
                                      : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'
                                  }
                                `}
                              >
                                  {activeDoc === docId && (
                                    <motion.div layoutId="active-doc-indicator" className="absolute left-0 top-0 bottom-0 w-0.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                                  )}
                                  <FileText className={`w-3.5 h-3.5 mr-3 shrink-0 transition-colors ${activeDoc === docId ? 'text-white' : 'text-zinc-600 group-hover:text-zinc-400'}`} />
                                  <span className="truncate">{docId}.md</span>
                              </button>
                          ))}
                      </div>
                      <div className="p-4 border-t border-white/5 mt-auto bg-[#050505]">
                           <div className="flex items-center text-[10px] font-mono text-emerald-500/80 space-x-2">
                               <Activity className="w-3 h-3 animate-pulse" />
                               <span className="tracking-widest">SYNC OK / 24ms</span>
                           </div>
                      </div>
                  </div>

                  {/* Editor Middle Area */}
                  <div className="flex-1 flex flex-col min-w-0 bg-black relative">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.01)_0%,_transparent_100%)] pointer-events-none" />
                      <div className="flex-none p-6 pb-4">
                          <div className="flex justify-between items-center bg-[#050505] border border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.5)] rounded-2xl px-5 py-3 relative z-10 hidden sm:flex">
                              <div className="flex items-center space-x-4">
                                  <div className="h-8 w-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center">
                                      <FileText className="w-4 h-4 text-zinc-400" />
                                  </div>
                                  <div>
                                      <h2 className="text-sm font-bold tracking-widest text-white uppercase">{activeDoc}.md</h2>
                                      <p className="text-[9px] text-zinc-500 font-mono tracking-widest mt-0.5 uppercase">Network Synced Environment</p>
                                  </div>
                              </div>
                              <div className="flex space-x-2">
                                  <button className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-white/10 text-zinc-500 hover:text-white transition-all border border-transparent hover:border-white/10">
                                      <Settings className="w-4 h-4" />
                                  </button>
                              </div>
                          </div>
                      </div>
                      <div className="flex-1 overflow-hidden px-6 pb-6 relative z-10 w-full max-w-4xl mx-auto">
                            {/* Editor uses key=activeDoc so it unmounts and remounts when changing docs */}
                            <Editor key={activeDoc} documentId={activeDoc} />
                      </div>
                  </div>

                  {/* Right Sidebar - AI Assistant */}
                  <div className="w-80 flex-none border-l border-white/5 bg-[#030303] flex flex-col p-6 overflow-y-auto custom-scrollbar relative z-20">
                      <div className="mb-8">
                          <h2 className="text-xs font-bold tracking-widest text-white uppercase">Cognitive Link</h2>
                          <p className="text-[9px] text-zinc-500 font-mono tracking-widest mt-1 uppercase">Direct Voice Uplink</p>
                      </div>
                      <AIAssistant />
                  </div>

              </div>
        </main>
      </div>
    </AIProvider>
  );
}

