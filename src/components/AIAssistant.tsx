import { Mic, MicOff, AlertCircle } from 'lucide-react';
import { Orb } from './Orb';
import { useLiveAPI } from '../hooks/useLiveAPI';
import { motion } from 'motion/react';

import { useAIContext } from '../contexts/AIContext';
import { useEffect } from 'react';

export function AIAssistant() {
  const { activeType, setActiveType } = useAIContext();

  const { status, error, connect, disconnect } = useLiveAPI({
    // Standard config defaults
  });

  useEffect(() => {
    if (status === 'connected') {
      setActiveType('assistant');
    } else if (status === 'disconnected' && activeType === 'assistant') {
      setActiveType('none');
    }
  }, [status, setActiveType, activeType]);

  const handleConnect = () => {
    if (activeType === 'dictation') {
      alert("Dictation is currently active in the Editor. Please disconnect it first.");
      return;
    }
    connect();
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 bg-[#050505] border border-white/5 rounded-3xl relative overflow-hidden transition-all duration-700 h-full min-h-[400px] shadow-[inset_0_4px_30px_rgba(0,0,0,0.5)]">
        {/* Subtle Glow */}
        {status === 'connected' && (
           <motion.div 
             initial={{ opacity: 0 }}
             animate={{ opacity: 0.2 }}
             className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,255,255,0.1)_0%,_transparent_60%)] pointer-events-none" 
           />
        )}
        
        <div className="mb-10 relative">
            <div className="absolute inset-0 bg-white/5 blur-3xl rounded-full" />
            <Orb status={status} />
        </div>

        <div className="flex flex-col items-center space-y-8 z-10">
            <button
            onClick={status === 'disconnected' ? handleConnect : disconnect}
            disabled={status === 'connecting'}
            className={`group relative flex h-20 w-20 items-center justify-center rounded-full transition-all duration-500 focus:outline-none ${
                status === 'disconnected'
                ? 'bg-[#0a0a0a] hover:bg-[#111] text-zinc-500 hover:text-white border border-white/5 hover:border-white/20 hover:shadow-[0_0_20px_rgba(255,255,255,0.05)]'
                : status === 'connecting'
                ? 'bg-white/5 text-white cursor-not-allowed border border-white/10'
                : 'bg-white text-black shadow-[0_0_40px_rgba(255,255,255,0.4)] hover:shadow-[0_0_50px_rgba(255,255,255,0.6)] hover:bg-zinc-100'
            }`}
            >
            {status === 'disconnected' ? (
                <Mic className="h-7 w-7 transition-all group-hover:scale-110 duration-300" />
            ) : status === 'connecting' ? (
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-white" />
            ) : (
                <MicOff className="h-7 w-7" />
            )}
            </button>

            <div className="text-center bg-black/50 px-4 py-2 rounded-full border border-white/5 backdrop-blur-md">
                <div className="flex items-center space-x-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${status === 'connected' ? 'bg-emerald-400 animate-pulse' : status === 'connecting' ? 'bg-amber-400 animate-pulse' : 'bg-zinc-600'}`} />
                    <p className="text-[9px] font-mono tracking-[0.3em] uppercase text-zinc-400">
                        {status === 'disconnected' && 'Null Offline'}
                        {status === 'connecting' && 'Establishing...'}
                        {status === 'connected' && 'Null Active'}
                    </p>
                </div>
            </div>
        </div>

        {error && (
            <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-6 flex items-center space-x-2 px-4 py-2 text-xs text-red-500/90 font-mono tracking-wider bg-red-500/10 border border-red-500/20 rounded-lg"
            >
            <AlertCircle className="h-3 w-3 shrink-0" />
            <p>{error}</p>
            </motion.div>
        )}
    </div>
  );
}
