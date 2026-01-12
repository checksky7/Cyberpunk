
import React from 'react';
import { SystemStats } from '../types';

interface HUDProps {
  stats: SystemStats;
}

const HUD: React.FC<HUDProps> = ({ stats }) => {
  return (
    <div className="fixed inset-0 pointer-events-none z-50 p-6 flex flex-col justify-between text-[#00FFFF] text-xs uppercase tracking-widest font-bold">
      {/* Top HUD */}
      <div className="flex justify-between items-start">
        <div className="bg-black/40 border-l-2 border-[#00FFFF] p-3 backdrop-blur-md">
          <div className="opacity-60 mb-1">SYSTEM_CORE</div>
          <div className="text-xl">V_2.5_PRO</div>
          <div className="mt-2 text-[10px] text-yellow-400">FPS: {Math.round(stats.fps)}</div>
        </div>
        <div className="text-right bg-black/40 border-r-2 border-[#00FFFF] p-3 backdrop-blur-md">
          <div className="opacity-60 mb-1">PARTICLE_FIELD</div>
          <div className="text-xl">{stats.particles.toLocaleString()}</div>
          <div className="mt-2 text-[10px] text-pink-400">SYNC_STATUS: ACTIVE</div>
        </div>
      </div>

      {/* Center Message */}
      <div className="flex-1 flex items-center justify-center">
         {stats.leftHand.isOpen && stats.rightHand.isOpen && (
             <div className="animate-pulse text-2xl text-orange-500 border-y border-orange-500 py-4 px-12">
                MAXIMUM_POWER_REACHED
             </div>
         )}
      </div>

      {/* Bottom HUD */}
      <div className="flex justify-between items-end">
        <div className={`bg-black/40 p-4 border-t-2 ${stats.leftHand.present ? 'border-green-500' : 'border-red-500'} backdrop-blur-md transition-colors duration-300`}>
          <div className="opacity-60 mb-1">HAND_L_SENSORS</div>
          <div className="flex items-center gap-4">
             <div className="text-lg">FINGERS: {stats.leftHand.fingersUp}</div>
             <div className={`w-2 h-2 rounded-full ${stats.leftHand.present ? 'bg-green-500 shadow-[0_0_10px_green]' : 'bg-red-500'}`}></div>
          </div>
          <div className="text-[10px] mt-1">{stats.leftHand.isOpen ? 'MODE: CATCH' : 'MODE: DATA'}</div>
        </div>

        <div className={`text-right bg-black/40 p-4 border-t-2 ${stats.rightHand.present ? 'border-green-500' : 'border-red-500'} backdrop-blur-md transition-colors duration-300`}>
          <div className="opacity-60 mb-1">HAND_R_SENSORS</div>
          <div className="flex items-center justify-end gap-4">
             <div className={`w-2 h-2 rounded-full ${stats.rightHand.present ? 'bg-green-500 shadow-[0_0_10px_green]' : 'bg-red-500'}`}></div>
             <div className="text-lg">FINGERS: {stats.rightHand.fingersUp}</div>
          </div>
          <div className="text-[10px] mt-1">{stats.rightHand.isOpen ? 'STATE: NEBULA' : 'STATE: SCATTER'}</div>
        </div>
      </div>
    </div>
  );
};

export default HUD;
