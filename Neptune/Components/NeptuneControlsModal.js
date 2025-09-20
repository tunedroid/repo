import React, { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { X, Bot, Trash2, BrainCircuit } from 'lucide-react';
import { Label } from '@/components/ui/label';

const ControlSection = ({ title, icon, children }) => (
  <div className="bg-black/20 p-4 rounded-lg border border-gray-700/60">
    <div className="flex items-center gap-3 mb-4">
      {icon}
      <h3 className="text-md font-semibold text-gray-200">{title}</h3>
    </div>
    <div className="space-y-4">{children}</div>
  </div>
);

const SliderControl = ({ label, value, onValueChange, min, max, step }) => (
  <div>
    <div className="flex justify-between items-center mb-2">
      <Label className="text-sm text-gray-300">{label}</Label>
      <span className="text-sm font-mono text-blue-300">{value.toFixed(1)}</span>
    </div>
    <Slider
      value={[value]}
      onValueChange={(val) => onValueChange(val[0])}
      min={min}
      max={max}
      step={step}
    />
  </div>
);

export default function NeptuneControlsModal({ isOpen, onClose }) {
  const [voiceRate, setVoiceRate] = useState(1.1);
  const [voicePitch, setVoicePitch] = useState(1.0);
  const [inactivityTimeout, setInactivityTimeout] = useState(10); // in seconds

  const handleResetMemories = () => {
    if (window.confirm('Are you sure you want to delete ALL memories? This action cannot be undone.')) {
      console.log('Requesting memory reset...');
      // Here you would call a function to delete all Memory entities
      alert('All memories have been cleared.');
    }
  };

  const handleClearChat = () => {
    if (window.confirm('Are you sure you want to clear the current chat history?')) {
      console.log('Requesting chat history clear...');
      // Here you would call a function to clear chat history (e.g., from local state)
      alert('Chat history has been cleared.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-transparent border-none p-0 w-[90vw] max-w-xl h-auto max-h-[80vh] [&>button]:hidden">
        <div
          className="w-full h-full rounded-2xl overflow-hidden flex flex-col"
          style={{ background: 'rgba(20, 20, 22, 0.85)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
        >
          {/* Main Header */}
          <div className="h-16 flex-shrink-0 flex items-center justify-center border-b border-white/10 relative">
            <h2 className="text-xl font-bold text-white" style={{ textShadow: '0 0 10px rgba(255, 255, 255, 0.6)' }}>
              Neptune Controls
            </h2>
            <button onClick={onClose} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-opacity">
              <X className="h-5 w-5" />
            </button>
          </div>
          
          {/* Dynamic Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <ControlSection title="Voice Synthesis" icon={<Bot className="w-5 h-5 text-blue-300" />}>
              <SliderControl 
                label="Speech Rate"
                value={voiceRate}
                onValueChange={setVoiceRate}
                min={0.5} max={2} step={0.1}
              />
              <SliderControl 
                label="Speech Pitch"
                value={voicePitch}
                onValueChange={setVoicePitch}
                min={0.5} max={2} step={0.1}
              />
            </ControlSection>

            <ControlSection title="System Behavior" icon={<BrainCircuit className="w-5 h-5 text-green-300" />}>
               <SliderControl 
                label="Inactivity Timeout (seconds)"
                value={inactivityTimeout}
                onValueChange={setInactivityTimeout}
                min={5} max={60} step={1}
              />
            </ControlSection>

            <ControlSection title="Data Management" icon={<Trash2 className="w-5 h-5 text-red-400" />}>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button variant="destructive" className="flex-1" onClick={handleClearChat}>
                  Clear Chat History
                </Button>
                <Button variant="destructive" className="flex-1" onClick={handleResetMemories}>
                  Reset All Memories
                </Button>
              </div>
            </ControlSection>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}