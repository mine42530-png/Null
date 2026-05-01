import { motion } from "motion/react";
import { cn } from "../lib/utils";

interface OrbProps {
  status: 'disconnected' | 'connecting' | 'connected';
}

export function Orb({ status }: OrbProps) {
  return (
    <div className="relative flex items-center justify-center p-16">
      {/* Outer glow rings when connected */}
      {status === 'connected' && (
        <>
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{
              opacity: [0.02, 0.08, 0.02],
              scale: [1, 1.4, 1],
              rotate: [0, 90, 180]
            }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: "linear",
            }}
            className="absolute h-64 w-64 rounded-full bg-white blur-[80px] pointer-events-none"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{
              opacity: [0.05, 0.15, 0.05],
              scale: [0.9, 1.2, 0.9],
              rotate: [180, 90, 0]
            }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="absolute h-48 w-48 rounded-full border border-white/10 blur-[2px] pointer-events-none"
          />
          <motion.div
            animate={{
              opacity: [0.1, 0.3, 0.1],
              scale: [0.8, 1.1, 0.8],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.5
            }}
            className="absolute h-32 w-32 rounded-full border border-white/20 blur-[1px] pointer-events-none shadow-[inset_0_0_20px_rgba(255,255,255,0.2)]"
          />
        </>
      )}

      {/* Main Orb */}
      <motion.div
        animate={{
          scale: status === 'connected' ? [1, 1.05, 0.95, 1] : 1,
          borderRadius: status === 'connected' ? ["50%", "45%", "55%", "50%"] : "50%",
        }}
        transition={{
          duration: 4,
          repeat: status === 'connected' ? Infinity : 0,
          ease: "easeInOut",
        }}
        className={cn(
          "relative z-10 flex h-20 w-20 items-center justify-center transition-all duration-1000",
          status === 'disconnected'
            ? "bg-[#050505] border border-white/5 shadow-[0_0_30px_rgba(0,0,0,1)]"
            : status === 'connecting'
            ? "bg-[#111] border border-white/20 shadow-[0_0_40px_rgba(255,255,255,0.05)]"
            : "bg-white border border-white shadow-[0_0_60px_rgba(255,255,255,0.5),inset_0_0_20px_rgba(0,0,0,0.2)]"
        )}
      >
        {status === 'connected' && (
           <motion.div 
             animate={{ opacity: [0.5, 1, 0.5], scale: [0.8, 1, 0.8] }}
             transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
             className="w-8 h-8 rounded-full bg-white blur-md"
           />
        )}
      </motion.div>
    </div>
  );
}
