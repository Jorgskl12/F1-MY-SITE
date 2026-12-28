// src/components/TelemetryLoader.jsx - Indicador minimalista de carregamento
import React from 'react';
import { motion } from 'motion/react';

export function TelemetryLoader({
  message = 'Carregando dados...',
  subtext = 'Preparando resultados e estatísticas da temporada.',
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-4 min-h-[340px]">
      <div className="w-8 h-8 rounded-full border-2 border-white/[0.08] border-t-[#e10600] animate-spin mb-5" />
      <h3 className="text-sm font-semibold text-white text-center mb-1">
        {message}
      </h3>
      <p className="text-xs text-zinc-500 text-center max-w-sm">
        {subtext}
      </p>
      <div className="w-40 h-px bg-white/[0.06] overflow-hidden mt-6 relative">
        <motion.div
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          className="w-1/2 h-full bg-[#e10600]/80"
        />
      </div>
    </div>
  );
}

export default TelemetryLoader;
