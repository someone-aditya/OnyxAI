import React, { useState } from 'react';
import { Maximize2, Mic, MicOff, Minimize2, Send, X } from 'lucide-react';
import type { FaceCustomization, FaceState } from '../../../shared/types/onyx.ts';
import { OnyxBrandMark } from '../../../shared/ui/OnyxBrandMark.tsx';
import { DigitalHumanFace } from './DigitalHumanFace.tsx';

interface FloatingEverywhereWidgetProps {
  faceState: FaceState;
  speechAmplitude: number;
  customization: FaceCustomization;
  isListening: boolean;
  onToggleListening: () => void;
  onQuickCommand: (text: string) => void;
  onClose: () => void;
}

export const FloatingEverywhereWidget: React.FC<FloatingEverywhereWidgetProps> = ({
  faceState,
  speechAmplitude,
  customization,
  isListening,
  onToggleListening,
  onQuickCommand,
  onClose,
}) => {
  const [ambientMode, setAmbientMode] = useState<boolean>(false);
  const [command, setCommand] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;
    onQuickCommand(command.trim());
    setCommand('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 w-80 rounded-xl bg-[#060709] border border-[#262A33] shadow-2xl overflow-hidden">
      <div className="px-3.5 py-2.5 bg-[#0F1014] border-b border-[#262A33] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <OnyxBrandMark size={18} showWordmark={false} />
          <span className="text-xs font-display font-semibold tracking-wider text-[#E4E7EC]">
            ONYX Everywhere
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAmbientMode((p) => !p)}
            title={ambientMode ? 'Switch to Command Mode' : 'Switch to Ambient Mode'}
            className="p-1 rounded text-[#94A3B8] hover:text-[#E2E8F0] hover:bg-[#171A20]"
          >
            {ambientMode ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ONYX Everywhere overlay"
            className="p-1 rounded text-[#94A3B8] hover:text-[#E2E8F0] hover:bg-[#171A20]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className={ambientMode ? 'h-44' : 'h-52'}>
        <DigitalHumanFace
          state={faceState}
          speechAmplitude={speechAmplitude}
          customization={customization}
          compact
          interactiveControls={false}
        />
      </div>

      {!ambientMode && (
        <form onSubmit={handleSubmit} className="p-2.5 bg-[#0F1014] border-t border-[#262A33] flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleListening}
            className={`p-2 rounded border ${
              isListening
                ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                : 'bg-[#171A20] border-[#262A33] text-[#94A3B8]'
            }`}
          >
            {isListening ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
          </button>
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Quick command..."
            className="flex-1 bg-[#060709] border border-[#262A33] rounded px-2.5 py-1.5 text-xs text-[#E2E8F0] focus:outline-none focus:border-[#38BDF8]"
          />
          <button
            type="submit"
            className="p-2 rounded bg-[#E4E7EC] text-[#060709] hover:bg-white"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      )}
    </div>
  );
};
