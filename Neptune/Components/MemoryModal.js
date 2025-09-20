
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Memory } from '@/entities/Memory';
import { ChatHistory } from '@/entities/ChatHistory';
import { User } from '@/entities/User';
import { HouseholdMember } from '@/entities/HouseholdMember';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Folder, Trash2, Plus, X, Mic, MicOff, KeyRound, MessageSquareQuote, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

// --- Main Component ---
export default function MemoryModal({ isOpen, onClose }) {
  // --- State Management ---
  const [view, setView] = useState('folders'); // 'folders', 'pin', 'set_pin', 'voice_login', 'set_passphrase', 'user_data'
  const [activeTab, setActiveTab] = useState('memories'); // 'memories', 'chat_history'
  const [memories, setMemories] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newMemory, setNewMemory] = useState({ memory_text: '', category: 'general', importance: 'medium' });
  const [newUserName, setNewUserName] = useState('');
  
  const [householdMembers, setHouseholdMembers] = useState([]);
  const [folderPositions, setFolderPositions] = useState({});
  
  // Drag-and-Drop State
  const [draggedFolder, setDraggedFolder] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  // Verification & User State
  const [currentUser, setCurrentUser] = useState(null);
  const [verificationTarget, setVerificationTarget] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  
  // Voice Recognition State
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  const contentRef = useRef(null);

  // --- Data Fetching and Initialization ---
  const fetchHouseholdData = useCallback(async () => {
    try {
      const members = await HouseholdMember.list();
      setHouseholdMembers(members);
      
      const user = await User.me();
      if (user && user.folder_positions) {
        setFolderPositions(user.folder_positions);
      } else {
        const defaultPositions = {};
        members.forEach((member, index) => {
          defaultPositions[member.name] = {
            x: 50 + (index % 4) * 100,
            y: 80 + Math.floor(index / 4) * 100
          };
        });
        setFolderPositions(defaultPositions);
      }
    } catch (err) {
      console.error("Error fetching household data:", err);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchHouseholdData();
      // Reset all states on open
      setView('folders');
      setActiveTab('memories');
      setCurrentUser(null);
      setVerificationTarget(null);
      setShowAddForm(false);
      setShowAddUser(false);
      setPinInput('');
      setError('');
    }
  }, [isOpen, fetchHouseholdData]);

  // --- Handlers ---
  const handleFolderClick = (member) => {
    if (draggedFolder) return; // Prevent click if dragging
    setPinInput('');
    setError('');
    setVerificationTarget(member);
    setView(member.pin ? 'pin' : 'set_pin');
  };

  const handleVerifyPin = () => {
    if (pinInput === verificationTarget.pin) {
      setCurrentUser(verificationTarget.name);
      setView('user_data');
      setActiveTab('memories');
    } else {
      setError('Incorrect PIN. Please try again.');
      setPinInput('');
    }
  };

  const handleSetPin = async () => {
    if (pinInput.length === 4 && /^\d{4}$/.test(pinInput)) {
      await HouseholdMember.update(verificationTarget.id, { pin: pinInput });
      setCurrentUser(verificationTarget.name);
      setView('user_data');
      setActiveTab('memories');
    } else {
      setError('PIN must be 4 digits.');
    }
  };
  
  const handleResetPin = async () => {
    if (window.confirm(`Are you sure you want to reset the PIN and Voice Passphrase for ${verificationTarget.name}?`)) {
        await HouseholdMember.update(verificationTarget.id, { pin: null, voicePassphrase: null });
        setError('PIN and Voice Passphrase have been reset. Please set a new PIN.');
        setView('set_pin');
    }
  };

  const handleVoiceLogin = () => {
      setError('');
      setView('voice_login');
  };

  const handleSetPassphrase = useCallback(async (passphrase, memberName) => {
      // Ensure passphrase is not empty
      if (!passphrase.trim()) {
          setError('Passphrase cannot be empty. Please try again.');
          setIsListening(false);
          return;
      }
      
      // Find the member and update their passphrase
      const member = householdMembers.find(m => m.name.toLowerCase() === memberName.toLowerCase());
      if (member) {
          await HouseholdMember.update(member.id, { voicePassphrase: passphrase });
          await fetchHouseholdData(); 
          setCurrentUser(member.name);
          setView('user_data');
          setActiveTab('memories');
      } else {
          setError('Member not found. Please try again.');
      }
  }, [householdMembers, fetchHouseholdData]);

  // --- Speech Recognition Setup ---
  useEffect(() => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      return;
    }
    const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    const recognition = recognitionRef.current;
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (e) => {
      console.error('Speech recognition error:', e.error);
      setError('Voice recognition failed. Please try again.');
      setIsListening(false);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      
      if (view === 'voice_login') {
        // Look for "Name, passphrase" format
        const parts = transcript.split(',');
        if (parts.length >= 2) {
          const name = parts[0].trim();
          const passphrase = parts.slice(1).join(',').trim();
          
          const member = householdMembers.find(m => 
            m.name.toLowerCase() === name.toLowerCase()
          );
          
          if (member) {
            if (member.voicePassphrase) {
              // Check existing passphrase
              if (passphrase.toLowerCase() === member.voicePassphrase.toLowerCase()) {
                setCurrentUser(member.name);
                setView('user_data');
                setActiveTab('memories');
              } else {
                setError('Passphrase did not match. Please try again.');
              }
            } else {
              // Set new passphrase
              handleSetPassphrase(passphrase, name);
            }
          } else {
            setError('Name not recognized. Please try again.');
          }
        } else {
          setError('Please say: "Your Name, your secret phrase"');
        }
      } else if (showAddForm) {
        setNewMemory(prev => ({ ...prev, memory_text: (prev.memory_text + ' ' + transcript).trim() }));
      }
    };
    
    return () => recognition?.stop();
  }, [view, showAddForm, householdMembers, handleSetPassphrase]);

  const toggleVoiceRecognition = () => {
    if (!recognitionRef.current) {
        setError("Voice recognition not supported on this browser.");
        return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setError(''); // Clear previous error before starting
      recognitionRef.current.start();
    }
  };

  const loadUserData = async (userName) => {
    setLoading(true);
    setMemories([]);
    setChatHistory([]);
    try {
      // Load memories
      const userMemories = await Memory.filter({ user_name: userName }, '-created_date');
      setMemories(userMemories);
      
      // Load chat history
      const userChatHistory = await ChatHistory.filter({ user_name: userName }, '-created_date');
      setChatHistory(userChatHistory);
    } catch (err) {
      console.error('Error loading user data:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (currentUser && view === 'user_data') {
      loadUserData(currentUser);
    }
  }, [currentUser, view]);
  
  // --- Draggable Folder Logic ---
  const saveFolderPositions = async (positions) => {
    try { await User.updateMyUserData({ folder_positions: positions }); } 
    catch (e) { console.error('Error saving folder positions:', e); }
  };
  const handleMouseDown = (e, folderName) => {
    // Check if the click originated from a button inside the folder div
    if (e.target.closest('button')) {
      return; // Do not start drag if button was clicked
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setDraggedFolder(folderName);
    setDragOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    e.preventDefault();
  };
  const handleMouseMove = (e) => {
    if (!draggedFolder || !contentRef.current) return;
    const contentRect = contentRef.current.getBoundingClientRect();
    const newX = e.clientX - contentRect.left - dragOffset.x;
    const newY = e.clientY - contentRect.top - dragOffset.y;
    setFolderPositions(pos => ({
        ...pos,
        [draggedFolder]: {
          x: Math.max(10, Math.min(newX, contentRect.width - 80)),
          y: Math.max(10, Math.min(newY, contentRect.height - 80))
        }
    }));
  };
  const handleMouseUp = () => {
    if (draggedFolder) {
      saveFolderPositions(folderPositions);
      setDraggedFolder(null);
    }
  };

  // --- CRUD Handlers ---
  const handleAddUser = async () => {
    if (!newUserName.trim()) return;
    await HouseholdMember.create({ name: newUserName });
    await fetchHouseholdData();
    setNewUserName('');
    setShowAddUser(false);
  };
  const handleDeleteMemory = async (memoryId) => {
    await Memory.delete(memoryId);
    setMemories(memories.filter((m) => m.id !== memoryId));
  };
  const handleAddMemory = async () => {
    if (!newMemory.memory_text.trim()) return;
    const created = await Memory.create({ ...newMemory, user_name: currentUser });
    setMemories([created, ...memories]);
    setNewMemory({ memory_text: '', category: 'general', importance: 'medium' });
    setShowAddForm(false);
  };

  // --- UI Rendering ---
  const getImportanceColor = (importance) => {
    const colors = { high: 'bg-red-500/20 text-red-300 border-red-500/30', medium: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30', low: 'bg-green-500/20 text-green-300 border-green-500/30' };
    return colors[importance] || 'bg-gray-500/20 text-gray-300 border-gray-500/30';
  };

  const renderView = () => {
    switch (view) {
      case 'pin':
      case 'set_pin':
        return <PinView 
          isSettingPin={view === 'set_pin'}
          targetName={verificationTarget?.name}
          pinInput={pinInput}
          setPinInput={setPinInput}
          error={error}
          onConfirm={view === 'pin' ? handleVerifyPin : handleSetPin}
          onBack={() => setView('folders')}
          onResetPin={handleResetPin}
        />;
      
      case 'voice_login':
        return <VoiceLoginView 
            error={error}
            isListening={isListening}
            onStartListening={toggleVoiceRecognition}
            onBack={() => setView('folders')}
        />;

      case 'user_data':
        return <UserDataView
          currentUser={currentUser}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          memories={memories}
          chatHistory={chatHistory}
          loading={loading}
          showAddForm={showAddForm}
          setShowAddForm={setShowAddForm}
          newMemory={newMemory}
          setNewMemory={setNewMemory}
          handleAddMemory={handleAddMemory}
          handleDeleteMemory={handleDeleteMemory}
          getImportanceColor={getImportanceColor}
          onBack={() => { setCurrentUser(null); setView('folders'); }}
          toggleVoiceInput={toggleVoiceRecognition}
          isListening={isListening}
        />;

      default: // 'folders'
        return <FolderView
          householdMembers={householdMembers}
          folderPositions={folderPositions}
          draggedFolder={draggedFolder}
          handleMouseDown={handleMouseDown}
          handleFolderClick={handleFolderClick}
          setShowAddUser={setShowAddUser}
          showAddUser={showAddUser}
          newUserName={newUserName}
          setNewUserName={setNewUserName}
          handleAddUser={handleAddUser}
        />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-transparent border-none p-0 w-[90vw] max-w-2xl h-[70vh] [&>button]:hidden">
        <div
          ref={contentRef}
          className="w-full h-full rounded-2xl overflow-hidden flex flex-col custom-scrollbar"
          style={{ background: 'rgba(20, 20, 22, 0.75)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          {/* Main Header */}
          <div className="h-16 flex-shrink-0 flex items-center justify-center border-b border-white/10 relative">
            {view === 'folders' && (
              <button onClick={handleVoiceLogin} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-opacity" aria-label="Voice Login">
                <MessageSquareQuote className="h-5 w-5" />
              </button>
            )}
            <h2 className="text-xl font-bold text-white" style={{ textShadow: '0 0 10px rgba(255, 255, 255, 0.6)' }}>
              Memory Access
            </h2>
            <button onClick={onClose} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-opacity">
              <X className="h-5 w-5" />
            </button>
          </div>
          
          {/* Dynamic Content */}
          <div className="flex-1 overflow-y-auto relative min-h-0 custom-scrollbar">
            {renderView()}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


// --- Sub-Components for Different Views ---

const FolderView = ({ householdMembers, folderPositions, draggedFolder, handleMouseDown, handleFolderClick, setShowAddUser, showAddUser, newUserName, setNewUserName, handleAddUser }) => (
  <div className="w-full h-full p-4 relative">
      {/* Add User Button */}
      <button onClick={() => setShowAddUser(true)} className="absolute top-3 left-3 w-7 h-7 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center transition-all z-20">
        <Plus className="w-4 h-4 text-white" />
      </button>
      
      {showAddUser && (
        <div className="absolute top-12 left-3 bg-black/50 p-3 rounded-lg border border-gray-600 w-48 z-30">
          <Input value={newUserName} onChange={(e) => setNewUserName(e.target.value)} placeholder="New member name" className="mb-2 bg-black/50 border-gray-600 text-white placeholder-gray-400 text-sm" onKeyPress={(e) => e.key === 'Enter' && handleAddUser()} />
          <div className="flex gap-2 justify-end">
            <Button onClick={() => setShowAddUser(false)} variant="ghost" size="sm" className="text-gray-300 hover:bg-gray-700">Cancel</Button>
            <Button onClick={handleAddUser} size="sm" className="bg-blue-600 hover:bg-blue-700">Add</Button>
          </div>
        </div>
      )}

      {householdMembers.map((member) => {
        const position = folderPositions[member.name] || { x: 50, y: 50 };
        return (
          <div
            key={member.id}
            style={{ position: 'absolute', left: `${position.x}px`, top: `${position.y}px`, cursor: draggedFolder === member.name ? 'grabbing' : 'grab' }}
            className={`w-20 h-20 flex flex-col items-center justify-center gap-1 transition-transform duration-300 hover:scale-105 select-none ${draggedFolder === member.name ? 'z-50 scale-105' : 'z-10'}`}
            onMouseDown={(e) => handleMouseDown(e, member.name)}
          >
            <button onClick={(e) => { e.stopPropagation(); handleFolderClick(member); }} className="w-20 h-14 flex items-center justify-center">
              <Folder className="w-10 h-10 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]" />
            </button>
            <span className="text-xs font-medium text-white" style={{ textShadow: '0 0 8px rgba(255, 255, 255, 0.8)' }}>
              {member.name}
            </span>
          </div>
        );
      })}
  </div>
);

const PinView = ({ isSettingPin, targetName, pinInput, setPinInput, error, onConfirm, onBack, onResetPin }) => (
  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-white">
    <h3 className="text-lg font-semibold mb-2">{isSettingPin ? 'Set Your PIN' : 'Verify Identity'}</h3>
    <p className="text-gray-300 mb-4">{isSettingPin ? `Create a 4-digit PIN for ${targetName}` : `Enter PIN for ${targetName}`}</p>
    <div className="flex items-center gap-3">
        <KeyRound className="w-6 h-6 text-gray-400" />
        <Input 
          type="password" 
          value={pinInput} 
          onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '');
              if (val.length <= 4) setPinInput(val);
          }}
          maxLength="4" 
          className="w-32 text-center text-xl tracking-[0.5em] bg-black/50 border-gray-600 text-white" 
          onKeyPress={(e) => e.key === 'Enter' && onConfirm()} 
        />
    </div>
    {error && <p className="text-red-400 text-sm mt-4">{error}</p>}
    <div className="flex gap-4 mt-6">
      <Button variant="outline" onClick={onBack}>Back</Button>
      <Button onClick={onConfirm}>{isSettingPin ? 'Set & Enter' : 'Enter'}</Button>
    </div>
    {!isSettingPin && (
        <Button variant="link" className="text-gray-400 mt-4" onClick={onResetPin}>Forgot PIN?</Button>
    )}
  </div>
);

const VoiceLoginView = ({ error, isListening, onStartListening, onBack }) => (
    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-white text-center">
        <MessageSquareQuote className="w-12 h-12 text-blue-300 mb-4" />
        <h3 className="text-lg font-semibold mb-2">Voice Login</h3>
        <p className="text-gray-300 mb-6 max-w-sm">Please say: "Your Name, your secret phrase"</p>
        <p className="text-gray-400 mb-6 max-w-sm text-sm">Example: "Jaysani, the sky is blue"</p>
        
        <Button onClick={onStartListening} disabled={isListening} className="w-48">
            {isListening ? <><Mic className="w-4 h-4 mr-2 animate-pulse" /> Listening...</> : <><Mic className="w-4 h-4 mr-2" /> Start Voice Login</>}
        </Button>

        {error && <p className="text-red-400 text-sm mt-4">{error}</p>}
        <Button variant="link" className="text-gray-400 mt-6" onClick={onBack}>Back to Folders</Button>
    </div>
);

const UserDataView = ({ currentUser, activeTab, setActiveTab, memories, chatHistory, loading, showAddForm, setShowAddForm, newMemory, setNewMemory, handleAddMemory, handleDeleteMemory, getImportanceColor, onBack, toggleVoiceInput, isListening }) => (
  <div className="w-full h-full flex flex-col">
    {/* Sub-Header with Tabs */}
    <div className="flex-shrink-0 flex flex-col border-b border-white/10">
      <div className="h-16 flex items-center justify-between px-4">
        <Button onClick={onBack} variant="outline" size="sm">← Back</Button>
        <span className="text-lg font-semibold text-white" style={{ textShadow: '0 0 8px rgba(255, 255, 255, 0.6)' }}>{currentUser}</span>
        {activeTab === 'memories' && (
          <Button onClick={() => setShowAddForm(f => !f)} size="sm"><Plus className="w-4 h-4 mr-2" />Add</Button>
        )}
        {activeTab === 'chat_history' && (
          <div className="w-16"></div> 
        )}
      </div>
      
      {/* Tab Navigation - Centered */}
      <div className="flex justify-center border-b border-white/10">
        <button
          onClick={() => setActiveTab('memories')}
          className={`px-6 py-3 text-sm font-medium transition-colors ${
            activeTab === 'memories' 
              ? 'text-white border-b-2 border-blue-500 bg-blue-500/10' 
              : 'text-gray-400 hover:text-gray-200'
          }`}
          style={{ textShadow: activeTab === 'memories' ? '0 0 8px rgba(255, 255, 255, 0.6)' : '0 0 4px rgba(156, 163, 175, 0.4)' }}
        >
          {currentUser}'s Memories
        </button>
        <button
          onClick={() => setActiveTab('chat_history')}
          className={`px-6 py-3 text-sm font-medium transition-colors ${
            activeTab === 'chat_history' 
              ? 'text-white border-b-2 border-blue-500 bg-blue-500/10' 
              : 'text-gray-400 hover:text-gray-200'
          }`}
          style={{ textShadow: activeTab === 'chat_history' ? '0 0 8px rgba(255, 255, 255, 0.6)' : '0 0 4px rgba(156, 163, 175, 0.4)' }}
        >
          Chat History
        </button>
      </div>
    </div>

    {/* Add Form - Only for Memories */}
    {activeTab === 'memories' && showAddForm && (
      <div className="p-4 bg-black/20 border-b border-white/10 space-y-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Textarea 
            value={newMemory.memory_text} 
            onChange={(e) => setNewMemory({ ...newMemory, memory_text: e.target.value })} 
            placeholder="Enter memory..." 
            className="bg-black/50 border-gray-600 text-white flex-1 placeholder:text-gray-500" 
            style={{ textShadow: '0 0 4px rgba(255, 255, 255, 0.3)' }}
          />
          <Button onClick={toggleVoiceInput} size="icon" variant="outline" className={`${isListening ? 'text-red-400 border-red-400' : 'text-blue-300 border-blue-300'}`}>
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </Button>
        </div>
        <div className="flex gap-2">
          <Input 
            value={newMemory.category} 
            onChange={(e) => setNewMemory({ ...newMemory, category: e.target.value })} 
            placeholder="Category" 
            className="bg-black/50 border-gray-600 text-white placeholder:text-gray-500" 
            style={{ textShadow: '0 0 4px rgba(255, 255, 255, 0.3)' }}
          />
          <select 
            value={newMemory.importance} 
            onChange={(e) => setNewMemory({ ...newMemory, importance: e.target.value })} 
            className="px-3 py-2 bg-black/50 border border-gray-600 rounded text-white w-full"
            style={{ textShadow: '0 0 4px rgba(255, 255, 255, 0.3)' }}
          >
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <Button onClick={() => setShowAddForm(false)} variant="outline" size="sm">Cancel</Button>
          <Button onClick={handleAddMemory} size="sm">Save Memory</Button>
        </div>
      </div>
    )}

    {/* Content Area */}
    <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
      {loading ? (
        <p className="text-center text-gray-400" style={{ textShadow: '0 0 4px rgba(156, 163, 175, 0.4)' }}>Loading...</p>
      ) : activeTab === 'memories' ? (
        memories.length === 0 ? (
          <p className="text-center text-gray-400" style={{ textShadow: '0 0 4px rgba(156, 163, 175, 0.4)' }}>No memories stored yet.</p>
        ) : (
          <div className="space-y-3">
            {memories.map((memory) => (
              <div key={memory.id} className="bg-black/30 backdrop-blur-sm border border-gray-700/60 rounded-xl p-4 hover:bg-black/40 transition-all duration-300">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex gap-2 flex-wrap">
                    <Badge className={getImportanceColor(memory.importance)} style={{ textShadow: '0 0 4px rgba(0, 0, 0, 0.5)' }}>{memory.importance}</Badge>
                    <Badge variant="outline" className="border-gray-600 text-gray-300" style={{ textShadow: '0 0 4px rgba(156, 163, 175, 0.4)' }}>{memory.category}</Badge>
                  </div>
                  <Button onClick={() => handleDeleteMemory(memory.id)} size="icon" variant="ghost" className="w-8 h-8 text-red-400 hover:text-red-300 hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></Button>
                </div>
                <p className="text-gray-200 text-sm leading-relaxed" style={{ textShadow: '0 0 4px rgba(255, 255, 255, 0.2)' }}>{memory.memory_text}</p>
                <p className="text-xs text-gray-500 mt-3" style={{ textShadow: '0 0 4px rgba(107, 114, 128, 0.4)' }}>{new Date(memory.created_date).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )
      ) : (
        // Chat History Tab
        chatHistory.length === 0 ? (
          <p className="text-center text-gray-400" style={{ textShadow: '0 0 4px rgba(156, 163, 175, 0.4)' }}>No chat history yet.</p>
        ) : (
          <div className="space-y-4">
            {chatHistory.map((chat) => (
              <div key={chat.id} className="bg-black/30 backdrop-blur-sm border border-gray-700/60 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="outline" className="border-gray-600 text-gray-300 text-xs" style={{ textShadow: '0 0 4px rgba(156, 163, 175, 0.4)' }}>
                    {chat.message_type}
                  </Badge>
                  <span className="text-xs text-gray-500" style={{ textShadow: '0 0 4px rgba(107, 114, 128, 0.4)' }}>{new Date(chat.created_date).toLocaleDateString()}</span>
                </div>
                
                {/* User Message */}
                <div className="mb-3">
                  <div className="text-xs text-blue-300 font-medium mb-2" style={{ textShadow: '0 0 6px rgba(147, 197, 253, 0.6)' }}>{currentUser}:</div>
                  <p className="text-gray-200 text-sm bg-blue-500/15 rounded-lg p-3 leading-relaxed" style={{ textShadow: '0 0 4px rgba(255, 255, 255, 0.2)' }}>{chat.message}</p>
                </div>
                
                {/* Neptune Response */}
                <div>
                  <div className="text-xs text-purple-300 font-medium mb-2" style={{ textShadow: '0 0 6px rgba(196, 181, 253, 0.6)' }}>Neptune:</div>
                  <p className="text-gray-200 text-sm bg-purple-500/15 rounded-lg p-3 leading-relaxed" style={{ textShadow: '0 0 4px rgba(255, 255, 255, 0.2)' }}>{chat.response}</p>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  </div>
);
